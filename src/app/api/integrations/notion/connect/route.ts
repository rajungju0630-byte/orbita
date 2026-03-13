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
 * Notion OAuth 인증 시작
 * 사용자를 Notion 인증 페이지로 리디렉션
 */
export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const origin = getAppOrigin(request);

  if (!user) {
    return NextResponse.json({ error: "인증이 필요합니다" }, { status: 401 });
  }

  const clientId = process.env.NOTION_CLIENT_ID;
  if (isMissingOAuthValue(clientId) || isMissingOAuthValue(process.env.NOTION_CLIENT_SECRET)) {
    return NextResponse.redirect(
      `${origin}/onboarding?error=${encodeURIComponent("Notion OAuth 설정이 비어 있습니다. .env.local의 NOTION_CLIENT_ID와 NOTION_CLIENT_SECRET을 실제 값으로 넣어주세요.")}`
    );
  }

  const redirectUri = `${origin}/api/integrations/notion/callback`;

  const notionAuthUrl = new URL("https://api.notion.com/v1/oauth/authorize");
  notionAuthUrl.searchParams.set("client_id", clientId!);
  notionAuthUrl.searchParams.set("redirect_uri", redirectUri);
  notionAuthUrl.searchParams.set("response_type", "code");
  notionAuthUrl.searchParams.set("owner", "user");
  // state에 user_id 포함 — 콜백에서 검증
  notionAuthUrl.searchParams.set("state", Buffer.from(user.id).toString("base64"));

  return NextResponse.redirect(notionAuthUrl.toString());
}
