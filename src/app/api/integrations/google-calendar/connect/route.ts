import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Google Calendar OAuth 시작
 * Supabase Auth의 Google provider를 활용해 Calendar 권한 포함 재인증
 */
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "인증이 필요합니다" }, { status: 401 });
  }

  // Google OAuth — Calendar 스코프 포함하여 재인증
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/api/integrations/google-calendar/callback`,
      scopes: [
        "openid",
        "email",
        "profile",
        "https://www.googleapis.com/auth/calendar.readonly",
      ].join(" "),
      queryParams: {
        access_type: "offline",
        prompt: "consent", // refresh_token 발급을 위해 consent 강제
      },
    },
  });

  if (error || !data.url) {
    return NextResponse.json({ error: "Google 인증 URL 생성 실패" }, { status: 500 });
  }

  return NextResponse.redirect(data.url);
}
