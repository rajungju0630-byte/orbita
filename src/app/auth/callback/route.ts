import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Supabase OAuth 콜백 처리
 * Google 등 OAuth 로그인 후 이 엔드포인트로 리디렉션됨
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/dashboard";

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=OAuth+코드가+없습니다`);
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      return NextResponse.redirect(
        `${origin}/login?error=${encodeURIComponent(error.message)}`
      );
    }

    // 신규 Google 로그인 사용자 — 워크스페이스 자동 생성
    if (data.user) {
      const { data: workspaces } = await supabase
        .from("workspaces")
        .select("id")
        .eq("user_id", data.user.id)
        .limit(1);

      if (!workspaces || workspaces.length === 0) {
        const fullName =
          data.user.user_metadata?.full_name ?? data.user.email ?? "내";
        await supabase.from("workspaces").insert({
          user_id: data.user.id,
          name: `${fullName}의 워크스페이스`,
        });

        return NextResponse.redirect(`${origin}/onboarding`);
      }
    }

    return NextResponse.redirect(`${origin}${next}`);
  } catch {
    return NextResponse.redirect(`${origin}/login?error=인증+처리+중+오류가+발생했습니다`);
  }
}
