import type { DeliverableType } from "@/types/ai";
import type { ProjectCluster } from "@/services/data-pipeline/context-bundle-generator";

/**
 * 산출물 타입별 프롬프트 템플릿
 */
const DELIVERABLE_TEMPLATES: Record<DeliverableType, string> = {
  action_items: `아래 프로젝트 맥락을 바탕으로 실행 가능한 액션 아이템 리스트를 만들어주세요.

형식:
# 액션 아이템 — {project_name}

## 즉시 (오늘~내일)
- [ ] 구체적인 행동 (담당자 있으면 포함, 예상 시간)

## 이번 주
- [ ] ...

## 다음 주 이후
- [ ] ...

## 미결 이슈
- ⚠️ 확인이 필요한 사항`,

  prd_draft: `아래 프로젝트 맥락을 바탕으로 PRD(Product Requirements Document) 초안을 작성해주세요.

형식:
# PRD — {project_name}

## 개요
(1~2문장 요약)

## 배경 및 목적

## 핵심 기능 (MVP)
| 기능 | 설명 | 우선순위 |
|------|------|----------|

## 사용자 스토리
- As a [사용자], I want to [행동], so that [가치]

## 성공 지표 (KPI)

## 제약 및 전제조건

## 미결 이슈`,

  brief: `아래 프로젝트 맥락을 바탕으로 기획 브리프를 작성해주세요.

형식:
# 기획 브리프 — {project_name}

## 한 줄 요약

## 목표 및 배경

## 타겟 사용자

## 핵심 가설

## 주요 산출물
-

## 일정
| 단계 | 기간 | 담당 |
|------|------|------|

## 리스크`,

  meeting_summary: `아래 프로젝트 맥락과 최근 이벤트를 바탕으로 회의록 요약을 작성해주세요.

형식:
# 회의록 요약 — {project_name}

**일시**: (최근 미팅 기준)
**참석자**: (캘린더 데이터 기반)

## 논의 사항

## 결정 사항

## 액션 아이템
- [ ] (담당자): 내용 (기한)

## 다음 미팅`,
};

/**
 * 산출물 생성 프롬프트 빌드
 */
export function buildDeliverablePrompt(
  type: DeliverableType,
  bundle: ProjectCluster,
  additionalContext?: string
): string {
  const template = DELIVERABLE_TEMPLATES[type];

  const itemDetails = bundle.items
    .map(
      (item) =>
        `- [${item.source}/${item.type}] ${item.title}` +
        `${item.due_date ? ` (${item.due_date.slice(0, 10)})` : ""}` +
        `${item.status ? ` [${item.status}]` : ""}` +
        `${item.description ? `\n  ${item.description.slice(0, 200)}` : ""}`
    )
    .join("\n");

  return `프로젝트: ${bundle.project_name}
프로젝트 요약: ${bundle.summary}

관련 업무 항목:
${itemDetails}
${additionalContext ? `\n추가 맥락:\n${additionalContext}` : ""}

---
위 맥락을 바탕으로 아래 템플릿에 맞게 산출물을 작성해주세요.
실제 데이터에 근거해서 작성하고, 불확실한 부분은 [확인 필요] 표시를 해주세요.

${template.replace(/{project_name}/g, bundle.project_name)}`;
}
