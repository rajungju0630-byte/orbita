# OrbitA — AI 업무 실행 엔진

## 프로젝트 개요

Slack, Notion, Calendar, Jira에 흩어진 정보를 AI가 연결해, 오늘 가장 중요한 일과 다음 행동, 바로 이어질 산출물을 개인화해서 제안하는 AI 업무 실행 엔진.

핵심 구조: 사용할수록 데이터가 쌓이고, 쌓인 데이터가 서비스를 더 정교하게 만드는 Data Flywheel (순환엔진) 구조.

## 기술 스택

| 영역 | 기술 | 버전/비고 |
|------|------|----------|
| 프레임워크 | Next.js (App Router) | 최신 안정 버전 |
| 언어 | TypeScript | strict mode |
| DB / 인증 | Supabase (PostgreSQL) | Auth, Realtime, Storage 포함 |
| AI | Claude API (Anthropic) | 맥락 분석, 우선순위 점수화, 산출물 생성 |
| 스타일링 | Tailwind CSS | |
| 배포 | Vercel | |
| 패키지 매니저 | npm | |

## 프로젝트 구조

```
OrbitA/
├── CLAUDE.md                    ← 이 파일
├── docs/                        ← 설계 문서
│   ├── PRD.md                   ← Product Requirements Document
│   ├── system-architecture.md   ← 3-Layer 시스템 아키텍쳐
│   ├── data-pipeline.md         ← 데이터 파이프라인 설계
│   ├── IA.md                    ← Information Architecture (7 Screens)
│   └── ui/                      ← UI/UX 스크린샷 (추후 추가)
├── src/
│   ├── app/                     ← Next.js App Router 페이지
│   │   ├── (auth)/              ← 인증 관련 (로그인, 회원가입)
│   │   ├── dashboard/           ← Home Dashboard
│   │   ├── project/             ← Project View
│   │   ├── recommend/           ← AI Recommend
│   │   ├── chat/                ← Chatbot Interface
│   │   ├── notifications/       ← Notifications
│   │   ├── settings/            ← Settings & Admin
│   │   ├── onboarding/          ← Onboarding Flow
│   │   ├── api/                 ← API Routes (서버 로직)
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/              ← 재사용 UI 컴포넌트
│   │   ├── ui/                  ← 기본 UI (Button, Card, Modal 등)
│   │   ├── dashboard/           ← 대시보드 전용 컴포넌트
│   │   ├── project/             ← 프로젝트 뷰 전용
│   │   └── common/              ← 공통 (Header, Sidebar 등)
│   ├── lib/                     ← 유틸리티 및 설정
│   │   ├── supabase/            ← Supabase 클라이언트 설정
│   │   ├── claude/              ← Claude API 호출 래퍼
│   │   └── utils/               ← 공통 유틸리티 함수
│   ├── services/                ← 비즈니스 로직
│   │   ├── data-collector/      ← 외부 데이터 수집 (Notion, Jira, Calendar)
│   │   ├── data-pipeline/       ← 정규화, 정제, Context Bundle 생성
│   │   ├── priority-scorer/     ← 우선순위 점수화
│   │   ├── deliverable-builder/ ← 산출물 생성
│   │   ├── feedback/            ← 피드백 수집 및 처리
│   │   └── edge-case/           ← Edge Case 태깅 및 관리
│   ├── types/                   ← TypeScript 타입 정의
│   └── hooks/                   ← 커스텀 React Hooks
├── supabase/
│   └── migrations/              ← DB 마이그레이션 파일
├── public/                      ← 정적 파일
├── .env.local                   ← 환경 변수 (커밋 금지)
├── next.config.js
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

## 핵심 아키텍쳐 (3-Layer)

```
Data Layer                    AI Layer                      UX Layer
─────────────               ──────────────               ──────────────
외부 소스 수집               Context Engine               Main Dashboard
  (Notion, Jira,             Priority Scorer              Chatbot Interface
   Calendar, Slack)          Personalization Engine        Deliverable Viewer
Data Pipeline                Deliverable Builder          Admin Monitor
Context DB                   Recommendation API           Feedback Collector
Edge Case Tagger             Feedback Processor

