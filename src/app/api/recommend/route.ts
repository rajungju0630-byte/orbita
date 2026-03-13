import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { scorePriorities } from "@/services/priority-scorer";
import type { ProjectCluster } from "@/services/data-pipeline/context-bundle-generator";
import type { WorkItem } from "@/types/integrations";

/**
 * 오늘의 Top 3 우선순위 추천 API
 * GET /api/recommend
 *
 * 최신 Context Bundle을 조회해 Priority Scoring 실행 후 결과 저장
 */
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ code: "UNAUTHORIZED", error: "인증이 필요합니다" }, { status: 401 });
  }

  try {
    // 1. 워크스페이스 조회
    const { data: workspace } = await supabase
      .from("workspaces")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (!workspace) {
      return NextResponse.json(
        { code: "WORKSPACE_NOT_FOUND", error: "워크스페이스를 찾을 수 없습니다" },
        { status: 404 }
      );
    }

    // 2. 프로젝트별 최신 Context Bundle 조회
    const { data: bundles } = await supabase
      .from("context_bundles")
      .select(`
        id,
        summary,
        raw_data,
        projects ( name )
      `)
      .eq("workspace_id", workspace.id)
      .order("created_at", { ascending: false })
      .limit(10);

    if (!bundles || bundles.length === 0) {
      return NextResponse.json(
        {
          code: "NO_CONTEXT_BUNDLES",
          error: "분석할 데이터가 없습니다. 먼저 데이터 동기화를 실행해주세요.",
        },
        { status: 404 }
      );
    }

    // 3. ProjectCluster 형태로 변환
    const clusters: ProjectCluster[] = bundles.map((bundle) => ({
      project_name: (bundle.projects as unknown as { name: string } | null)?.name ?? "기타",
      summary: bundle.summary,
      items: ((bundle.raw_data as { items?: WorkItem[] })?.items ?? []),
    }));

    // 4. Priority Scoring 실행
    const result = await scorePriorities(clusters);
    console.log("[Recommend API] recommendations:", result.recommendations.length);

    // 5. 추천 결과 Supabase 저장
    const insertPayload = {
      workspace_id: workspace.id,
      user_id: user.id,
      context_bundle_id: bundles[0].id,
      recommendations: result.recommendations,
    };

    const { data: saved, error: saveError } = await supabase
      .from("priority_recommendations")
      .insert({
        ...insertPayload,
        context_summary: result.context_summary,
      })
      .select("id")
      .single();

    if (saveError) {
      if (saveError.code === "PGRST204" && saveError.message.includes("context_summary")) {
        console.warn("[Recommend API] context_summary 컬럼이 없어 기본 payload로 재시도합니다.");

        const retry = await supabase
          .from("priority_recommendations")
          .insert(insertPayload)
          .select("id")
          .single();

        if (retry.error) {
          console.error("[Recommend API] 저장 재시도 실패:", retry.error);
          throw new Error(retry.error.message);
        }

        return NextResponse.json({
          ok: true,
          code: "RECOMMENDATION_CREATED",
          message: "우선순위 추천이 생성되었습니다.",
          recommendation_id: retry.data.id,
          ...result,
        });
      }

      console.error("[Recommend API] 저장 실패:", saveError);
      throw new Error(saveError.message);
    }

    if (!saved?.id) {
      throw new Error("추천 결과 저장 후 id를 반환받지 못했습니다.");
    }

    return NextResponse.json({
      ok: true,
      code: "RECOMMENDATION_CREATED",
      message: "우선순위 추천이 생성되었습니다.",
      recommendation_id: saved.id,
      ...result,
    });
  } catch (error) {
    console.error("[Recommend API] 실패:", error);
    return NextResponse.json(
      { code: "RECOMMEND_FAILED", error: "추천 생성 중 오류가 발생했습니다" },
      { status: 500 }
    );
  }
}
