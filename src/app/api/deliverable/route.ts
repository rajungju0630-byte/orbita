import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { buildDeliverable } from "@/services/deliverable-builder";
import type { DeliverableType } from "@/types/ai";
import type { WorkItem } from "@/types/integrations";

/**
 * 산출물 초안 생성 API
 * POST /api/deliverable
 *
 * Body:
 * {
 *   type: "action_items" | "prd_draft" | "brief" | "meeting_summary",
 *   context_bundle_id: string,
 *   additional_context?: string
 * }
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "인증이 필요합니다" }, { status: 401 });
  }

  let body: { type?: DeliverableType; context_bundle_id?: string; additional_context?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "잘못된 요청 형식입니다" }, { status: 400 });
  }

  const { type, context_bundle_id, additional_context } = body;

  if (!type || !context_bundle_id) {
    return NextResponse.json(
      { error: "type과 context_bundle_id는 필수입니다" },
      { status: 400 }
    );
  }

  const validTypes: DeliverableType[] = ["action_items", "prd_draft", "brief", "meeting_summary"];
  if (!validTypes.includes(type)) {
    return NextResponse.json({ error: "유효하지 않은 산출물 타입입니다" }, { status: 400 });
  }

  try {
    // Context Bundle 조회 (소유권 검증 포함)
    const { data: bundle } = await supabase
      .from("context_bundles")
      .select(`
        id,
        summary,
        raw_data,
        projects ( name )
      `)
      .eq("id", context_bundle_id)
      .single();

    if (!bundle) {
      return NextResponse.json({ error: "Context Bundle을 찾을 수 없습니다" }, { status: 404 });
    }

    const cluster = {
      project_name: (bundle.projects as unknown as { name: string } | null)?.name ?? "기타",
      summary: bundle.summary,
      items: ((bundle.raw_data as { items?: WorkItem[] })?.items ?? []),
    };

    // 산출물 생성
    const result = await buildDeliverable(type, cluster, additional_context);

    return NextResponse.json(result);
  } catch (error) {
    console.error("[Deliverable API] 실패:", error);
    return NextResponse.json(
      { error: "산출물 생성 중 오류가 발생했습니다" },
      { status: 500 }
    );
  }
}