[Data → AI]: Context DB에서 API로 Context Bundle 전달
[AI → UX]: Recommendation API에서 추천 결과 전달
[UX → AI]: Feedback Collector → Feedback Processor (피드백 루프)
[AI → Data]: Feedback Processor → Edge Case Tagger (Edge Case 전달)
```

## 순환엔진 6단계

1. 데이터 수집 → 2. 패턴 인식 → 3. 초개인화 추천 → 4. 사용자 피드백 → 5. Edge Case 수집 → 6. 모델 개선 → (1로 순환)

## 핵심 화면 (IA 기준 7개)

1. **Onboarding**: Tool Connection, Initial Setup, Onboarding Tour
2. **Home Dashboard**: Top 3 Priority, Project Summary, Quick Actions
3. **Project View**: Context Bundle, Project Detail, Timeline View
4. **AI Recommend**: Top 3 List, Next Action, Deliverable Builder
5. **Chatbot**: Natural Language, Instant Generation, History
6. **Notifications**: Risk Alerts, AI Alerts, Feedback Loop
7. **Settings & Admin**: Integrations, KPI Monitor, Account

## MVP 우선순위

| 우선순위 | 기능 | 구현 범위 |
|----------|------|----------|
| P0 | Context Aggregation | Notion + Jira 연동, Context Bundle 생성 |
| P0 | AI Prioritization | 오늘의 Top 3 추천 + 근거 제시 |
| P0 | 피드백 수집 구조 | 수용/수정/거부 추적 |
| P0 | 메인 대시보드 | 우선순위 + 진행률 표시 |
| P1 | Deliverable Builder | 맥락 기반 산출물 초안 생성 |
| P1 | 챗봇 인터페이스 | 자연어 업무 명령 |

## 외부 API 연동

| 서비스 | 용도 | 인증 방식 |
|--------|------|----------|
| Notion API | 문서 텍스트 수집 | OAuth 2.0 |
| Google Calendar API | 일정 메타데이터 수집 | OAuth 2.0 |
| Jira API | 태스크 상태/마감일 수집 | OAuth 2.0 |
| Slack API | 커뮤니케이션 데이터 (P2) | OAuth 2.0 |
| Claude API (Anthropic) | AI 분석/생성 | API Key |

## 코딩 규칙

### 일반
- TypeScript strict mode 사용
- 함수형 컴포넌트 + React Hooks 사용
- 한 파일에 한 컴포넌트만
- 파일명: kebab-case (예: priority-scorer.ts)
- 컴포넌트명: PascalCase (예: PriorityCard)

### 네이밍
- API Routes: `/api/[resource]/route.ts`
- 타입 파일: `types/[domain].ts`
- 환경 변수: `NEXT_PUBLIC_` 접두사는 클라이언트 노출 시만 사용

### 코드 품질
- 주석은 한국어로 작성
- 복잡한 로직에는 반드시 주석 추가
- 에러 핸들링은 try-catch로 명시적으로 처리
- console.log 대신 적절한 로깅 사용

### Supabase
- DB 스키마 변경 시 항상 migration 파일 생성
- Row Level Security (RLS) 정책 필수 적용
- 타입은 Supabase CLI로 자동 생성

### AI (Claude API)
- 프롬프트는 별도 파일로 관리 (`lib/claude/prompts/`)
- API 호출 시 항상 에러 핸들링 포함
- 토큰 사용량 로깅

## 참고 문서

구현 시 반드시 아래 문서를 참조할 것:
- `docs/PRD.md` — 전체 제품 요구사항 및 기능 정의
- `docs/system-architecture.md` — 3-Layer 시스템 구조 및 컴포넌트 상세
- `docs/data-pipeline.md` — 데이터 수집 → 정제 → 추론 → 피드백 흐름
- `docs/IA.md` — 7개 화면 구조 및 63개 기능 목록

## 보안

- AES-256 기반 데이터 암호화
- 접근 권한 관리 (Supabase RLS)
- OAuth 토큰 안전 저장 (.env.local, 서버사이드만 접근)
- API Key는 절대 클라이언트에 노출 금지
