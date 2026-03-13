import type { ProjectCluster } from "@/services/data-pipeline/context-bundle-generator";

/**
 * 우선순위 점수화 프롬프트 생성
 *
 * 점수 구성:
 * - 마감 근접도 (deadline):   0~30점 — 마감일이 가까울수록 높음
 * - 업무 정체도 (stagnation): 0~25점 — 오래 업데이트 안 된 항목일수록 높음
 * - 중요도 (importance):      0~25점 — 프로젝트 임팩트 및 의존성 기반
 * - 의존성 리스크 (dependency): 0~20점 — 다른 업무를 블로킹하는 정도
 */
export function buildPriorityScoringPrompt(
  bundles: ProjectCluster[],
  today: string
): string {
  const bundleSummaries = bundles
    .map((bundle) => {
      const items = bundle.items
        .map(
          (item) =>
            `  - [${item.source}/${item.type}] ${item.title}` +
            `${item.due_date ? ` (마감: ${item.due_date.slice(0, 10)})` : ""}` +
            `${item.status ? ` [상태: ${item.status}]` : ""}` +
            `${item.description ? `\n    설명: ${item.description.slice(0, 150)}` : ""}`
        )
        .join("\n");

      return `## 프로젝트: ${bundle.project_name}\n요약: ${bundle.summary}\n항목:\n${items}`;
    })
    .join("\n\n");

  return `오늘 날짜: ${today}

당신은 PM의 업무 우선순위를 분석하는 AI 어시스턴트입니다.
아래 프로젝트와 업무 항목들을 분석해서, 오늘 가장 중요한 업무 Top 3를 추천해주세요.

각 추천 항목은 다음 4가지 기준으로 점수를 매겨주세요:
- deadline (0~30): 마감일 근접도. 오늘 기준 3일 이내=30, 7일=20, 14일=10, 없음=5
- stagnation (0~25): 업무 정체도. 마지막 업데이트가 오래될수록 높음
- importance (0~25): 프로젝트 전체 임팩트 및 비즈니스 중요도
- dependency (0~20): 다른 업무가 이 항목에 의존하는 정도 (블로킹 리스크)

---
${bundleSummaries}
---

응답은 반드시 아래 JSON 형식으로만 반환하세요 (다른 텍스트 없이):
{
  "context_summary": "전체 업무 현황을 1~2문장으로 요약",
  "recommendations": [
    {
      "rank": 1,
      "title": "추천 제목",
      "description": "왜 이 업무가 지금 중요한지 2~3문장 설명",
      "score": {
        "total": 85,
        "deadline": 28,
        "stagnation": 20,
        "importance": 22,
        "dependency": 15
      },
      "justification": "사용자에게 보여줄 한 줄 추천 근거",
      "next_action": "지금 당장 할 수 있는 구체적인 다음 행동",
      "project_name": "프로젝트명",
      "source_items": ["notion_abc123"],
      "estimated_time": "2시간"
    }
  ]
}`;
}
