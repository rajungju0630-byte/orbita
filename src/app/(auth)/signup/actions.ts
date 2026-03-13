"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * 이메일/비밀번호 회원가입 + 기본 워크스페이스 자동 생성
 */
export async function signup(formData: FormData) {
  const supabase = await createClient();

  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const fullName = formData.get("fullName") as string;

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
    },
  });

  if (error) {
    redirect("/signup?error=" + encodeURIComponent(error.message));
  }

  // 워크스페이스 자동 생성
  if (data.user) {
    await supabase.from("workspaces").insert({
      user_id: data.user.id,
      name: `${fullName}의 워크스페이스`,
    });
  }

  redirect("/onboarding");
}
