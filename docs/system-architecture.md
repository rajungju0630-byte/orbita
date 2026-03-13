# OrbitA — System Architecture (3-Layer Architecture, Data Flywheel Structure)

## 개요

OrbitA는 3개의 레이어(Data / AI / UX)로 구성되며, 피드백 루프를 통해 지속적으로 학습하는 Data Flywheel 구조를 채택한다.

---

## 1. Data Layer

### 1-1. 외부 데이터 소스
| 소스 | 역할 |
|------|------|
| Slack | 팀 커뮤니케이션 데이터 수집 |
| Notion | 문서/위키 데이터 수집 |
| Google Calendar | 일정/미팅 데이터 수집 |
| Jira | 태스크/이슈 데이터 수집 |

### 1-2. 컴포넌트 흐름

```
[Slack, Notion, Google Calendar, Jira]
        ↓ (각각 연동)
   Data Collector
        ↓
   Data Pipeline — 정규화 · 정제 · 클러스터링
        ↓
   Context DB (저장소)
        ↓
   Edge Case Tagger — 예외 데이터 태깅 · 학습 자료 분류 → dump(비정상 데이터 별도 저장)
        ↓
   AES-256 암호화 · 접근 권한 관리 (보안 레이어)
```

### 1-3. 컴포넌트 상세

- **Data Collector**: 4개 외부 소스에서 원시 데이터를 수집하는 통합 수집기
- **Data Pipeline**: 수집된 데이터를 정규화 → 정제 → 클러스터링 순서로 가공
- **Context DB**: 가공된 컨텍스트 데이터를 저장하는 데이터베이스. API를 통해 AI Layer에 데이터 제공
- **Edge Case Tagger**: 예외적/비정상 데이터를 태깅하고 학습 자료로 분류. 처리 불가 데이터는 dump로 별도 저장
- **보안 레이어**: AES-256 암호화 및 접근 권한 관리 적용

---

## 2. AI Layer

### 2-1. 컴포넌트 흐름

```
   Context Engine — Bundle 조합 · 의미론적 검색
        ↓
   Priority Scorer — 마감 · 정체 · 의존성 리스크 점수화
        ↓
   Personalization Engine — 행동 패턴 학습 · 개인화 가중치 반영
        ↓
   Model DB (개인화 데이터 저장)
        ↓
   Deliverable Builder — 프롬프트 구조화 · 맥락 기반 초안 생성
        ↓
   Recommendation API — 추천 결과 · 산출물 초안 전달
        ↓
   Feedback Processor — 수용 / 수정 / 거부 → Edge Case 재분류
```

### 2-2. 컴포넌트 상세

- **Context Engine**: Data Layer의 Context DB에서 받은 Context Bundle을 조합하고 의미론적 검색 수행
- **Priority Scorer**: 마감일, 업무 정체, 의존성 관계를 분석하여 리스크 점수화
- **Personalization Engine**: 사용자 행동 패턴을 학습하고 개인화 가중치를 반영
- **Model DB**: 개인화 데이터(학습된 가중치, 사용자 프로필)를 저장하는 데이터베이스
- **Deliverable Builder**: 프롬프트를 구조화하고 맥락 기반으로 산출물 초안을 생성
- **Recommendation API**: 최종 추천 결과와 산출물 초안을 UX Layer에 전달하는 API
- **Feedback Processor**: 사용자 피드백(수용/수정/거부)을 처리하고 Edge Case를 재분류하여 Data Layer로 전달

---

## 3. UX Layer

### 3-1. 컴포넌트 흐름

```
   Main Dashboard — 오늘 Top3 · 진행률 · 지연 리스크 알림
        ↓
   Chatbot Interface — 자연어 명령 · Zero Learning Curve
        ↓
   Deliverable Viewer — 산출물 확인 · 수정 · 확정 · 후속 연결
        ↓
   [Stat Cache] + [View Rates] ← cron sync
        ↓
   Admin Monitor — 순환 속도 · 채택률 · 모델 성능 KPI
        ↓
   Feedback Collector — 수용 / 수정 / 거부 인터랙션 캡처
```

### 3-2. 컴포넌트 상세

- **Main Dashboard**: 오늘의 Top3 우선 업무, 진행률, 지연 리스크 알림을 표시
- **Chatbot Interface**: 자연어 명령 기반 인터페이스. Zero Learning Curve 지향
- **Deliverable Viewer**: AI가 생성한 산출물을 확인 · 수정 · 확정하고 후속 작업에 연결
- **Stat Cache / View Rates**: 통계 캐시와 조회율 데이터를 저장. cron sync로 주기적 동기화
- **Admin Monitor**: 데이터 순환 속도, 추천 채택률, 모델 성능 KPI를 모니터링
- **Feedback Collector**: 사용자의 수용/수정/거부 인터랙션을 캡처하여 AI Layer로 전달

---

## 4. 레이어 간 데이터 흐름

### 4-1. 정방향 흐름 (데이터 → 추천)

```
Data Layer              AI Layer                UX Layer
───────────            ──────────             ──────────
Context DB ──API──→ Context Engine
                          ↓
                    (처리 파이프라인)
                          ↓
                    Recommendation API ──→ Main Dashboard
                                              ↓
                                        (사용자에게 표시)
```

- **Data → AI**: Context DB에서 API를 통해 Context Bundle을 Context Engine에 전달
- **AI → UX**: Recommendation API에서 추천 결과를 Main Dashboard에 전달

### 4-2. 피드백 루프 (학습 순환)

```
UX Layer                AI Layer                Data Layer
──────────            ──────────             ───────────
Feedback Collector ──→ Feedback Processor ──→ Edge Case Tagger
                       (수용/수정/거부           (Edge Case 전달)
                        → 재분류)
```

- **UX → AI**: Feedback Collector가 사용자 인터랙션(수용/수정/거부)을 Feedback Processor에 전달
- **AI → Data**: Feedback Processor가 재분류한 Edge Case를 Data Layer의 Edge Case Tagger에 전달

### 4-3. 전체 순환 요약

```
Data Layer → (Context Bundle) → AI Layer → (추천 결과) → UX Layer
   ↑                                                        ↓
   └──── (Edge Case 전달) ← AI Layer ← (피드백 루프) ←──────┘
```

이 순환 구조가 OrbitA의 Data Flywheel의 핵심이며, 사용할수록 추천 품질이 향상된다.
