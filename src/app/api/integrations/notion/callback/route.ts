import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

function isMissingOAuthValue(value: string | undefined) {
  return !value || value.startsWith("your_");
}

function getAppOrigin(request: Request) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (appUrl) {
    return appUrl.replace(/\/$/, "");
  }

  return new URL(request.url).origin;
}

/**
 * Notion OAuth 콜백
 * code를 access_token으로 교환 후 integrations 테이블에 저장
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const origin = getAppOrigin(request);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");

  if (error) {
    return NextResponse.redirect(`${origin}/onboarding?error=${encodeURIComponent(error)}`);
  }

  if (!code || !state) {
    return NextResponse.redirect(`${origin}/onboarding?error=잘못된+요청입니다`);
  }

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.redirect(`${origin}/login`);
    }

    // state 검증
    const stateUserId = Buffer.from(state, "base64").toString();
    if (stateUserId !== user.id) {
      return NextResponse.redirect(`${origin}/onboarding?error=인증+상태+불일치`);
    }

    // code → access_token 교환
    const clientId = process.env.NOTION_CLIENT_ID;
    const clientSecret = process.env.NOTION_CLIENT_SECRET;

    if (isMissingOAuthValue(clientId) || isMissingOAuthValue(clientSecret)) {
      return NextResponse.redirect(
        `${origin}/onboarding?error=${encodeURIComponent("Notion OAuth 설정이 비어 있습니다. .env.local 값을 먼저 설정해주세요.")}`
      );
    }

    const redirectUri = `${origin}/api/integrations/notion/callback`;

    const tokenResponse = await fetch("https://api.notion.com/v1/oauth/token", {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri,
      }),
    });

    if (!tokenResponse.ok) {
      const err = await tokenResponse.json();
      throw new Error(err.error_description ?? "토큰 교환 실패");
    }

    const tokenData = await tokenResponse.json();

    // 워크스페이스 조회 (없으면 자동 생성)
    const { data: workspace } = await supabase
      .from("workspaces")
      .select("id")
      .eq("user_id", user.id)
      .single();

    let workspaceId = workspace?.id;

    if (!workspaceId) {
      const workspaceName =
        user.user_metadata?.full_name || user.email
          ? `${user.user_metadata?.full_name ?? user.email ?? "내"}의 워크스페이스`
          : "내 워크스페이스";

      const { data: createdWorkspace } = await supabase
        .from("workspaces")
        .insert({
          user_id: user.id,
          name: workspaceName,
        })
        .select("id")
        .single();

      workspaceId = createdWorkspace?.id;
    }

    if (!workspaceId) {
      return NextResponse.redirect(`${origin}/onboarding?error=워크스페이스를+생성하지+못했습니다`);
    }

    // integrations 테이블에 저장 (upsert)
    await supabase.from("integrations").upsert({
      workspace_id: workspaceId,
      provider: "notion",
      access_token: tokenData.access_token,
      refresh_token: null, // Notion은 refresh_token 미제공
      expires_at: null,    // Notion 토큰은 만료 없음
      is_active: true,
    }, { onConflict: "workspace_id,provider" });

    return NextResponse.redirect(`${origin}/onboarding?connected=notion`);
  } catch (err) {
    console.error("[Notion OAuth] 콜백 처리 실패:", err);
    return NextResponse.redirect(`${origin}/onboarding?error=Notion+연동+중+오류가+발생했습니다`);
  }
}
