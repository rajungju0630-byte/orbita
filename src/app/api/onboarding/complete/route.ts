import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * 온보딩 Initial Setup 저장
 * POST /api/onboarding/complete
 *
 * Body(선택):
 * { workspace_name?: string }
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "인증이 필요합니다" }, { status: 401 });
  }

  let body: { workspace_name?: string } = {};
  try {
    body = await request.json();
  } catch {
    // body 없음 허용
  }

  const workspaceName =
    (body.workspace_name && body.workspace_name.trim()) || "내 워크스페이스";

  try {
    const { data: existing } = await supabase
      .from("workspaces")
      .select("id, name")
      .eq("user_id", user.id)
      .maybeSingle();

    if (existing?.id) {
      // 이름이 비어있거나 변경 요청이 있을 때만 업데이트
      if (existing.name !== workspaceName) {
        await supabase
          .from("workspaces")
          .update({ name: workspaceName })
          .eq("id", existing.id);
      }

      return NextResponse.json({
        ok: true,
        workspace_id: existing.id,
        workspace_name: workspaceName,
        created: false,
      });
    }

    const { data: created } = await supabase
      .from("workspaces")
      .insert({ user_id: user.id, name: workspaceName })
      .select("id, name")
      .single();

    return NextResponse.json({
      ok: true,
      workspace_id: created?.id,
      workspace_name: created?.name,
      created: true,
    });
  } catch (error) {
    console.error("[Onboarding Complete] 실패:", error);
    return NextResponse.json(
      { error: "온보딩 저장 중 오류가 발생했습니다" },
      { status: 500 }
    );
  }
}

