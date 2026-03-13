"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import {
  Zap,
  ChevronRight,
  CheckCircle,
  Circle,
  MessageSquare,
  BarChart2,
  CalendarDays,
  ArrowRight,
  Bot,
  AlertCircle,
  Loader2,
  RefreshCw,
} from "lucide-react";

// ─── 타입 ─────────────────────────────────────────────────────────────────────

type Props = {
  workspaceName: string;
  connectedProviders: string[];
};

type EngineStepStatus = "idle" | "loading" | "success" | "error";

type EngineRunState = {
  overallStatus: "idle" | "running" | "success" | "warning" | "error";
  summary: string;
  detail?: string;
  steps: {
    onboarding: EngineStepStatus;
    pipeline: EngineStepStatus;
    recommendation: EngineStepStatus;
  };
};

const CONNECT_ROUTE_MAP: Record<string, string | null> = {
  notion: "/api/integrations/notion/connect",
  google_calendar: "/api/integrations/google-calendar/connect",
  jira: null,
  slack: null,
};

// ─── 상수 ─────────────────────────────────────────────────────────────────────

const ENGINE_STEPS = [
  {
    num: 1,
    title: "데이터 통합 수집",
    desc: "업무 행동, 일정, 문서, 커뮤니케이션 데이터를 한 곳으로 모읍니다.",
    active: true,
  },
  {
    num: 2,
    title: "지능형 패턴 인식",
    desc: "비정형 데이터에서 인간이 인지하지 못하는 상관관계를 AI가 분석합니다.",
    active: false,
  },
  {
    num: 3,
    title: "초개인화 추천",
    desc: "알고리즘 기반으로 최적화된 작업 우선순위와 문서를 제안합니다.",
    active: false,
  },
  {
    num: 4,
    title: "피드백 및 모델 개선",
    desc: "당신의 선택을 학습하여 엔진의 정확도를 실시간으로 높입니다.",
    active: false,
  },
];

const INTEGRATIONS = [
  { key: "notion", label: "Notion Docs" },
  { key: "google_calendar", label: "Google Calendar" },
  { key: "jira", label: "Jira Tasks" },
  { key: "slack", label: "Slack Messages" },
];

const PRIORITY_ITEMS = [
  { label: "신규 서비스 기획안 검토", score: "92%", active: true },
  { label: "팀 주간 회의 자료 준비", score: "78%", active: false },
  { label: "고객 피드백 로그 분석", score: "45%", active: false },
];

const SCHEDULE_ITEMS = [
  {
    time: "오전 10:00",
    task: "PRD 최종 검토",
    badge: "마감 임박 · 집중 시간 추천",
    badgeColor: "bg-rose-100 text-red-500",
  },
  {
    time: "오후 02:00",
    task: "디자인 리뷰 회의",
    badge: "관련 문서 3개 자동 연결",
    badgeColor: "bg-blue-50 text-blue-600",
  },
  {
    time: "오후 04:00",
    task: "Jira 백로그 정리",
    badge: "낮은 긴급도 · 여유 시간 배치",
    badgeColor: "bg-gray-100 text-gray-500",
  },
];

// ─── 연동 아이콘 ───────────────────────────────────────────────────────────────

function IntegrationIcon({ provider, connected }: { provider: string; connected: boolean }) {
  const baseClass = connected ? "text-cyan-600" : "text-gray-400";
  if (provider === "notion") return <span className={`font-bold text-sm ${baseClass}`}>N</span>;
  if (provider === "google_calendar") return <CalendarDays className={`w-5 h-5 ${baseClass}`} />;
  if (provider === "jira") return <BarChart2 className={`w-5 h-5 ${baseClass}`} />;
  if (provider === "slack") return <MessageSquare className={`w-5 h-5 ${baseClass}`} />;
  return null;
}

function integrationActionLabel(provider: string, connected: boolean) {
  if (!connected) return "연결하기";
  if (provider === "notion" || provider === "google_calendar") return "다시 연결";
  return "연결됨";
}

