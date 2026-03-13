"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  FolderOpen,
  Sparkles,
  MessageSquare,
  Settings,
  Bell,
  Search,
  Plus,
  Zap,
  Clock,
  LogOut,
  Calendar,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Bot,
  RefreshCw,
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { createClient } from "@/lib/supabase/client";
import type { RecommendationItem } from "@/types/ai";
import type { CalendarEvent } from "@/types/integrations";

// ─── Mock Data ───────────────────────────────────────────────────────────────

const TOP3 = [
  {
    tag: "디자인",
    tagColor: "bg-blue-50 text-blue-500",
    score: 98,
    scoreColor: "text-blue-600",
    title: "신규 브랜드 가이드라인 완성",
    desc: "디자인 마감일이 2일 남았습니다. AI가 우선순위를 높게 책정했습니다.",
    time: "45분 소요 예상",
  },
  {
    tag: "재무",
    tagColor: "bg-indigo-50 text-indigo-500",
    score: 92,
    scoreColor: "text-indigo-500",
    title: "분기별 매출 보고서 작성",
    desc: "어제 누락된 데이터가 감지되었습니다. 빠른 보완이 필요합니다.",
    time: "1시간 20분 소요 예상",
  },
  {
    tag: "관리",
    tagColor: "bg-slate-50 text-slate-500",
    score: 85,
    scoreColor: "text-slate-500",
    title: "팀 회의 아젠다 정리",
    desc: "오늘 오후 3시 회의를 위한 사전 준비 사항입니다.",
    time: "15분 소요 예상",
  },
];

const DONUT_DATA = [
  { name: "진행 완료", value: 32, color: "#2563EB" },
  { name: "상태 비율", value: 47, color: "#34D399" },
  { name: "긴급", value: 21, color: "#FB7185" },
];

const BAR_DATA = [
  { label: "P0", value: 4 },
  { label: "P1", value: 7 },
  { label: "P2", value: 12 },
  { label: "P3", value: 5 },
];

const PROJECTS = [
  { name: "모바일 앱 v2.0 리뉴얼", tag: "디자인", progress: 78, color: "bg-blue-500" },
  { name: "하반기 마케팅 캠페인 수립", tag: "마케팅", progress: 45, color: "bg-blue-400" },
  { name: "AI 추천 엔진 고도화", tag: "개발", progress: 92, color: "bg-blue-600" },
];

const NOTIFICATIONS = [
  {
    icon: <Sparkles className="w-5 h-5 text-blue-600" />,
    bg: "bg-blue-50",
    title: "AI가 새로운 업무 우선순위를 제안했습니다.",
    time: "방금 전",
  },
  {
    icon: <AlertTriangle className="w-5 h-5 text-rose-500" />,
    bg: "bg-rose-50",
    title: "[긴급] 서버 자원 사용량이 90%를 초과했습니다.",
    time: "5분 전",
  },
  {
    icon: <CheckCircle className="w-5 h-5 text-emerald-500" />,
    bg: "bg-emerald-50",
    title: "김지후 팀장이 디자인 가이드를 승인했습니다.",
    time: "12분 전",
  },
  {
    icon: <Calendar className="w-5 h-5 text-blue-600" />,
    bg: "bg-blue-50",
    title: "오늘 오후 3시 팀 주간 회의가 예정되어 있습니다.",
    time: "45분 전",
  },
  {
    icon: <CheckCircle className="w-5 h-5 text-emerald-500" />,
    bg: "bg-emerald-50",
    title: "신규 프로젝트 'v2.0 리뉴얼'이 생성되었습니다.",
    time: "2시간 전",
  },
];

const NOTIFICATION_REFRESH_TIMES = ["방금 전", "1분 전", "6분 전", "14분 전", "1시간 전"];

const WEEK_DAYS = ["월", "화", "수", "목", "금", "토", "일"];
const SEOUL_TIME_ZONE = "Asia/Seoul";

const NAV_ITEMS = [
  { icon: <LayoutDashboard className="w-5 h-5" />, label: "대시보드", href: "/dashboard", active: true },
  { icon: <FolderOpen className="w-5 h-5" />, label: "프로젝트 조회", href: "/project", active: false },
  { icon: <Sparkles className="w-5 h-5" />, label: "AI 추천", href: "/recommend", active: false },
  { icon: <MessageSquare className="w-5 h-5" />, label: "AI 챗봇", href: "/chat", active: false },
  { icon: <Settings className="w-5 h-5" />, label: "설정 및 관리", href: "/settings", active: false },
];

