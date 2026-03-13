import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Google Calendar OAuth 콜백
 * Supabase Auth 세션에서 provider_token 추출 후 integrations 테이블에 저장
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (!code) {
    return NextResponse.redirect(`${origin}/onboarding?error=Google+인증+코드가+없습니다`);
  }

  try {
    const supabase = await createClient();

    // code → session 교환 (Supabase가 provider_token도 함께 반환)
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (error || !data.session) {
      return NextResponse.redirect(
        `${origin}/onboarding?error=${encodeURIComponent(error?.message ?? "세션 생성 실패")}`
      );
    }

    const providerToken = data.session.provider_token;
    const providerRefreshToken = data.session.provider_refresh_token;

    if (!providerToken) {
      return NextResponse.redirect(`${origin}/onboarding?error=Calendar+권한이+없습니다.+다시+시도해주세요`);
    }

    // 워크스페이스 조회 (없으면 자동 생성)
    const { data: workspace } = await supabase
      .from("workspaces")
      .select("id")
      .eq("user_id", data.session.user.id)
      .single();

    let workspaceId = workspace?.id;

    if (!workspaceId) {
      const workspaceName =
        data.session.user.user_metadata?.full_name || data.session.user.email
          ? `${data.session.user.user_metadata?.full_name ?? data.session.user.email ?? "내"}의 워크스페이스`
          : "내 워크스페이스";

      const { data: createdWorkspace } = await supabase
        .from("workspaces")
        .insert({
          user_id: data.session.user.id,
          name: workspaceName,
        })
        .select("id")
        .single();

      workspaceId = createdWorkspace?.id;
    }

    if (!workspaceId) {
      return NextResponse.redirect(`${origin}/onboarding?error=워크스페이스를+생성하지+못했습니다`);
    }

    const { data: existingIntegration } = await supabase
      .from("integrations")
      .select("refresh_token")
      .eq("workspace_id", workspaceId)
      .eq("provider", "google_calendar")
      .maybeSingle();

    // integrations 테이블에 저장
    await supabase.from("integrations").upsert({
      workspace_id: workspaceId,
      provider: "google_calendar",
      access_token: providerToken,
      refresh_token: providerRefreshToken ?? existingIntegration?.refresh_token ?? null,
      // Google 토큰 만료 1시간
      expires_at: new Date(Date.now() + 3600 * 1000).toISOString(),
      is_active: true,
    }, { onConflict: "workspace_id,provider" });

    return NextResponse.redirect(`${origin}/onboarding?connected=google_calendar`);
  } catch (err) {
    console.error("[Google Calendar OAuth] 콜백 처리 실패:", err);
    return NextResponse.redirect(`${origin}/onboarding?error=Google+Calendar+연동+중+오류가+발생했습니다`);
  }
}