// ─── 메인 컴포넌트 ─────────────────────────────────────────────────────────────

export default function OnboardingClient({ workspaceName, connectedProviders }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [starting, setStarting] = useState(false);
  const [engineState, setEngineState] = useState<EngineRunState>({
    overallStatus: "idle",
    summary: "연결 후 순환 엔진을 가동하면 데이터 수집과 추천 생성이 순차적으로 진행됩니다.",
    steps: {
      onboarding: "idle",
      pipeline: "idle",
      recommendation: "idle",
    },
  });
  const isConnected = (key: string) => connectedProviders.includes(key);
  const connectedCount = connectedProviders.length;

  const callbackMessage = useMemo(() => {
    const connected = searchParams.get("connected");
    const error = searchParams.get("error");

    if (error) {
      return {
        tone: "error" as const,
        text: decodeURIComponent(error),
      };
    }

    if (connected === "notion") {
      return {
        tone: "success" as const,
        text: "Notion 연동이 완료되었습니다. 이제 데이터 동기화를 시작할 수 있어요.",
      };
    }

    if (connected === "google_calendar") {
      return {
        tone: "success" as const,
        text: "Google Calendar 연동이 완료되었습니다. 이제 일정 데이터까지 함께 분석할 수 있어요.",
      };
    }

    return null;
  }, [searchParams]);

  const handleConnect = (key: string) => {
    const route = CONNECT_ROUTE_MAP[key];

    if (!route) {
      setEngineState({
        overallStatus: "warning",
        summary: "아직 준비 중인 연동입니다.",
        detail: key === "jira" ? "Jira 연동은 다음 단계에서 연결할 예정입니다." : "Slack 연동은 다음 단계에서 연결할 예정입니다.",
        steps: {
          onboarding: "idle",
          pipeline: "idle",
          recommendation: "idle",
        },
      });
      return;
    }

    window.location.href = route;
  };

  async function parseResponse(response: Response) {
    const data = (await response.json().catch(() => ({}))) as {
      code?: string;
      error?: string;
      message?: string;
      warnings?: string[];
      stats?: {
        work_items?: number;
        bundles?: number;
        notion_pages?: number;
        calendar_events?: number;
      };
    };

    if (!response.ok) {
      throw new Error(data.error ?? "요청 처리 중 오류가 발생했습니다.");
    }

    return data;
  }

  const handleStartEngine = async () => {
    if (starting) return;
    setStarting(true);

    if (connectedCount === 0) {
      setEngineState({
        overallStatus: "warning",
        summary: "먼저 데이터 소스를 1개 이상 연결해주세요.",
        detail: "Notion 또는 Google Calendar를 연결해야 추천 생성에 필요한 데이터가 쌓입니다.",
        steps: {
          onboarding: "idle",
          pipeline: "idle",
          recommendation: "idle",
        },
      });
      setStarting(false);
      return;
    }

    setEngineState({
      overallStatus: "running",
      summary: "워크스페이스 설정을 저장하고 데이터를 모으는 중입니다.",
      detail: "연결된 데이터 양에 따라 5~20초 정도 걸릴 수 있어요.",
      steps: {
        onboarding: "loading",
        pipeline: "idle",
        recommendation: "idle",
      },
    });

    try {
      const completeRes = await fetch("/api/onboarding/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      await parseResponse(completeRes);

      setEngineState({
        overallStatus: "running",
        summary: "온보딩 저장이 완료되었습니다. 이제 데이터를 동기화합니다.",
        steps: {
          onboarding: "success",
          pipeline: "loading",
          recommendation: "idle",
        },
      });

      const syncRes = await fetch("/api/pipeline/sync", { method: "POST" });
      const syncData = await parseResponse(syncRes);

      if (syncData.code === "NO_DATA") {
        setEngineState({
          overallStatus: "warning",
          summary: "연동은 되었지만 아직 분석할 데이터가 충분하지 않습니다.",
          detail: "Notion 문서를 수정하거나 캘린더 일정이 잡힌 뒤 다시 동기화해보세요.",
          steps: {
            onboarding: "success",
            pipeline: "success",
            recommendation: "idle",
          },
        });
        return;
      }

      setEngineState({
        overallStatus: "running",
        summary: "데이터 동기화가 완료되었습니다. 우선순위 추천을 생성합니다.",
        detail: [
          syncData.stats?.work_items && syncData.stats?.bundles
            ? `${syncData.stats.work_items}개의 항목으로 ${syncData.stats.bundles}개 번들을 만들었습니다.`
            : null,
          typeof syncData.stats?.notion_pages === "number" && typeof syncData.stats?.calendar_events === "number"
            ? `Notion ${syncData.stats.notion_pages}개, Calendar ${syncData.stats.calendar_events}개를 수집했습니다.`
            : null,
          ...(syncData.warnings ?? []),
        ]
          .filter(Boolean)
          .join(" "),
        steps: {
          onboarding: "success",
          pipeline: "success",
          recommendation: "loading",
        },
      });

      const recommendRes = await fetch("/api/recommend", { method: "GET" });
      const recommendData = await parseResponse(recommendRes);

      setEngineState({
        overallStatus: "success",
        summary: "순환 엔진 가동이 완료되었습니다.",
        detail: recommendData.message ?? "이제 대시보드와 추천 화면에서 결과를 확인할 수 있습니다.",
        steps: {
          onboarding: "success",
          pipeline: "success",
          recommendation: "success",
        },
      });

      window.setTimeout(() => {
        router.push("/dashboard");
      }, 800);
    } catch (e) {
      const message = e instanceof Error ? e.message : "순환 엔진 가동 중 오류가 발생했습니다.";
      setEngineState((prev) => ({
        overallStatus: "error",
        summary: "순환 엔진 가동이 중단되었습니다.",
        detail: message,
        steps: {
          onboarding: prev.steps.onboarding === "loading" ? "error" : prev.steps.onboarding,
          pipeline: prev.steps.pipeline === "loading" ? "error" : prev.steps.pipeline,
          recommendation:
            prev.steps.recommendation === "loading" ? "error" : prev.steps.recommendation,
        },
      }));
    } finally {
      setStarting(false);
    }
  };

  const statusToneClass = {
    idle: "border-slate-200 bg-white text-slate-600",
    running: "border-blue-200 bg-blue-50 text-blue-700",
    success: "border-emerald-200 bg-emerald-50 text-emerald-700",
    warning: "border-amber-200 bg-amber-50 text-amber-700",
    error: "border-rose-200 bg-rose-50 text-rose-700",
  }[engineState.overallStatus];

  const stepItems = [
    { key: "onboarding", label: "워크스페이스 설정 저장", status: engineState.steps.onboarding },
    { key: "pipeline", label: "데이터 동기화 및 번들 생성", status: engineState.steps.pipeline },
    { key: "recommendation", label: "우선순위 추천 생성", status: engineState.steps.recommendation },
  ] as const;

  return (
    <div className="w-full bg-slate-50 min-h-screen flex flex-col">

      {/* ── 헤더 ── */}
      <header className="w-full h-20 bg-white border-b border-slate-200 flex items-center">
        <div className="w-full max-w-[1440px] mx-auto px-6 flex justify-between items-center">
          <div className="flex items-center">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="pl-2 text-xl font-bold text-blue-600">OrbitA</span>
          </div>
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-4">
              <span className="text-xs font-medium text-slate-500">온보딩 진행률</span>
              <div className="w-48 h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className="w-[45%] h-2 bg-blue-600 rounded-full" />
              </div>
              <span className="text-sm font-bold text-blue-600">45%</span>
            </div>
            <button
              onClick={() => router.push("/dashboard")}
              className="text-sm text-slate-900 hover:text-slate-600 transition-colors"
            >
              나중에 하기
            </button>
          </div>
        </div>
      </header>

      {/* ── 본문 ── */}
      <main className="w-full max-w-[1440px] mx-auto px-14 py-12 flex gap-16 items-start">

        {/* 왼쪽 패널 */}
        <div className="flex-1 flex flex-col gap-8">

          {/* 타이틀 영역 */}
          <div className="flex flex-col gap-4">
            <span className="px-3 py-1 bg-blue-50 rounded-full border border-blue-600 text-xs font-semibold text-blue-600 w-fit">
              Onboarding Guide
            </span>
            <h1 className="text-4xl font-semibold text-slate-800 leading-tight">
              지속적으로 가속되는 <br />
              <span className="text-blue-600">순환 엔진</span> 구조
            </h1>
            <p className="text-base font-medium text-gray-500 leading-6">
              OrbitA는 일회성 도구가 아닙니다. 사용할수록 데이터가 쌓이고, AI가 당신의 비즈니스를 더 정교하게 학습하는 플라이휠(Flywheel)입니다.
            </p>
          </div>

          {/* 엔진 단계 */}
          <div className="flex flex-col gap-8 pb-4">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <BarChart2 className="w-5 h-5 text-blue-600" />
                <span className="text-base font-medium text-slate-800">엔진 작동 단계</span>
              </div>
              <span className="text-xs text-gray-400">Step 1 of 4</span>
            </div>
            {ENGINE_STEPS.map((step) => (
              <div key={step.num} className={`flex gap-4 ${!step.active ? "opacity-50" : ""}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${step.active ? "bg-blue-600" : "bg-gray-200"}`}>
                  <span className={`text-base font-bold ${step.active ? "text-white" : "text-gray-500"}`}>
                    {step.num}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <p className="text-base font-bold text-slate-800">{step.title}</p>
                  <p className="text-sm text-gray-500 leading-5">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* 핵심 해자 카드 */}
          <div className="p-6 bg-blue-50 rounded-2xl border border-blue-100 flex gap-4">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center shrink-0">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-base font-bold text-slate-800">핵심 해자(Moat) 구축</p>
              <p className="text-xs text-gray-500 leading-5">
                사용할수록 개인화된 데이터가 쌓여 타 서비스로 이동이 어려워지며, 경쟁사가 따라올 수 없는 업무 가속도가 생깁니다.
              </p>
            </div>
          </div>

          <div className={`rounded-2xl border px-5 py-4 ${statusToneClass}`}>
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                {engineState.overallStatus === "running" ? (
                  <Loader2 className="w-5 h-5 mt-0.5 animate-spin" />
                ) : engineState.overallStatus === "error" ? (
                  <AlertCircle className="w-5 h-5 mt-0.5" />
                ) : engineState.overallStatus === "success" ? (
                  <CheckCircle className="w-5 h-5 mt-0.5" />
                ) : (
                  <RefreshCw className="w-5 h-5 mt-0.5" />
                )}
                <div>
                  <p className="text-sm font-semibold">{engineState.summary}</p>
                  {engineState.detail && <p className="text-xs mt-1 opacity-80 leading-5">{engineState.detail}</p>}
                </div>
              </div>
              {engineState.overallStatus !== "running" && (
                <button
                  type="button"
                  onClick={handleStartEngine}
                  className="shrink-0 px-4 py-2 rounded-lg bg-white/80 text-xs font-semibold text-slate-700 hover:bg-white"
                >
                  다시 시도
                </button>
              )}
            </div>

            <div className="mt-4 grid gap-2 md:grid-cols-3">
              {stepItems.map((step) => (
                <div key={step.key} className="rounded-xl bg-white/70 px-3 py-3 flex items-center gap-2">
                  {step.status === "loading" ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : step.status === "success" ? (
                    <CheckCircle className="w-4 h-4" />
                  ) : step.status === "error" ? (
                    <AlertCircle className="w-4 h-4" />
                  ) : (
                    <Circle className="w-4 h-4" />
                  )}
                  <span className="text-xs font-medium">{step.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 오른쪽 패널 */}
        <div className="w-[650px] flex flex-col gap-12 shrink-0">

          {/* 데이터 소스 연결 */}
          <div className="flex flex-col gap-6">
            <div className="flex justify-between items-start">
              <div className="flex flex-col gap-1">
                <h2 className="text-2xl font-bold text-slate-900">데이터 소스 연결</h2>
                <p className="text-sm font-medium text-gray-500">연결된 데이터가 많을수록 AI 추천이 정교해집니다.</p>
              </div>
              <button className="px-4 py-2 bg-white rounded-lg shadow-sm border border-slate-100 flex items-center gap-1 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors">
                전체 보기
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            {callbackMessage && (
              <div
                className={`rounded-xl border px-4 py-3 text-sm ${
                  callbackMessage.tone === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-rose-200 bg-rose-50 text-rose-700"
                }`}
              >
                {callbackMessage.text}
              </div>
            )}
            <div className="grid grid-cols-2 gap-4">
              {INTEGRATIONS.map((intg) => {
                const connected = isConnected(intg.key);
                return (
                  <button
                    key={intg.key}
                    onClick={() => handleConnect(intg.key)}
                    className={`p-4 rounded-xl border flex justify-between items-center text-left transition-colors ${
                      connected
                        ? "bg-cyan-50 border-cyan-100"
                        : "bg-white border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center shadow-sm ${connected ? "bg-white" : "bg-gray-50"}`}>
                        <IntegrationIcon provider={intg.key} connected={connected} />
                      </div>
                      <span className="text-base font-medium text-slate-800">{intg.label}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`text-xs font-semibold ${
                          connected ? "text-cyan-700" : "text-slate-500"
                        }`}
                      >
                        {integrationActionLabel(intg.key, connected)}
                      </span>
                      {connected ? (
                        <div className="w-5 h-5 bg-white rounded-full flex items-center justify-center">
                          <CheckCircle className="w-4 h-4 text-cyan-600" />
                        </div>
                      ) : (
                        <Circle className="w-5 h-5 text-gray-400" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col gap-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900">현재 연결 상태</p>
                  <p className="text-xs text-slate-500 mt-1">
                    {connectedCount > 0
                      ? `${connectedCount}개의 소스가 연결되었습니다. 이제 동기화와 추천 생성을 진행할 수 있어요.`
                      : "아직 연결된 데이터 소스가 없습니다. 최소 1개를 연결한 뒤 시작해주세요."}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-slate-100 text-xs font-semibold text-slate-600">
                  {connectedCount}/4 연결됨
                </span>
              </div>
            </div>
          </div>

          {/* 핵심 기능 미리보기 */}
          <div className="flex flex-col gap-6">
            <h2 className="text-2xl font-bold text-slate-900">핵심 기능 미리보기</h2>

            <div className="grid grid-cols-2 gap-6">
              {/* AI 챗봇 카드 */}
              <div className="p-6 bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center">
                    <Bot className="w-5 h-5 text-blue-600" />
                  </div>
                  <span className="text-base font-medium text-slate-800">지능형 AI 컨텍스트 챗봇</span>
                </div>
                <p className="text-sm text-gray-500 leading-5">
                  문서, 태스크, 일정 정보를 모두 알고 있는 비서와 대화하세요.
                </p>
                <div className="pt-2 flex flex-col gap-3">
                  <div className="flex justify-end items-start gap-2">
                    <div className="px-4 py-2 bg-gray-50 rounded-tl-2xl rounded-bl-2xl rounded-br-2xl text-sm text-gray-700">
                      내일 오전 회의 준비물 알려줘.
                    </div>
                    <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center shrink-0">
                      <span className="text-blue-600 text-[10px] font-bold">나</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <div className="w-6 h-6 bg-blue-50 rounded-full flex items-center justify-center shrink-0">
                      <Bot className="w-3 h-3 text-blue-600" />
                    </div>
                    <div className="flex-1 max-w-64 px-4 py-3 bg-blue-600 rounded-tr-2xl rounded-bl-2xl rounded-br-2xl text-xs text-white leading-5">
                      Jira 티켓 #402와 Notion 기획안 내용을 바탕으로 3가지 포인트를 정리했습니다.
                    </div>
                  </div>
                </div>
              </div>

              {/* 우선순위 카드 */}
              <div className="p-6 bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center">
                    <BarChart2 className="w-5 h-5 text-blue-600" />
                  </div>
                  <span className="text-base font-medium text-slate-800">데이터 기반 우선순위</span>
                </div>
                <p className="text-sm text-gray-500 leading-5">
                  마감일, 의존성 리스트를 분석하여 지금 가장 중요한 일을 정렬합니다.
                </p>
                <div className="pt-2 flex flex-col gap-2">
                  {PRIORITY_ITEMS.map((item) => (
                    <div key={item.label} className={`px-3 py-2 rounded-lg border border-gray-100 flex justify-between items-center ${item.active ? "bg-gray-50" : ""}`}>
                      <div className="flex items-center gap-2">
                        <MessageSquare className={`w-4 h-4 ${item.active ? "text-blue-600" : "text-gray-400"}`} />
                        <span className="text-xs text-slate-800">{item.label}</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${item.active ? "bg-white shadow-sm border-blue-100 text-blue-600" : "bg-gray-50 border-gray-100 text-gray-500"}`}>
                        {item.score}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 일정 카드 */}
            <div className="p-6 bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center">
                  <CalendarDays className="w-5 h-5 text-blue-600" />
                </div>
                <span className="text-base font-medium text-slate-800">AI 맞춤 일정 설계</span>
              </div>
              <p className="text-sm text-gray-500 leading-5">
                회의, 마감, 태스크 의존성을 분석하여 최적의 실행 타이밍을 제안합니다.
              </p>
              <div className="pt-2 flex flex-col gap-2">
                {SCHEDULE_ITEMS.map((item) => (
                  <div key={item.time} className="px-3 py-2 bg-gray-50 rounded-lg border border-gray-100 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <CalendarDays className="w-4 h-4 text-blue-600" />
                      <span className="text-xs font-semibold text-blue-600 w-20">{item.time}</span>
                      <span className="text-xs text-slate-800">{item.task}</span>
                    </div>
                    <span className={`px-2 py-1 rounded-md text-[10px] font-bold ${item.badgeColor}`}>
                      {item.badge}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* ── CTA 바 ── */}
      <div className="w-full py-8 flex justify-center">
        <div className="w-[900px] flex flex-col gap-4">
          <div className="px-9 py-6 bg-white rounded-2xl border border-gray-100 shadow-xl flex justify-between items-center">
            <div className="flex flex-col gap-1">
              <p className="text-lg font-bold text-black">데이터 엔진 가동 준비 완료</p>
              <p className="text-sm text-gray-500">지금 바로 프로젝트의 비즈니스 플라이휠을 돌려보세요.</p>
            </div>
            <div className="flex items-center gap-4">
              <button className="px-6 py-3 rounded-xl border border-gray-200 text-sm text-slate-800 hover:bg-slate-50 transition-colors">
                데모 보기
              </button>
              <button
                onClick={handleStartEngine}
                disabled={starting}
                className="px-7 py-3 bg-blue-600 rounded-xl flex items-center gap-2 text-sm font-bold text-white hover:bg-blue-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {starting ? "가동 중..." : "순환 엔진 가동하기"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── 푸터 ── */}
      <footer className="w-full p-8 border-t border-slate-100 flex justify-between items-center">
        <p className="text-xs text-slate-400">© 2026 OrbitA Intelligence Productivity System. All rights reserved.</p>
        <div className="flex items-center gap-6">
          <button className="text-xs text-slate-400 hover:text-slate-600">이용약관</button>
          <button className="text-xs text-slate-400 hover:text-slate-600">개인정보처리방침</button>
          <button className="text-xs text-slate-400 hover:text-slate-600">도움말</button>
          <button className="text-xs text-slate-400 hover:text-slate-600">문의하기</button>
        </div>
      </footer>

    </div>
  );
}
