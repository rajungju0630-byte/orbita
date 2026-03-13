import type { WorkItem } from "@/types/integrations";
import { claude, CLAUDE_MODEL, logTokenUsage } from "@/lib/claude/client";

export type ProjectCluster = {
  project_name: string;
  items: WorkItem[];
  summary: string;
};

function extractProjectHint(item: WorkItem): string | null {
  const title = item.title.trim();
  const metadata = item.metadata ?? {};
  const parentType = typeof metadata.parent_type === "string" ? metadata.parent_type : null;

  if (title.includes(":")) {
    const [prefix] = title.split(":");
    if (prefix && prefix.trim().length >= 2) {
      return prefix.trim();
    }
  }

  if (title.includes("/")) {
    const [prefix] = title.split("/");
    if (prefix && prefix.trim().length >= 2) {
      return prefix.trim();
    }
  }

  if (parentType === "database_id") {
    return "Notion Database";
  }

  return null;
}

function fallbackClusterByProject(items: WorkItem[]): ProjectCluster[] {
  const grouped = new Map<string, WorkItem[]>();

  for (const item of items) {
    const key = extractProjectHint(item) ?? (item.source === "notion" ? "Notion 문서" : "일정 및 기타");
    const current = grouped.get(key) ?? [];
    current.push(item);
    grouped.set(key, current);
  }

  return Array.from(grouped.entries())
    .map(([project_name, clusterItems]) => ({
      project_name,
      items: clusterItems.sort(
        (a, b) => new Date(b.last_updated).getTime() - new Date(a.last_updated).getTime()
      ),
      summary: "",
    }))
    .sort((a, b) => b.items.length - a.items.length);
}

function fallbackSummary(cluster: ProjectCluster): string {
  const sortedItems = [...cluster.items].sort(
    (a, b) => new Date(b.last_updated).getTime() - new Date(a.last_updated).getTime()
  );
  const latest = sortedItems[0];
  const dueSoon = cluster.items.filter((item) => item.due_date).length;
  const documents = cluster.items.filter((item) => item.type === "document").length;
  const events = cluster.items.filter((item) => item.type === "event").length;

  const parts = [
    `${cluster.project_name} 관련 항목 ${cluster.items.length}개가 연결되어 있습니다.`,
    latest ? `가장 최근 업데이트는 "${latest.title}"입니다.` : null,
    dueSoon > 0 ? `마감 또는 일정 정보가 있는 항목은 ${dueSoon}개입니다.` : null,
    documents > 0 ? `문서 ${documents}개` : null,
    events > 0 ? `일정 ${events}개` : null,
  ].filter(Boolean);

  return `${parts.slice(0, 3).join(" ")}${documents > 0 || events > 0 ? ` ${[documents > 0 ? `문서 ${documents}개` : null, events > 0 ? `일정 ${events}개` : null].filter(Boolean).join(", ")}가 포함되어 있습니다.` : ""}`.trim();
}

/**
 * Claude AI로 WorkItem 목록을 프로젝트 단위로 클러스터링
 * 제목과 설명의 키워드를 분석해 관련 항목끼리 묶음
 */
export async function clusterByProject(items: WorkItem[]): Promise<ProjectCluster[]> {
  if (items.length === 0) return [];

  // 클러스터링을 위한 요약 텍스트 준비
  const itemSummaries = items.map((item, i) =>
    `[${i}] [${item.source}/${item.type}] ${item.title}${item.description ? ` — ${item.description.slice(0, 100)}` : ""}`
  ).join("\n");

  try {
    const response = await claude.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: 1024,
      messages: [
        {
          role: "user",
          content: `다음 업무 항목들을 프로젝트 단위로 분류해줘.
관련된 항목끼리 같은 그룹으로 묶고, 각 그룹에 적절한 프로젝트명을 붙여줘.
명확히 분류하기 어려운 항목은 "기타"로 묶어줘.

업무 항목:
${itemSummaries}

응답 형식 (JSON만 반환, 다른 텍스트 없이):
{
  "clusters": [
    {
      "project_name": "프로젝트명",
      "item_indices": [0, 2, 5]
    }
  ]
}`,
        },
      ],
    });

    logTokenUsage(response.usage, "context-bundle-clustering");

    const content = response.content[0];
    if (content.type !== "text") throw new Error("예상치 못한 응답 타입");

    // JSON 파싱
    const jsonMatch = content.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("JSON 파싱 실패");

    const parsed = JSON.parse(jsonMatch[0]) as {
      clusters: { project_name: string; item_indices: number[] }[];
    };

    // 클러스터별 WorkItem 매핑
    return parsed.clusters.map((cluster) => ({
      project_name: cluster.project_name,
      items: cluster.item_indices
        .filter((i) => i >= 0 && i < items.length)
        .map((i) => items[i]),
      summary: "", // generateBundleSummary에서 채움
    }));
  } catch (error) {
    console.error("[Context Bundle] 클러스터링 실패, 단일 그룹으로 폴백:", error);
    return fallbackClusterByProject(items);
  }
}

/**
 * 프로젝트 클러스터에 대한 Context Bundle 요약 생성
 */
export async function generateBundleSummary(cluster: ProjectCluster): Promise<string> {
  if (cluster.items.length === 0) return "";

  const itemDetails = cluster.items.map((item) =>
    `- [${item.type}] ${item.title}${item.due_date ? ` (마감: ${item.due_date.slice(0, 10)})` : ""}${item.status ? ` [${item.status}]` : ""}`
  ).join("\n");

  try {
    const response = await claude.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: 512,
      messages: [
        {
          role: "user",
          content: `"${cluster.project_name}" 프로젝트의 현재 상태를 3-4문장으로 요약해줘.
현재 진행 상황, 주요 일정, 주목할 사항을 포함해서 간결하게.

항목 목록:
${itemDetails}`,
        },
      ],
    });

    logTokenUsage(response.usage, `bundle-summary-${cluster.project_name}`);

    const content = response.content[0];
    return content.type === "text" ? content.text : "";
  } catch (error) {
    console.error("[Context Bundle] 요약 생성 실패:", error);
    return fallbackSummary(cluster);
  }
}

/**
 * Context Bundle 전체 생성 파이프라인
 * WorkItem[] → 클러스터링 → 요약 생성
 */
export async function generateContextBundles(items: WorkItem[]): Promise<ProjectCluster[]> {
  // 1. 클러스터링
  const clusters = await clusterByProject(items);

  // 2. 각 클러스터 요약 생성 (병렬 처리)
  const bundlesWithSummary = await Promise.all(
    clusters.map(async (cluster) => ({
      ...cluster,
      summary: await generateBundleSummary(cluster),
    }))
  );

  return bundlesWithSummary;
}