// ─── Components ───────────────────────────────────────────────────────────────

function Sidebar() {
  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-white border-r border-slate-200 flex flex-col justify-between z-10">
      {/* 로고 */}
      <div>
        <div className="p-6 flex items-center">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <span className="pl-2 text-xl font-bold text-blue-600">OrbitA</span>
        </div>

        {/* 네비게이션 */}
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

      {/* 하단 */}
      <div className="p-4 flex flex-col gap-4">
        {/* 업그레이드 카드 */}
        <div className="p-4 bg-blue-50 rounded-2xl outline outline-1 outline-offset-[-1px] outline-blue-100">
          <div className="flex items-center gap-2 mb-2">
            <Zap className="w-4 h-4 text-blue-600" />
            <span className="text-xs font-bold text-blue-600">AI PRO PLAN</span>
          </div>
          <p className="text-[10px] text-slate-500 leading-4 mb-3">
            고도화된 AI 통계와 무제한 자동화 워크플로우를 경험해보세요.
          </p>
          <button className="w-full py-2 bg-blue-600 rounded-lg text-xs font-bold text-white text-center hover:bg-blue-700 transition-colors">
            업그레이드 하기
          </button>
        </div>

        {/* 로그아웃 */}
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

function getSeoulNow() {
  return new Date(new Date().toLocaleString("en-US", { timeZone: SEOUL_TIME_ZONE }));
}

function formatSeoulDateLabel(date: Date) {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: SEOUL_TIME_ZONE,
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  }).format(date);
}

function getSeoulWeekDates(date: Date) {
  const day = date.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = new Date(date);
  monday.setDate(date.getDate() + mondayOffset);

  return Array.from({ length: 7 }, (_, index) => {
    const current = new Date(monday);
    current.setDate(monday.getDate() + index);

    return {
      key: current.toISOString(),
      dateNumber: current.getDate(),
      isToday:
        current.getFullYear() === date.getFullYear() &&
        current.getMonth() === date.getMonth() &&
        current.getDate() === date.getDate(),
      hasEvent: false,
    };
  });
}

function getSeoulDateKey(input: string) {
  const date = new Date(input);
  const year = new Intl.DateTimeFormat("en-CA", {
    timeZone: SEOUL_TIME_ZONE,
    year: "numeric",
  }).format(date);
  const month = new Intl.DateTimeFormat("en-CA", {
    timeZone: SEOUL_TIME_ZONE,
    month: "2-digit",
  }).format(date);
  const day = new Intl.DateTimeFormat("en-CA", {
    timeZone: SEOUL_TIME_ZONE,
    day: "2-digit",
  }).format(date);

  return `${year}-${month}-${day}`;
}

function formatCalendarEventTime(event: CalendarEvent) {
  const startValue = event.start.dateTime ?? event.start.date;
  if (!startValue) return "시간 미정";

  if (event.start.date && !event.start.dateTime) {
    return "종일";
  }

  const date = new Date(startValue);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: SEOUL_TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).formatToParts(date);

  const dayPeriod = parts.find((part) => part.type === "dayPeriod")?.value?.toUpperCase();
  const hour = parts.find((part) => part.type === "hour")?.value ?? "";
  const minute = parts.find((part) => part.type === "minute")?.value ?? "00";

  const koreanDayPeriod = dayPeriod === "AM" ? "오전" : "오후";
  return `${koreanDayPeriod} ${hour}:${minute}`;
}

