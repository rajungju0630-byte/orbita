import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { collectNotionPages } from "@/services/data-collector/notion";
import { normalizeAll } from "@/services/data-pipeline/normalizer";
import { generateContextBundles } from "@/services/data-pipeline/context-bundle-generator";
import { getCalendarEventsForWorkspace } from "@/services/integrations/google-calendar-auth";

/**
 * 데이터 파이프라인 수동 트리거
 * POST /api/pipeline/sync
 *
 * 흐름: 데이터 수집 → 정규화 → Context Bundle 생성 → Supabase 저장
 */
export async function POST() {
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

    // 2. 연동된 서비스 토큰 조회
    const { data: integrations } = await supabase
      .from("integrations")
      .select("provider, access_token")
      .eq("workspace_id", workspace.id)
      .eq("is_active", true);

    if (!integrations || integrations.length === 0) {
      return NextResponse.json(
        {
          code: "NO_INTEGRATIONS",
          error: "연동된 서비스가 없습니다",
          message: "Notion 또는 Google Calendar를 연결한 뒤 다시 시도해주세요.",
        },
        { status: 400 }
      );
    }

    const notionToken = integrations.find((i) => i.provider === "notion")?.access_token;
    const hasCalendarIntegration = integrations.some((i) => i.provider === "google_calendar");

    // 3. 데이터 수집 (병렬, 개별 실패 허용)
    const warnings: string[] = [];
    const [notionResult, calendarResult] = await Promise.allSettled([
      notionToken ? collectNotionPages(notionToken) : Promise.resolve([]),
      hasCalendarIntegration ? getCalendarEventsForWorkspace(supabase, workspace.id) : Promise.resolve([]),
    ]);

    const notionPages =
      notionResult.status === "fulfilled"
        ? notionResult.value
        : (() => {
            warnings.push("Notion 데이터 수집에 실패했습니다.");
            console.error("[Pipeline] Notion 수집 실패:", notionResult.reason);
            return [];
          })();

    const calendarEvents =
      calendarResult.status === "fulfilled"
        ? calendarResult.value
        : (() => {
            warnings.push("Google Calendar 일정 데이터를 가져오지 못했습니다.");
            console.error("[Pipeline] Calendar 수집 실패:", calendarResult.reason);
            return [];
          })();

    console.log(`[Pipeline] 수집 완료 — Notion: ${notionPages.length}개, Calendar: ${calendarEvents.length}개`);

    // 4. 데이터 정규화
    const workItems = normalizeAll({ notionPages, calendarEvents });

    if (workItems.length === 0) {
      return NextResponse.json({
        ok: true,
        code: "NO_DATA",
        message: "수집된 데이터가 없습니다",
        warnings,
        stats: {
          notion_pages: notionPages.length,
          calendar_events: calendarEvents.length,
          work_items: 0,
          bundles: 0,
        },
        bundles: [],
      });
    }

    // 5. Context Bundle 생성 (AI 클러스터링 + 요약)
    const bundles = await generateContextBundles(workItems);

    // 6. 프로젝트 upsert + Context Bundle 저장
    const savedBundles = [];

    for (const bundle of bundles) {
      // 프로젝트 생성 또는 조회
      const { data: existingProject } = await supabase
        .from("projects")
        .select("id")
        .eq("workspace_id", workspace.id)
        .eq("name", bundle.project_name)
        .single();

      let projectId = existingProject?.id;

      if (!projectId) {
        const { data: newProject } = await supabase
          .from("projects")
          .insert({ workspace_id: workspace.id, name: bundle.project_name })
          .select("id")
          .single();
        projectId = newProject?.id;
      }

      if (!projectId) continue;

      // Context Bundle 저장
      const { data: savedBundle } = await supabase
        .from("context_bundles")
        .insert({
          project_id: projectId,
          workspace_id: workspace.id,
          summary: bundle.summary,
          raw_data: { items: bundle.items },
        })
        .select("id")
        .single();

      savedBundles.push({
        project_name: bundle.project_name,
        bundle_id: savedBundle?.id,
        items_count: bundle.items.length,
        summary: bundle.summary,
      });
    }

    console.log(`[Pipeline] 완료 — ${savedBundles.length}개 번들 저장`);

    return NextResponse.json({
      ok: true,
      code: "SYNC_COMPLETED",
      message: "파이프라인 실행 완료",
      warnings,
      stats: {
        notion_pages: notionPages.length,
        calendar_events: calendarEvents.length,
        work_items: workItems.length,
        bundles: savedBundles.length,
      },
      bundles: savedBundles,
    });
  } catch (error) {
    console.error("[Pipeline] 실행 실패:", error);
    return NextResponse.json(
      { code: "PIPELINE_FAILED", error: "파이프라인 실행 중 오류가 발생했습니다" },
      { status: 500 }
    );
  }
}
