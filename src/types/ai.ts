/**
 * AI 추천 및 산출물 관련 타입
 */

// 우선순위 점수 구성 요소
export type PriorityScore = {
  total: number;        // 0~100 종합 점수
  deadline: number;     // 마감 근접도 (0~30)
  stagnation: number;   // 업무 정체도 (0~25)
  importance: number;   // 중요도 (0~25)
  dependency: number;   // 의존성 리스크 (0~20)
};

// 개별 추천 항목
export type RecommendationItem = {
  rank: number;                    // 1~3
  title: string;                   // 추천 제목
  description: string;             // 상세 설명
  score: PriorityScore;            // 점수 상세
  justification: string;           // 추천 근거 (사용자에게 표시)
  next_action: string;             // 구체적 다음 행동 제안
  project_name: string;            // 연관 프로젝트명
  source_items: string[];          // 근거가 된 WorkItem id 목록
  estimated_time: string | null;   // 예상 소요 시간
};

// 전체 추천 결과
export type PriorityRecommendationResult = {
  recommendations: RecommendationItem[];
  generated_at: string;            // ISO 8601
  context_summary: string;         // 전체 맥락 요약 (1~2문장)
};

// 산출물 타입
export type DeliverableType =
  | "action_items"     // 액션 아이템 리스트
  | "prd_draft"        // PRD 초안
  | "brief"            // 기획 브리프
  | "meeting_summary"; // 회의록 요약

// 산출물 생성 요청
export type DeliverableRequest = {
  type: DeliverableType;
  project_name: string;
  context_bundle_id: string;
  additional_context?: string;     // 사용자 추가 입력 (선택)
};

// 산출물 결과
export type DeliverableResult = {
  type: DeliverableType;
  title: string;
  content: string;                 // 마크다운 형식
  generated_at: string;
  project_name: string;
};

// 산출물 타입 한국어 레이블
export const DELIVERABLE_LABELS: Record<DeliverableType, string> = {
  action_items: "액션 아이템",
  prd_draft: "PRD 초안",
  brief: "기획 브리프",
  meeting_summary: "회의록 요약",
};
