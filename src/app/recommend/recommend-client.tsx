"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  FolderOpen,
  Sparkles,
  MessageSquare,
  Settings,
  Bell,
  Search,
  Zap,
  LogOut,
  ChevronRight,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { RecommendationItem } from "@/types/ai";
import type { WorkItem } from "@/types/integrations";
import type { FeedbackType } from "@/types/database";

type PriorityRecommendationRow = {
  id: string;
  recommendations: RecommendationItem[] | null;
  context_bundle_id: string | null;
  context_summary?: string | null;
  created_at: string;
};

type Props = {
  userId: string;
  userName: string;
  initialRecommendation: PriorityRecommendationRow | null;
  initialBundleItems: WorkItem[];
};

type FeedbackStatusMap = Record<string, FeedbackType>;

const NAV_ITEMS = [
  { icon: <LayoutDashboard className="w-5 h-5" />, label: "대시보드", href: "/dashboard", active: false },
  { icon: <FolderOpen className="w-5 h-5" />, label: "프로젝트 조회", href: "/project", active: false },
  { icon: <Sparkles className="w-5 h-5" />, label: "AI 추천", href: "/recommend", active: true },
  { icon: <MessageSquare className="w-5 h-5" />, label: "AI 챗봇", href: "/chat", active: false },
  { icon: <Settings className="w-5 h-5" />, label: "설정 및 관리", href: "/settings", active: false },
];

function scoreTag(scoreTotal: number) {
  if (scoreTotal >= 90) return { label: "긴급", className: "bg-rose-100 text-red-500 border-l-red-500", scoreClass: "text-red-500" };
  if (scoreTotal >= 80) return { label: "보통", className: "bg-gray-100 text-gray-500 border-l-gray-500", scoreClass: "text-gray-500" };
  return { label: "여유", className: "bg-gray-100 text-gray-500 border-l-gray-500", scoreClass: "text-gray-500" };
}

function groupBySource(items: WorkItem[]) {
  const groups: Record<string, WorkItem[]> = {};
  for (const item of items) {
    const key = item.source;
    if (!groups[key]) groups[key] = [];
    groups[key].push(item);
  }
  return groups;
}

