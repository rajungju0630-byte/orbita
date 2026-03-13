# OrbitA — Data Pipeline 설계도

## 개요

OrbitA의 데이터 파이프라인은 4단계로 구성된다: 수집 → 정제 → 추론/생성 → 피드백 루프. 피드백이 다시 추론 단계에 반영되는 순환 구조를 갖는다.

---

## 1. Data Ingestion (데이터 수집)

### 데이터 소스

| 소스 | 수집 방식 | 수집 데이터 |
|------|----------|------------|
| Notion API | API 연동 | 문서 텍스트 |
| Google Calendar API | API 연동 | 일정 메타데이터 |
| Jira API | API 연동 | 태스크 상태, 마감일 |
| 회의록/메모 | 수동 입력/붙여넣기 | 비정형 텍스트 |

### 출력
- 4개 소스에서 수집된 **원시 데이터** → Data Preprocessing 단계로 전달

---

## 2. Data Preprocessing (데이터 정제)

### 처리 흐름

```
원시 데이터 (4개 소스)
    ↓
Data Aggregator (통합 수집기) — 여러 소스의 원시 데이터를 하나로 통합
    ↓ 비정형 데이터
Metadata Normalizer (데이터 정규화) — 포맷/스키마 통일, 정규화 처리
    ↓ 구조화된 메타데이터
Context Bundle Generator (프로젝트 단위 클러스터링) — 프로젝트 기준으로 관련 데이터를 묶어 Context Bundle 생성
```

### 컴포넌트 상세

- **Data Aggregator**: Notion, Calendar, Jira, 수동 입력에서 온 원시 데이터를 하나의 스트림으로 통합
- **Metadata Normalizer**: 비정형 데이터를 구조화된 메타데이터로 정규화 (포맷 통일, 필드 매핑)
- **Context Bundle Generator**: 정규화된 데이터를 프로젝트 단위로 클러스터링하여 Context Bundle 생성

### 출력
- **Context Bundle** → AI Inference 단계의 Priority Scoring Engine과 Deliverable Builder 양쪽에 입력

---

## 3. AI Inference (추론 및 생성)

### 처리 흐름

```
Context Bundle (from Preprocessing)
    ├──→ Priority Scoring Engine — 마감/정체/중요도 계산 → 우선순위 리스트 출력
    └──→ Deliverable Builder — 템플릿 + 프롬프트 매핑 → 산출물 초안 출력
              ↓                                ↓
              └──────── 사용자 대시보드 ────────┘
```

### 컴포넌트 상세

- **Priority Scoring Engine**: Context Bundle을 입력받아 마감일, 업무 정체도, 중요도를 계산하여 우선순위 리스트를 생성
- **Deliverable Builder**: Context Bundle을 입력받아 템플릿에 프롬프트를 매핑하고 산출물 초안을 자동 생성

### 출력
- Priority Scoring Engine → **우선순위 리스트** → 사용자 대시보드에 표시
- Deliverable Builder → **산출물 초안** → 사용자 대시보드에 표시

---

## 4. Feedback & Retraining (피드백 루프)

### 처리 흐름

```
사용자 대시보드 (인터랙션 발생)
    ↓ 인터랙션 데이터
사용자 행동 로그 수집 — 수용 / 무시 / 수정 행동 기록
    ↓ 행동/피드백 데이터
Edge Case Tagger — 예외 상황 분류 및 태깅
    ↓ 학습 데이터셋 (DB 저장)
Model Optimizer — 알고리즘 정교화
    ├──→ Priority Scoring Engine (가중치 업데이트)
    └──→ Deliverable Builder (프롬프트/구조 개선)
```

### 컴포넌트 상세

- **사용자 행동 로그 수집**: 사용자가 추천/산출물에 대해 수용, 무시, 수정한 행동 데이터를 기록
- **Edge Case Tagger**: 수집된 피드백 중 예외 상황을 분류하고 태깅하여 학습 데이터셋으로 저장
- **Model Optimizer**: 학습 데이터셋을 기반으로 알고리즘을 정교화

### 재학습 반영 (순환 구조)
- Model Optimizer → Priority Scoring Engine: **가중치 업데이트** (점수 계산 정확도 향상)
- Model Optimizer → Deliverable Builder: **프롬프트/구조 개선** (산출물 품질 향상)

---

## 5. 전체 파이프라인 요약

```
[Notion, Calendar, Jira, 수동입력]
        ↓ 원시 데이터
   Data Aggregator → Metadata Normalizer → Context Bundle Generator
        ↓ Context Bundle
   ┌─── Priority Scoring Engine (우선순위 리스트)
   └─── Deliverable Builder (산출물 초안)
        ↓
   사용자 대시보드
        ↓ 인터랙션 데이터
   행동 로그 수집 → Edge Case Tagger → Model Optimizer
        ↓ 재학습 반영 (점선 루프)
   ┌─── Priority Scoring Engine (가중치 업데이트)
   └─── Deliverable Builder (프롬프트/구조 개선)
```

핵심: 사용자가 사용할수록 피드백 데이터가 쌓이고, Model Optimizer가 Priority Scorer와 Deliverable Builder를 지속 개선하는 **자기강화 순환(Data Flywheel)** 구조.