function getUpcomingWeeklyEvent(events: CalendarEvent[], todayKey: string, weekDateKeys: string[]) {
  return (
    events.find((event) => {
      const startValue = event.start.dateTime ?? event.start.date;
      if (!startValue) return false;

      const eventKey = getSeoulDateKey(startValue);
      return weekDateKeys.includes(eventKey) && eventKey >= todayKey;
    }) ??
    events.find((event) => {
      const startValue = event.start.dateTime ?? event.start.date;
      return startValue ? weekDateKeys.includes(getSeoulDateKey(startValue)) : false;
    }) ??
    null
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────

type Props = {
  userId: string;
  userName: string;
  initialRecommendations: RecommendationItem[];
  initialCalendarEvents: CalendarEvent[];
};

function toTop3Card(item: RecommendationItem) {
  const total = item.score.total;
  const tag = total >= 90 ? "긴급" : total >= 80 ? "중요" : "추천";
  const tagColor =
    total >= 90
      ? "bg-rose-50 text-rose-500"
      : total >= 80
        ? "bg-indigo-50 text-indigo-500"
        : "bg-slate-50 text-slate-500";
  const scoreColor =
    total >= 90 ? "text-rose-500" : total >= 80 ? "text-indigo-500" : "text-slate-500";

  return {
    tag,
    tagColor,
    score: total,
    scoreColor,
    title: item.title,
    desc: item.justification || item.description,
    time: item.estimated_time ?? "소요 시간 미정",
  };
}

export default function DashboardClient({
  userId,
  userName,
  initialRecommendations,
  initialCalendarEvents,
}: Props) {
  const firstName = userName.length >= 2 ? userName.slice(-2) : userName;
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>(initialRecommendations);
  const [loadingAction, setLoadingAction] = useState<"sync" | "recommend" | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [seoulNow, setSeoulNow] = useState<Date>(() => getSeoulNow());
  const [calendarEvents] = useState<CalendarEvent[]>(initialCalendarEvents);
  const [notifications, setNotifications] = useState(NOTIFICATIONS);
  const [isRefreshingNotifications, setIsRefreshingNotifications] = useState(false);

  const top3 = useMemo(() => {
    if (!recommendations || recommendations.length === 0) return [];
    return recommendations.slice(0, 3).map(toTop3Card);
  }, [recommendations]);
  const todayLabel = useMemo(() => formatSeoulDateLabel(seoulNow), [seoulNow]);
  const todayKey = useMemo(() => getSeoulDateKey(seoulNow.toISOString()), [seoulNow]);
  const weekDates = useMemo(() => {
    const baseWeek = getSeoulWeekDates(seoulNow);
    const eventDateKeys = new Set(
      calendarEvents
        .map((event) => event.start.dateTime ?? event.start.date)
        .filter((value): value is string => Boolean(value))
        .map((value) => getSeoulDateKey(value))
    );

    return baseWeek.map((date) => ({
      ...date,
      hasEvent: eventDateKeys.has(getSeoulDateKey(date.key)),
    }));
  }, [calendarEvents, seoulNow]);
  const upcomingWeeklyEvent = useMemo(
    () => getUpcomingWeeklyEvent(calendarEvents, todayKey, weekDates.map((date) => getSeoulDateKey(date.key))),
    [calendarEvents, todayKey, weekDates]
  );

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("priority_recommendations_dashboard")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "priority_recommendations",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const row = payload.new as { recommendations?: RecommendationItem[] | null };
          setRecommendations((row.recommendations ?? []).slice(0, 3));
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId]);

  useEffect(() => {
    const now = getSeoulNow();
    const nextMidnight = new Date(now);
    nextMidnight.setHours(24, 0, 0, 0);

    const timeoutId = window.setTimeout(() => {
      setSeoulNow(getSeoulNow());
    }, nextMidnight.getTime() - now.getTime());

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [seoulNow]);

  function refreshNotifications() {
    setIsRefreshingNotifications(true);

    window.setTimeout(() => {
      setNotifications((prev) => {
        if (prev.length === 0) return prev;

        const rotated = [...prev.slice(1), prev[0]];
        return rotated.map((item, index) => ({
          ...item,
          time: NOTIFICATION_REFRESH_TIMES[index] ?? item.time,
        }));
      });
      setIsRefreshingNotifications(false);
    }, 350);
  }

  async function runAction(action: "sync" | "recommend") {
    setLoadingAction(action);
    setStatusMessage(null);

    try {
      const response = await fetch(action === "sync" ? "/api/pipeline/sync" : "/api/recommend", {
        method: action === "sync" ? "POST" : "GET",
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string; message?: string };

      if (!response.ok) {
        throw new Error(data.error ?? "요청을 처리하지 못했습니다.");
      }

      setStatusMessage(
        data.message ??
          (action === "sync"
            ? "데이터 동기화를 다시 실행했습니다."
            : "우선순위 추천을 다시 생성했습니다.")
      );
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "요청 처리 중 오류가 발생했습니다.");
    } finally {
      setLoadingAction(null);
    }
  }

  return (
    <div className="relative bg-slate-50 min-h-screen">
      <Sidebar />

      <div className="pl-64">
        <div className="p-8 flex flex-col gap-8">

          {/* ── 헤더 ── */}
          <div className="flex items-center gap-6">
            {/* 검색 */}
            <div className="relative max-w-xl flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="업무, 프로젝트, 또는 팀원 검색..."
                className="w-full pl-10 pr-4 py-2 bg-slate-100 rounded-full text-sm text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              />
            </div>

            {/* 유저 */}
            <div className="ml-auto flex shrink-0 items-center gap-3">
              <div className="relative">
                <Bell className="w-6 h-6 text-slate-400" />
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white" />
              </div>
              <div className="flex items-center gap-2.5">
                <div className="text-right">
                  <p className="text-sm font-bold text-slate-900">{userName}</p>
                  <p className="text-[10px] text-slate-400">Product Design Team</p>
                </div>
                <img
                  src="https://placehold.co/40x40"
                  alt="프로필"
                  className="w-10 h-10 rounded-full border-2 border-white shadow-sm"
                />
              </div>
            </div>
          </div>

          {/* ── 본문 ── */}
          <div className="flex gap-8 items-start">

            {/* 왼쪽 메인 */}
            <div className="flex-1 flex flex-col gap-8 min-w-0">

              {/* 인사 */}
              <div className="flex items-start justify-between gap-6">
                <div className="min-w-0">
                  <h1 className="text-2xl font-bold text-slate-900">
                    안녕하세요, {firstName}님! 👋
                  </h1>
                  <p className="mt-1 text-base text-slate-500">
                    AI가 추천하는 오늘 최적의 업무경로를 확인해보세요.
                  </p>
                </div>
                <Link
                  href="/onboarding"
                  className="inline-flex h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium leading-none text-slate-700 shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] hover:bg-slate-50"
                >
                  연동 관리
                </Link>
              </div>

              {/* 오늘의 Top 3 */}
              <section className="flex flex-col gap-4">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-blue-600" />
                    <h2 className="text-lg font-bold text-slate-900">오늘의 Top 3</h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => runAction("sync")}
                      disabled={loadingAction !== null}
                      className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-60"
                    >
                      {loadingAction === "sync" ? "동기화 중..." : "데이터 다시 수집"}
                    </button>
                    <button
                      type="button"
                      onClick={() => runAction("recommend")}
                      disabled={loadingAction !== null}
                      className="px-3 py-2 rounded-lg bg-blue-600 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                      {loadingAction === "recommend" ? "생성 중..." : "추천 다시 생성"}
                    </button>
                  </div>
                </div>

                {statusMessage && (
                  <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
                    {statusMessage}
                  </div>
                )}

                {top3.length > 0 ? (
                  <div className="grid grid-cols-3 gap-4">
                    {top3.map((item, i) => (
                      <div
                        key={i}
                        className="bg-white rounded-2xl shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] outline outline-1 outline-offset-[-1px] outline-slate-100 px-5 pt-5 pb-3.5 flex flex-col gap-4"
                      >
                        <div className="flex flex-col gap-4">
                          <div className="flex justify-between items-start">
                            <span className={`px-2 py-1 rounded-md text-[10px] font-bold ${item.tagColor}`}>
                              {item.tag}
                            </span>
                            <div className="flex items-center gap-1">
                              <TrendingUp className={`w-4 h-4 ${item.scoreColor}`} />
                              <span className={`text-sm font-bold ${item.scoreColor}`}>
                                {item.score}점
                              </span>
                            </div>
                          </div>
                          <div className="flex flex-col gap-1.5">
                            <p className="text-base font-bold text-slate-800 truncate">
                              {item.title}
                            </p>
                            <p className="text-xs text-slate-400 leading-5 line-clamp-2">
                              {item.desc}
                            </p>
                          </div>
                        </div>
                        <div className="pt-2.5 border-t border-slate-50 flex items-center gap-3">
                          <div className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span className="text-[10px] text-slate-400">{item.time}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Bot className="w-3 h-3 text-slate-400" />
                            <span className="text-[10px] text-slate-400">AI 추천</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] outline outline-1 outline-offset-[-1px] outline-slate-100 p-8 flex flex-col gap-4">
                    <div className="flex items-center gap-2 text-slate-800">
                      <RefreshCw className="w-5 h-5 text-blue-600" />
                      <p className="text-lg font-semibold">아직 추천 결과가 없습니다</p>
                    </div>
                    <p className="text-sm text-slate-500 leading-6">
                      연동된 데이터가 없거나 아직 분석 가능한 항목이 충분하지 않을 수 있어요. 먼저 데이터를 다시 수집하거나 추천 생성을 실행해보세요.
                    </p>
                    <div className="flex items-center gap-3">
                      <Link
                        href="/onboarding"
                        className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
                      >
                        연동 상태 확인
                      </Link>
                      <Link
                        href="/recommend"
                        className="px-4 py-2 rounded-lg bg-blue-600 text-sm font-medium text-white hover:bg-blue-700"
                      >
                        추천 화면으로 이동
                      </Link>
                    </div>
                  </div>
                )}
              </section>

              {/* 차트 행 */}
              <div className="grid grid-cols-2 gap-8">
                {/* 도넛 차트 */}
                <div className="bg-white rounded-3xl shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] outline outline-1 outline-offset-[-1px] outline-slate-100 p-6 flex flex-col gap-4">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-blue-600" />
                    <div>
                      <p className="text-sm font-bold text-slate-900">진행 현황 요약</p>
                      <p className="text-[10px] text-slate-400">전체 24개 업무의 실시간 진행률</p>
                    </div>
                  </div>
                  <div className="relative flex justify-center items-center h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={DONUT_DATA}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={88}
                          startAngle={90}
                          endAngle={-270}
                          dataKey="value"
                          strokeWidth={0}
                        >
                          {DONUT_DATA.map((entry, i) => (
                            <Cell key={i} fill={entry.color} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-2xl font-bold text-slate-900">78%</span>
                      <span className="text-[10px] text-slate-400">평균 진척도</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    {DONUT_DATA.map((item) => (
                      <div key={item.name} className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                        <span className="text-[10px] text-slate-800">{item.name}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 바 차트 */}
                <div className="relative bg-white rounded-3xl shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] outline outline-1 outline-offset-[-1px] outline-slate-100 p-6 flex flex-col gap-6 overflow-hidden">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-blue-600" />
                    <div>
                      <p className="text-sm font-bold text-slate-900">우선순위 분포</p>
                      <p className="text-[10px] text-slate-400">P0(긴급)부터 P3까지의 과업 분포</p>
                    </div>
                  </div>
                  <div className="relative flex-1 h-44 rounded-2xl bg-slate-50/80 pointer-events-none select-none">
                    <div className="absolute inset-0 bg-white/38 backdrop-blur-[4px]" />
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 px-6">
                    <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-600 shadow-sm">
                      준비중
                    </span>
                    <p className="text-center text-sm font-medium text-slate-500">
                      우선순위 분포 기능은 다음 버전에서 제공됩니다.
                    </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* 프로젝트 진행률 */}
              <div className="bg-white rounded-3xl shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] outline outline-1 outline-offset-[-1px] outline-slate-100 p-8 flex flex-col gap-6">
                <h2 className="text-lg font-bold text-slate-900">진행 중인 주요 프로젝트</h2>
                <div className="flex flex-col gap-8">
                  {PROJECTS.map((proj) => (
                    <div key={proj.name} className="flex flex-col gap-3">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-3">
                          <span className="w-2 h-2 bg-blue-500 rounded-full" />
                          <span className="text-sm font-bold text-slate-800">{proj.name}</span>
                          <span className="px-2 py-0.5 bg-slate-50 rounded outline outline-1 outline-offset-[-1px] outline-slate-100 text-[10px] text-slate-400">
                            {proj.tag}
                          </span>
                        </div>
                        <span className="text-sm font-bold text-blue-500">{proj.progress}%</span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-2 ${proj.color} rounded-full transition-all`}
                          style={{ width: `${proj.progress}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 오른쪽 패널 */}
            <div className="w-72 flex flex-col gap-8 shrink-0">

              {/* Quick Actions */}
              <div className="flex justify-between items-start">
                {[
                  { icon: <Plus className="w-6 h-6 text-white" />, label: "새 태스크", bg: "bg-blue-600 shadow-[0px_10px_15px_-3px_rgba(191,219,254,1)]" },
                  { icon: <Bot className="w-6 h-6 text-white" />, label: "AI 상담", bg: "bg-emerald-400 shadow-[0px_10px_15px_-3px_rgba(209,250,229,1)]" },
                  { icon: <Calendar className="w-6 h-6 text-slate-400" />, label: "일정 조회", bg: "bg-white outline outline-1 outline-offset-[-1px] outline-slate-200" },
                  { icon: <TrendingUp className="w-6 h-6 text-slate-400" />, label: "성과 보고", bg: "bg-white outline outline-1 outline-offset-[-1px] outline-slate-200" },
                ].map((action) => (
                  <button key={action.label} className="flex flex-col items-center gap-2">
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${action.bg}`}>
                      {action.icon}
                    </div>
                    <span className="text-xs font-medium text-slate-600">{action.label}</span>
                  </button>
                ))}
              </div>

              {/* 오늘의 요약 */}
              <div className="relative p-8 bg-blue-600 rounded-[32px] shadow-[0px_20px_25px_-5px_rgba(191,219,254,1)] overflow-hidden flex flex-col gap-1">
                <div className="absolute w-40 h-40 -top-10 right-0 bg-white/10 rounded-full pointer-events-none" />
                <h2 className="text-xl font-bold text-white">오늘의 요약</h2>
                <p className="text-xs text-white/70">{todayLabel}</p>
                <div className="flex justify-between items-end py-7">
                  <div className="flex flex-col gap-1">
                    <span className="text-4xl font-bold text-white">12개</span>
                    <span className="text-xs text-white/80">남은 업무</span>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-4xl font-bold text-white">4개</span>
                    <span className="text-xs text-white/80 text-right">오늘 완료</span>
                  </div>
                </div>
                <div className="p-4 bg-white/20 rounded-2xl backdrop-blur-sm flex items-center gap-3">
                  <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-3.5 h-3.5 text-white" />
                  </div>
                  <p className="text-xs font-medium text-white">
                    주의: 3시간 뒤 마케팅 시안 마감
                  </p>
                </div>
              </div>

              {/* 실시간 알림 */}
              <div className="bg-white rounded-3xl shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] outline outline-1 outline-offset-[-1px] outline-slate-100 p-8 flex flex-col gap-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-lg font-bold text-slate-900">실시간 알림</h2>
                  <button
                    type="button"
                    onClick={refreshNotifications}
                    disabled={isRefreshingNotifications}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-50 hover:text-slate-600 disabled:opacity-60"
                    aria-label="알림 새로고침"
                  >
                    <RefreshCw className={`w-4 h-4 ${isRefreshingNotifications ? "animate-spin" : ""}`} />
                  </button>
                </div>
                <div className="flex flex-col gap-6">
                  {notifications.map((notif, i) => (
                    <div key={i} className="flex items-start gap-4">
                      <div className={`w-10 h-10 ${notif.bg} rounded-xl flex items-center justify-center shrink-0`}>
                        {notif.icon}
                      </div>
                      <div className="flex flex-col gap-1">
                        <p className="text-sm font-bold text-slate-800 leading-5">{notif.title}</p>
                        <span className="text-[10px] text-slate-400">{notif.time}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <button className="w-full py-3 bg-slate-50 rounded-2xl outline outline-1 outline-offset-[-1px] outline-slate-100 text-xs font-bold text-slate-500 hover:bg-slate-100 transition-colors">
                  전체 알림 확인하기
                </button>
              </div>

              {/* 주간 일정 */}
              <div className="bg-white rounded-3xl shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] outline outline-1 outline-offset-[-1px] outline-slate-100 p-8 flex flex-col gap-6">
                <h2 className="text-lg font-bold text-slate-900">주간 일정</h2>
                <div className="grid grid-cols-7 gap-1">
                  {WEEK_DAYS.map((day) => (
                    <div key={day} className="flex flex-col items-center">
                      <span className="text-[10px] text-slate-400">{day}</span>
                    </div>
                  ))}
                  {weekDates.map((date) => (
                    <div key={date.key} className="flex flex-col items-center">
                      <div
                        className={`w-7 h-7 flex items-center justify-center rounded-lg text-xs font-bold ${
                          date.isToday
                            ? "bg-blue-600 text-white shadow-sm"
                            : "text-slate-800"
                        }`}
                      >
                        {date.dateNumber}
                      </div>
                      <span
                        className={`mt-1 h-1.5 w-1.5 rounded-full ${
                          date.hasEvent ? (date.isToday ? "bg-blue-200" : "bg-blue-500") : "bg-transparent"
                        }`}
                      />
                    </div>
                  ))}
                </div>
                <div className="p-4 bg-blue-50/50 rounded-2xl outline outline-1 outline-offset-[-1px] outline-blue-100">
                  <p className="text-[10px] font-bold text-blue-600 mb-1">UPCOMING EVENT</p>
                  <p className="text-sm font-bold text-slate-800">
                    {upcomingWeeklyEvent
                      ? `${formatCalendarEventTime(upcomingWeeklyEvent)} ${upcomingWeeklyEvent.summary || "일정"}`
                      : "이번 주 예정된 일정이 없습니다"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 푸터 */}
          <footer className="pt-8 border-t border-slate-100 flex justify-between items-center">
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