function Sidebar() {
  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-white border-r border-slate-200 flex flex-col justify-between z-10">
      <div>
        <div className="p-6 flex items-center">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <span className="pl-2 text-xl font-bold text-blue-600">OrbitA</span>
        </div>

        <nav className="p-4 flex flex-col gap-1">
          <p className="px-2 text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">
            Main Menu
          </p>
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-colors ${
                item.active
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-500 hover:bg-slate-50"
              }`}
            >
              {item.icon}
              <span className={item.active ? "font-medium" : "font-normal"}>
                {item.label}
              </span>
              {item.active && (
                <span className="ml-auto w-1.5 h-1.5 bg-white rounded-full" />
              )}
            </Link>
          ))}
        </nav>
      </div>

      <div className="p-4 flex flex-col gap-4">
        <form action="/auth/signout" method="POST">
          <button
            type="submit"
            className="w-full flex items-center gap-3 px-3 py-2 text-sm text-slate-500 hover:text-slate-700 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            로그아웃
          </button>
        </form>
      </div>
    </aside>
  );
}

export default function RecommendClient({
  userId,
  userName,
  initialRecommendation,
  initialBundleItems,
}: Props) {
  const [recommendation, setRecommendation] = useState<PriorityRecommendationRow | null>(initialRecommendation);
  const [bundleItems, setBundleItems] = useState<WorkItem[]>(initialBundleItems);
  const [loadingAction, setLoadingAction] = useState<"sync" | "recommend" | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [feedbackStatus, setFeedbackStatus] = useState<FeedbackStatusMap>({});
  const [submittingFeedbackKey, setSubmittingFeedbackKey] = useState<string | null>(null);

  const recommendations = recommendation?.recommendations ?? [];
  const top = recommendations[0] ?? null;
  const nextList = recommendations.slice(1, 4);

  const sourceGroups = useMemo(() => groupBySource(bundleItems), [bundleItems]);

  function feedbackKeyFor(item: RecommendationItem) {
    return `${item.rank}:${item.title}`;
  }

  async function loadFeedbacks(recommendationId: string) {
    const supabase = createClient();
    const { data } = await supabase
      .from("feedbacks")
      .select("feedback_type, modified_content, created_at")
      .eq("recommendation_id", recommendationId)
      .order("created_at", { ascending: false });

    const nextMap: FeedbackStatusMap = {};

    for (const row of data ?? []) {
      let itemKey: string | null = null;

      if (typeof row.modified_content === "string") {
        try {
          const parsed = JSON.parse(row.modified_content) as { item_key?: string };
          itemKey = parsed.item_key ?? null;
        } catch {
          itemKey = null;
        }
      }

      if (itemKey && !nextMap[itemKey]) {
        nextMap[itemKey] = row.feedback_type as FeedbackType;
      }
    }

    setFeedbackStatus(nextMap);
  }

  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel("priority_recommendations_changes")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "priority_recommendations",
          filter: `user_id=eq.${userId}`,
        },
        async (payload) => {
          const row = payload.new as PriorityRecommendationRow;
          setRecommendation(row);
          setFeedbackStatus({});

          if (row.context_bundle_id) {
            const { data: bundle } = await supabase
              .from("context_bundles")
              .select("raw_data")
              .eq("id", row.context_bundle_id)
              .maybeSingle();
            setBundleItems(((bundle?.raw_data as { items?: WorkItem[] } | null)?.items ?? []));
          }

          await loadFeedbacks(row.id);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId]);

  useEffect(() => {
    if (!recommendation?.id) {
      setFeedbackStatus({});
      return;
    }

    void loadFeedbacks(recommendation.id);
  }, [recommendation?.id]);

  async function runAction(action: "sync" | "recommend") {
    setLoadingAction(action);
    setActionMessage(null);

    try {
      const response = await fetch(action === "sync" ? "/api/pipeline/sync" : "/api/recommend", {
        method: action === "sync" ? "POST" : "GET",
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string; message?: string };

      if (!response.ok) {
        throw new Error(data.error ?? "요청 처리 중 오류가 발생했습니다.");
      }

      setActionMessage(
        data.message ??
          (action === "sync"
            ? "데이터 동기화를 다시 실행했습니다."
            : "우선순위 추천을 다시 생성했습니다.")
      );
    } catch (error) {
      setActionMessage(error instanceof Error ? error.message : "요청 처리 중 오류가 발생했습니다.");
    } finally {
      setLoadingAction(null);
    }
  }

  async function submitFeedback(item: RecommendationItem, type: FeedbackType) {
    if (!recommendation?.id) {
      setActionMessage("저장할 추천 결과가 아직 없습니다.");
      return;
    }

    const itemKey = feedbackKeyFor(item);
    setSubmittingFeedbackKey(itemKey);
    setActionMessage(null);

    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          recommendation_id: recommendation.id,
          feedback_type: type,
          item_key: itemKey,
          item_rank: item.rank,
          item_title: item.title,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as { error?: string; message?: string };

      if (!response.ok) {
        throw new Error(data.error ?? "피드백을 저장하지 못했습니다.");
      }

      setFeedbackStatus((prev) => ({
        ...prev,
        [itemKey]: type,
      }));
      setActionMessage(data.message ?? "피드백이 저장되었습니다.");
    } catch (error) {
      setActionMessage(error instanceof Error ? error.message : "피드백 저장 중 오류가 발생했습니다.");
    } finally {
      setSubmittingFeedbackKey(null);
    }
  }

  return (
    <div className="relative bg-slate-50 min-h-screen">
      <Sidebar />

      <div className="pl-64">
        <div className="p-8 flex flex-col gap-8 items-center">
          {/* 헤더 */}
          <div className="w-full max-w-[1120px] flex justify-between items-center">
            <div className="relative w-96">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="업무, 프로젝트, 또는 팀원 검색..."
                className="w-full pl-10 pr-4 py-2 bg-slate-100 rounded-full text-sm text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              />
            </div>

            <div className="flex items-center">
              <div className="p-1 relative">
                <Bell className="w-6 h-6 text-slate-400" />
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white" />
              </div>
              <div className="pl-6 flex items-center gap-3">
                <div className="text-right">
                  <p className="text-sm font-bold text-slate-900">{userName}</p>
                  <p className="text-[10px] text-slate-400">Product Design Team</p>
                </div>
                <img
                  src="https://placehold.co/40x40"
                  alt="프로필"
                  className="w-10 h-10 rounded-full border-2 border-white shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)]"
                />
              </div>
            </div>
          </div>

          {/* 타이틀 */}
          <div className="w-full max-w-[1120px] flex flex-col gap-1">
            <h1 className="text-2xl font-bold text-slate-900 leading-8">오늘의 추천 우선순위</h1>
            <p className="text-base text-slate-500 leading-6">
              {recommendation?.context_summary?.trim()
                ? recommendation.context_summary
                : `${userName}님의 활동 데이터를 분석하여 핵심 액션을 찾았습니다.`}
            </p>
            <div className="mt-4 flex items-center gap-3 flex-wrap">
              <button
                type="button"
                onClick={() => runAction("sync")}
                disabled={loadingAction !== null}
                className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                {loadingAction === "sync" ? "동기화 중..." : "데이터 다시 동기화"}
              </button>
              <button
                type="button"
                onClick={() => runAction("recommend")}
                disabled={loadingAction !== null}
                className="px-4 py-2 rounded-lg bg-blue-600 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {loadingAction === "recommend" ? "생성 중..." : "추천 다시 생성"}
              </button>
              {actionMessage && (
                <span className="text-sm text-slate-500">{actionMessage}</span>
              )}
            </div>
          </div>

          {/* 메인 카드 + 요약 */}
          <div className="w-full max-w-[1120px] grid grid-cols-[1fr_320px] gap-8 items-start">
            {/* 메인 추천 */}
            <div className={`p-8 bg-white rounded-3xl shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] border-l-4 ${top ? scoreTag(top.score.total).className.split(" ").find((c) => c.startsWith("border-l-")) : "border-l-slate-200"} flex flex-col gap-6`}>
              {top ? (
                <>
                  <div className="flex justify-between items-start gap-6">
                    <div className="flex-1 flex flex-col gap-2">
                      <div className="flex items-center gap-3">
                        <span className={`px-2 py-1 rounded-md text-[10px] font-bold ${scoreTag(top.score.total).className.replace(/border-l-\\S+/, "")}`}>
                          {scoreTag(top.score.total).label}
                        </span>
                        <div className="flex items-center gap-1 text-xs text-slate-500">
                          <span>•</span>
                          <span>{top.estimated_time ? top.estimated_time : "오늘 내로"}</span>
                        </div>
                      </div>
                      <h2 className="text-2xl font-semibold text-slate-800 leading-8">
                        {top.title}
                      </h2>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className={`text-3xl font-bold leading-9 ${scoreTag(top.score.total).scoreClass}`}>
                        {top.score.total}점
                      </div>
                      <div className="text-[10px] font-bold text-slate-400 uppercase leading-4">
                        AI SCORE
                      </div>
                    </div>
                  </div>

                  <div className="px-5 pt-3 pb-5 bg-slate-50 rounded-xl">
                    <p className="text-sm text-slate-600 leading-6">
                      “{top.justification}”
                    </p>
                  </div>

                  <div className="flex gap-4 flex-wrap">
                    {Array.from(new Set((bundleItems ?? []).filter((i) => top.source_items?.includes(i.id)).map((i) => i.source)))
                      .slice(0, 3)
                      .map((source) => (
                        <span key={source} className="px-3 py-1 bg-slate-100 rounded text-xs font-medium text-slate-600">
                          {source === "google_calendar" ? "Calendar" : source[0]?.toUpperCase() + source.slice(1)}
                        </span>
                      ))}
                  </div>

                  <div className="pt-3.5 flex gap-3">
                    <button className="flex-1 py-3 rounded-xl outline outline-1 outline-offset-[-1px] outline-slate-200 text-sm text-slate-600 hover:bg-slate-50">
                      상세 보기
                    </button>
                    <button
                      type="button"
                      onClick={() => submitFeedback(top, "accepted")}
                      disabled={submittingFeedbackKey === feedbackKeyFor(top)}
                      className="flex-1 py-3 bg-blue-600 rounded-xl text-sm text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                      {submittingFeedbackKey === feedbackKeyFor(top)
                        ? "적용 중..."
                        : feedbackStatus[feedbackKeyFor(top)] === "accepted"
                          ? "적용 완료"
                          : "우선순위 적용"}
                    </button>
                  </div>
                </>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 flex flex-col gap-4">
                  <div className="flex items-center gap-2 text-slate-800">
                    <AlertCircle className="w-5 h-5 text-amber-500" />
                    <p className="text-base font-semibold">아직 추천 결과가 없습니다</p>
                  </div>
                  <p className="text-sm text-slate-500 leading-6">
                    분석할 Context Bundle이 없거나 동기화된 데이터가 충분하지 않습니다. 온보딩에서 연동 상태를 확인한 뒤 다시 동기화하거나 추천 생성을 실행해주세요.
                  </p>
                  <div className="flex items-center gap-3 flex-wrap">
                    <Link
                      href="/onboarding"
                      className="px-4 py-2 rounded-xl outline outline-1 outline-offset-[-1px] outline-slate-200 text-sm text-slate-700 hover:bg-white"
                    >
                      연동 상태 확인
                    </Link>
                    <button
                      type="button"
                      onClick={() => runAction("recommend")}
                      disabled={loadingAction !== null}
                      className="px-4 py-2 rounded-xl bg-blue-600 text-sm text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                      추천 생성 시도
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* AI 분석 요약 */}
            <div className="p-8 bg-blue-600 rounded-[32px] shadow-[0px_8px_10px_-6px_rgba(191,219,254,1)] shadow-[0px_20px_25px_-5px_rgba(191,219,254,1)] overflow-hidden relative">
              <div className="absolute w-40 h-40 -top-10 right-0 bg-white/10 rounded-full pointer-events-none" />
              <h3 className="text-white text-xl font-bold leading-7">AI 분석 요약</h3>
              <div className="mt-4 flex flex-col gap-3">
                {recommendations.slice(0, 3).length > 0 ? (
                  recommendations.slice(0, 3).map((item, idx) => (
                    <div key={item.rank ?? idx} className="flex gap-3 items-start">
                      <div className="w-5 h-5 bg-white/20 rounded-xl flex items-center justify-center shrink-0">
                        <span className="text-white text-[10px] font-bold">{idx + 1}</span>
                      </div>
                      <p className="text-white/80 text-xs leading-4">
                        {item.description || item.next_action || item.justification}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-white/80 text-xs leading-5">
                    추천이 생성되면 이곳에 핵심 분석 요약이 표시됩니다.
                  </p>
                )}
              </div>

              <button className="mt-6 w-full p-4 bg-white rounded-2xl text-sm font-bold text-black hover:bg-slate-50">
                상세 리포트 보기
              </button>
            </div>
          </div>

          {/* 다음 업무 리스트 */}
          <div className="w-full max-w-[1120px] flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold text-slate-900 leading-7">다음 업무 리스트</h3>
              <button className="flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-slate-600">
                전체 보기
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4">
              {nextList.map((item) => (
                <div
                  key={item.rank}
                  className={`p-8 bg-white rounded-3xl shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] border-l-4 ${
                    scoreTag(item.score.total).className.split(" ").find((c) => c.startsWith("border-l-")) ?? "border-l-slate-200"
                  } flex flex-col justify-between gap-5`}
                >
                  <div className="flex justify-between items-start gap-4">
                    <div className="flex-1 overflow-hidden">
                      <div className="flex items-center gap-3 mb-2">
                        <span className={`px-2 py-1 rounded-md text-[10px] font-bold ${scoreTag(item.score.total).className.replace(/border-l-\\S+/, "")}`}>
                          {scoreTag(item.score.total).label}
                        </span>
                        <span className="text-xs text-slate-500">{item.estimated_time ?? "내일 내로"}</span>
                      </div>
                      <div className="text-base font-semibold text-slate-800 leading-8 truncate">
                        {item.title}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className={`text-2xl font-bold leading-9 ${scoreTag(item.score.total).scoreClass}`}>
                        {item.score.total}점
                      </div>
                      <div className="text-[10px] font-bold text-slate-400 uppercase leading-4">AI SCORE</div>
                    </div>
                  </div>

                  <div className="px-5 pt-3 pb-5 bg-slate-50 rounded-xl">
                    <p className="text-sm text-slate-600 leading-6 line-clamp-2">“{item.justification}”</p>
                  </div>

                  <div className="flex gap-3">
                    <button className="flex-1 h-9 rounded-md outline outline-1 outline-offset-[-1px] outline-slate-200 text-xs text-slate-600 hover:bg-slate-50">
                      상세 보기
                    </button>
                    <button
                      type="button"
                      onClick={() => submitFeedback(item, "accepted")}
                      disabled={submittingFeedbackKey === feedbackKeyFor(item)}
                      className="flex-1 h-9 bg-blue-600 rounded-md text-xs text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                      {submittingFeedbackKey === feedbackKeyFor(item)
                        ? "적용 중..."
                        : feedbackStatus[feedbackKeyFor(item)] === "accepted"
                          ? "적용 완료"
                          : "우선순위 적용"}
                    </button>
                  </div>
                </div>
              ))}

              {nextList.length === 0 && (
                <div className="col-span-3 text-sm text-slate-500 bg-white rounded-3xl p-8 outline outline-1 outline-slate-100">
                  표시할 다음 업무가 없습니다.
                </div>
              )}
            </div>
          </div>

          {/* 연결된 소스 데이터 */}
          <div className="w-full max-w-[1120px] flex flex-col gap-4">
            <h3 className="text-lg font-bold text-slate-900 leading-7">연결된 소스 데이터</h3>
            <div className="flex flex-col gap-4">
              {Object.entries(sourceGroups).slice(0, 3).map(([source, items]) => (
                <div key={source} className="p-8 bg-white rounded-3xl shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] outline outline-1 outline-offset-[-1px] outline-slate-100">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <span className="px-2 py-1 bg-slate-50 rounded-md text-[10px] font-bold text-slate-500">
                        {source === "google_calendar" ? "Calendar" : source[0]?.toUpperCase() + source.slice(1)}
                      </span>
                      <span className="text-base font-semibold text-slate-800 leading-8">
                        {items[0]?.title ?? "연결된 항목"}
                      </span>
                      <span className="text-xs text-slate-400">
                        ({items.length}개)
                      </span>
                    </div>
                    <button className="text-xs text-slate-400 hover:text-slate-600">접기</button>
                  </div>
                  <div className="mt-4 px-5 pt-3 pb-5 bg-slate-50 rounded-xl">
                    <p className="text-xs text-slate-700 leading-5">
                      {items[0]?.description ? `“${items[0].description}”` : "세부 내용이 없습니다."}
                    </p>
                  </div>
                </div>
              ))}

              {bundleItems.length === 0 && (
                <div className="text-sm text-slate-500 bg-white rounded-3xl p-8 outline outline-1 outline-slate-100">
                  표시할 연결 데이터가 없습니다. 먼저 데이터 수집을 실행해주세요.
                </div>
              )}
            </div>
          </div>

          {/* CTA */}
          <div className="w-full max-w-[1120px] px-9 py-6 bg-white rounded-2xl outline outline-1 outline-offset-[-1px] outline-slate-100 flex justify-between items-center gap-6">
            <div className="flex-1">
              <p className="text-lg font-bold text-black leading-7">모든 추천 결과가 마음에 드시나요?</p>
              <p className="text-sm text-gray-500 leading-5">
                한번의 클릭으로 오늘의 캘린더와 할 일 목록에 AI 추천 순위를 반영할 수 있습니다.
              </p>
            </div>
            <div className="flex items-center gap-4">
              <button className="px-6 py-3 rounded-xl outline outline-1 outline-offset-[-1px] outline-gray-200 text-sm font-medium text-slate-800 hover:bg-slate-50">
                나중에 하기
              </button>
              <button className="px-7 py-3 bg-blue-600 rounded-xl text-sm font-bold text-white hover:bg-blue-700">
                우선순위 일괄 적용하기
              </button>
            </div>
          </div>

          {/* 푸터 */}
          <footer className="w-full max-w-[1120px] pt-8 border-t border-slate-100 flex justify-between items-center">
            <p className="text-xs text-slate-400">
              © 2026 OrbitA Intelligence Productivity System. All rights reserved.
            </p>
            <div className="flex items-center gap-6">
              <button className="text-xs text-slate-400 hover:text-slate-600">이용약관</button>
              <button className="text-xs text-slate-400 hover:text-slate-600">개인정보처리방침</button>
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />
                <span className="text-xs text-slate-400">시스템 정상 작동 중</span>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
