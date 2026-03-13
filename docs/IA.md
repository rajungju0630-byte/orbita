# OrbitA — Information Architecture (IA)

**PRD v2.2 기반 · 7 Screens · 21 Sub-Sections · 63 Features**

---

## 화면 구조 개요

OrbitA는 7개의 주요 화면으로 구성되며, 각 화면은 2~3개의 서브 섹션을 포함한다.

---

## ① Onboarding

### Tool Connection
- Slack OAuth
- Notion OAuth
- Jira OAuth
- Google Calendar OAuth

### Initial Setup
- Workspace 생성
- 알림 설정
- 데이터 수집 동의

### Onboarding Tour
- 핵심 기능 안내
- 첫 Context Bundle 생성

---

## ② Home Dashboard

### Top 3 Priority
- 오늘의 우선 태스크
- AI 추천 근거 표시
- 실행/수정/거절

### Project Summary
- 진행 중 프로젝트 카드
- 지연 리스크 배지

### Quick Actions
- 빠른 태스크 추가
- 챗봇 단축키
- 캘린더 조회

---

## ③ Project View

### Context Bundle
- 프로젝트별 번들 카드
- 최근 업데이트 표시

### Project Detail
- 연결 문서 (Notion)
- 태스크 (Jira)
- 슬랙 스레드
- 캘린더 이벤트

### Timeline View
- 마일스톤 타임라인
- 진행률 게이지

---

## ④ AI Recommend

### Top 3 List
- 우선순위 스코어
- 근거 (Justification) 팝업

### Next Action
- 추천 Next Action 카드
- Action 실행 링크

### Deliverable Builder
- 액션 아이템 생성
- PRD/Brief 초안
- 회의록 변환
- 확인 & 후속

---

## ⑤ Chatbot

### Natural Language
- 자연어 태스크 입력
- 맥락 기반 Q&A

### Instant Generation
- Deliverable 즉시 생성
- 참고 링크 제공

### History
- 대화 기록 조회
- 이전 산출물 재호출

---

## ⑥ Notifications

### Risk Alerts
- 지연 리스크 알림
- 의존성 충돌 경고

### AI Alerts
- 새 추천 알림
- 엣지 케이스 감지

### Feedback Loop
- 수락/수정/거절 기록
- 피드백 이유 입력

---

## ⑦ Settings & Admin

### Integrations
- 연동 도구 관리
- OAuth 재인증
- Webhook 설정

### KPI Monitor
- 순환 속도 지표
- 추천 채택률 차트
- 모델 성능

### Account
- 사용자 설정
- 팀 관리
- 알림 채널 설정

---

## 화면 간 연결 관계

```
Onboarding → Home Dashboard (초기 설정 완료 후 진입)
Home Dashboard → Project View (프로젝트 카드 클릭)
Home Dashboard → AI Recommend (Top 3 Priority 클릭)
Home Dashboard → Chatbot (Quick Actions 챗봇 단축키)
AI Recommend → Deliverable Builder (Next Action에서 산출물 생성)
Notifications → AI Recommend (알림 클릭 시 추천 화면으로 이동)
Notifications → Feedback Loop (피드백 기록 → 순환엔진 반영)
Settings & Admin → KPI Monitor (순환엔진 성능 모니터링)
```

---

## Data Pipeline (순환엔진)

IA의 모든 화면은 아래 6단계 데이터 파이프라인과 연동된다.

```
① Data Collection → ② Pattern Recognition → ③ Recommendation → ④ User Feedback → ⑤ Edge Case Capture → ⑥ Model Improvement
      ↑                                                                                                              ↓
      └──────────────────────────────────── 순환 (Flywheel) ──────────────────────────────────────────────────────────┘
```

| 파이프라인 단계 | 연관 화면 |
|----------------|----------|
| ① Data Collection | Onboarding (Tool Connection), Home Dashboard |
| ② Pattern Recognition | Project View (Context Bundle) |
| ③ Recommendation | AI Recommend (Top 3 List, Next Action) |
| ④ User Feedback | AI Recommend (실행/수정/거절), Notifications (Feedback Loop) |
| ⑤ Edge Case Capture | Notifications (AI Alerts — 엣지 케이스 감지) |
| ⑥ Model Improvement | Settings & Admin (KPI Monitor — 모델 성능) |
