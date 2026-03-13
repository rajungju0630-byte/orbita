import { claude, CLAUDE_MODEL, logTokenUsage } from "@/lib/claude/client";
import { buildPriorityScoringPrompt } from "@/lib/claude/prompts/priority-scoring";
import type { ProjectCluster } from "@/services/data-pipeline/context-bundle-generator";
import type { PriorityRecommendationResult, RecommendationItem } from "@/types/ai";
import type { WorkItem } from "@/types/integrations";

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function hoursUntil(date: string) {
  const diff = new Date(date).getTime() - Date.now();
  return diff / (1000 * 60 * 60);
}

function hoursSince(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  return Math.max(0, diff / (1000 * 60 * 60));
}

function calculateDeadlineScore(date: string | null) {
  if (!date) return 5;

  const remainingHours = hoursUntil(date);

  if (remainingHours <= 0) return 30;
  if (remainingHours <= 6) return 29;
  if (remainingHours <= 12) return 27;
  if (remainingHours <= 24) return 25;
  if (remainingHours <= 48) return 22;
  if (remainingHours <= 72) return 19;
  if (remainingHours <= 7 * 24) return 15;
  if (remainingHours <= 14 * 24) return 10;

  return 6;
}

function inferImportance(title: string, description: string) {
  const text = `${title} ${description}`.toLowerCase();
  let score = 10;

  if (/mvp|launch|release|배포|런칭|오픈/.test(text)) score += 8;
  if (/prd|기획|전략|roadmap|요구사항/.test(text)) score += 5;
  if (/meeting|회의|리뷰|sync/.test(text)) score += 3;

  return clamp(score, 5, 25);
}

function inferDependency(title: string, description: string, projectSize: number) {
  const text = `${title} ${description}`.toLowerCase();
  let score = Math.min(10, projectSize * 2);

  if (/review|승인|의존|block|blocked|대기|확인 필요/.test(text)) score += 6;
  if (/meeting|회의/.test(text)) score += 2;

  return clamp(score, 4, 20);
}

function isCompletedStatus(status: string | null) {
  if (!status) return false;

  const normalized = status.trim().toLowerCase();
  return /done|complete|completed|closed|archived|finish|finished|완료|완료됨|끝|종료|닫힘/.test(normalized);
}

function filterActiveItems(items: WorkItem[]) {
  return items.filter((item) => !isCompletedStatus(item.status));
}

function filterBundlesForScoring(bundles: ProjectCluster[]) {
  return bundles
    .map((bundle) => ({
      ...bundle,
      items: filterActiveItems(bundle.items),
    }))
    .filter((bundle) => bundle.items.length > 0);
}

function getActiveItemIds(bundles: ProjectCluster[]) {
  return new Set(bundles.flatMap((bundle) => bundle.items.map((item) => item.id)));
}

function fallbackRecommendations(bundles: ProjectCluster[]): PriorityRecommendationResult {
  const candidates = bundles.flatMap((bundle) =>
    bundle.items.map((item) => {
      const deadline = calculateDeadlineScore(item.due_date);

      const stagnation = clamp(Math.round(hoursSince(item.last_updated) / 24), 3, 25);
      const importance = inferImportance(item.title, item.description);
      const dependency = inferDependency(item.title, item.description, bundle.items.length);
      const total = clamp(deadline + stagnation + importance + dependency, 0, 100);

      return {
        rank: 0,
        title: item.title,
        description:
          item.description?.trim() ||
          `${bundle.project_name}에서 우선 확인이 필요한 항목입니다.`,
        score: {
          total,
          deadline,
          stagnation,
          importance,
          dependency,
        },
        justification: item.due_date
          ? `마감 또는 일정이 가까워 먼저 확인이 필요합니다.`
          : `최근 맥락과 프로젝트 중요도를 기준으로 우선순위를 높게 판단했습니다.`,
        next_action: item.url ? "관련 문서를 열어 최신 내용을 확인하고 다음 작업을 정리하세요." : "항목을 검토하고 오늘 처리할 액션을 정의하세요.",
        project_name: bundle.project_name,
        source_items: [item.id],
        estimated_time: item.type === "event" ? "30분" : item.type === "document" ? "45분" : "1시간",
      } satisfies RecommendationItem;
    })
  );

  const recommendations = candidates
    .sort((a, b) => {
      const totalDiff = b.score.total - a.score.total;
      if (totalDiff !== 0) return totalDiff;

      const deadlineDiff = b.score.deadline - a.score.deadline;
      if (deadlineDiff !== 0) return deadlineDiff;

      const stagnationDiff = b.score.stagnation - a.score.stagnation;
      if (stagnationDiff !== 0) return stagnationDiff;

      const importanceDiff = b.score.importance - a.score.importance;
      if (importanceDiff !== 0) return importanceDiff;

      return b.score.dependency - a.score.dependency;
    })
    .slice(0, 3)
    .map((item, index) => ({
      ...item,
      rank: index + 1,
    }));

  return {
    recommendations,
    generated_at: new Date().toISOString(),
    context_summary:
      recommendations.length > 0
        ? `${bundles.length}개 맥락 번들을 바탕으로 오늘 우선 확인할 항목을 정리했습니다. 마감 임박도와 최근 업데이트 흐름을 기준으로 추천했습니다.`
        : "분석할 업무 데이터가 부족합니다.",
  };
}

/**
 * Context Bundle을 기반으로 오늘의 Top 3 우선순위 추천 생성
 */
export async function scorePriorities(
  bundles: ProjectCluster[]
): Promise<PriorityRecommendationResult> {
  const activeBundles = filterBundlesForScoring(bundles);
  const activeItemIds = getActiveItemIds(activeBundles);

  if (activeBundles.length === 0) {
    return {
      recommendations: [],
      generated_at: new Date().toISOString(),
      context_summary: "추천할 진행 중 업무가 없습니다.",
    };
  }

  const today = new Date().toISOString().slice(0, 10);
  const prompt = buildPriorityScoringPrompt(activeBundles, today);

  try {
    const response = await claude.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: 2048,
      messages: [{ role: "user", content: prompt }],
    });

    logTokenUsage(response.usage, "priority-scoring");

    const content = response.content[0];
    if (content.type !== "text") throw new Error("예상치 못한 응답 타입");

    // JSON 파싱
    const jsonMatch = content.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("JSON 파싱 실패");

    const parsed = JSON.parse(jsonMatch[0]) as {
      context_summary: string;
      recommendations: RecommendationItem[];
    };

    // total 점수 검증 및 보정
    const recommendations = parsed.recommendations
      .filter((item) =>
        item.source_items?.some((sourceItemId) => activeItemIds.has(sourceItemId))
      )
      .slice(0, 3)
      .map((item, idx) => ({
        ...item,
        rank: idx + 1,
        score: {
          ...item.score,
          total:
            item.score.total ??
            item.score.deadline +
              item.score.stagnation +
              item.score.importance +
              item.score.dependency,
        },
      }));

    return {
      recommendations,
      generated_at: new Date().toISOString(),
      context_summary: parsed.context_summary,
    };
  } catch (error) {
    console.error("[Priority Scorer] 점수화 실패:", error);
    return fallbackRecommendations(activeBundles);
  }
}
