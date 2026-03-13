"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  Zap,
  Plus,
  MessageSquare,
  Search,
  Bell,
  LogOut,
  Sparkles,
  Paperclip,
  Mic,
  Send,
  ChevronDown,
  ThumbsUp,
  ThumbsDown,
  RefreshCw,
} from "lucide-react";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
};

type ChatSession = {
  id: string;
  title: string;
  active?: boolean;
};

// 최근 대화 목록 (목업 데이터)
const RECENT_SESSIONS: ChatSession[] = [
  { id: "1", title: "프로젝트 리스크 요약", active: true },
  { id: "2", title: "Q3 분기 보고서 분석" },
  { id: "3", title: "신규 입사자 가이드 작성" },
  { id: "4", title: "API 연동 기술 명세" },
];

const PAST_SESSIONS: ChatSession[] = [
  { id: "5", title: "마케팅 캠페인 성과" },
  { id: "6", title: "디자인 시스템 업데이트" },
  { id: "7", title: "백로그 그루밍 회고" },
];

// 초기 메시지 예시 (목업 대화)
const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: "msg-1",
    role: "user",
    content:
      "OrbitA, 이번 주 진행 중인 프로젝트 중에서 가장 리스크가 높은\n작업 3가지만 알려줘.",
    timestamp: "오후 2:30",
  },
  {
    id: "msg-2",
    role: "assistant",
    content:
      "연결된 Jira 및 Slack 데이터를 분석한 결과, 현재 가장 우선순위가 높고 리스크가 감지된 3가지 작업입니다.",
    timestamp: "오후 2:31",
    // items는 아래 렌더링에서 별도 처리
  },
];

const SUGGESTED_PROMPTS = [
  "주간 성과 리포트 요약",
  "다음 주 주요 일정 체크",
  "미완료 태스크 목록",
  "팀 커뮤니케이션 리스크",
  "회의실 예약 현황",
];

const DATA_SOURCES = [
  { name: "Jira: Sprint 24", color: "bg-blue-500" },
  { name: "Slack: #general-tech", color: "bg-green-500" },
  { name: "Notion: Roadmap", color: "bg-orange-400" },
];

const NEXT_ACTIONS = [
  {
    id: "na-1",
    recommended: true,
    title: "프로젝트 매니저에게 알림 전송",
    description: "지연 중인 결제 모듈 리스크 보고",
  },
  {
    id: "na-2",
    recommended: false,
    title: "기술 명세서 초안 생성",
    description: "보안 업데이트 상세 요구사항 요약",
  },
];

const CONNECTED_SERVICES = ["Slack", "Jira", "Notion", "GitHub"];

type Props = {
  userId: string;
  userName: string;
};

function ChatSidebar() {
  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-white border-r border-slate-200 flex flex-col z-10">
      {/* 로고 */}
      <div className="p-6 flex items-center">
        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
          <Zap className="w-5 h-5 text-white" />
        </div>
        <span className="pl-2 text-xl font-bold text-blue-600">OrbitA</span>
      </div>

      {/* 새로운 채팅 버튼 */}
      <div className="px-4 pb-4">
        <button className="w-full flex items-center justify-center gap-2.5 px-3 py-2 bg-blue-600 text-white text-sm font-bold rounded-xl shadow-sm hover:bg-blue-700 transition-colors">
          <Plus className="w-4 h-4" />
          새로운 채팅 시작
        </button>
      </div>

      {/* 대화 목록 */}
      <div className="flex-1 px-4 flex flex-col gap-7 overflow-y-auto">
        {/* 최근 대화 */}
        <div className="flex flex-col gap-2">
          <p className="px-2 text-[10px] font-bold text-slate-400 uppercase leading-4 tracking-wide">
            최근 대화
          </p>
          {RECENT_SESSIONS.map((session) => (
            <button
              key={session.id}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-colors ${
                session.active
                  ? "bg-blue-50 text-blue-600 shadow-sm"
                  : "text-slate-500 hover:bg-slate-50"
              }`}
            >
              <MessageSquare
                className={`w-5 h-5 shrink-0 ${
                  session.active ? "text-blue-600" : "text-slate-500"
                }`}
              />
              <span
                className={`flex-1 text-left truncate ${
                  session.active ? "font-medium" : "font-normal"
                }`}
              >
                {session.title}
              </span>
              {session.active && (
                <span className="w-1.5 h-1.5 bg-blue-600 rounded-full shrink-0" />
              )}
            </button>
          ))}
        </div>

        {/* 이전 7일 */}
        <div className="flex flex-col gap-2">
          <p className="px-2 text-[10px] font-bold text-slate-400 uppercase leading-4 tracking-wide">
            이전 7일
          </p>
          {PAST_SESSIONS.map((session) => (
            <button
              key={session.id}
              className="w-full flex items-center gap-3 px-3 py-1.5 rounded-xl text-sm text-slate-500 hover:bg-slate-50 transition-colors"
            >
              <MessageSquare className="w-5 h-5 shrink-0 text-slate-500" />
              <span className="flex-1 text-left truncate font-normal">
                {session.title}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 로그아웃 */}
      <div className="p-4">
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

function AssistantRiskResponse() {
  return (
    <div className="flex flex-col items-start gap-3">
      <div className="flex items-start gap-3 w-full">
        {/* AI 아바타 */}
        <img
          src="https://placehold.co/40x40"
          alt="OrbitA AI"
          className="w-10 h-10 rounded-full border border-gray-100 shrink-0"
        />
        {/* 메시지 카드 */}
        <div className="flex-1 px-6 py-6 bg-white rounded-tr-2xl rounded-bl-2xl rounded-br-2xl outline outline-1 outline-offset-[-1px] outline-slate-100 flex flex-col gap-4 shadow-sm">
          <p className="text-sm text-gray-800 leading-6">
            연결된 Jira 및 Slack 데이터를 분석한 결과, 현재 가장 우선순위가
            높고 리스크가 감지된 3가지 작업입니다.
          </p>

          <div className="flex flex-col gap-3.5 pb-2">
            <p className="text-sm leading-6 text-gray-800">
              <span className="font-bold">
                1. 결제 모듈 보안 업데이트 (P0):
              </span>{" "}
              마감이 2일 남았으나 코드 리뷰가 지연되고 있습니다.
            </p>
            <p className="text-sm leading-6 text-gray-800">
              <span className="font-normal">2. 사용자 온보딩 플로우 개선:</span>{" "}
              UI 디자인 산출물 제출이 지연되어 프론트엔드 작업에 병목이
              예상됩니다.
            </p>
            <p className="text-sm leading-6 text-gray-800">
              <span className="font-normal">3. 서버 인프라 마이그레이션:</span>{" "}
              초기 설정 중 일부 권한 이슈가 발생하여 해결 중입니다.
            </p>
          </div>

          {/* 하단 안내 */}
          <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2 flex-1">
              <Sparkles className="w-3 h-3 text-blue-600 shrink-0" />
              <p className="text-sm text-blue-600 leading-6 flex-1 pr-2.5">
                상세한 근거와 해결 가이드를 확인하시려면 아래 추천 근거 토글을
                열어주세요.
              </p>
            </div>
            <ChevronDown className="w-3 h-3 text-gray-400 shrink-0" />
          </div>
        </div>
      </div>

      {/* 피드백 액션 */}
      <div className="pl-12 flex items-center gap-3">
        <div className="flex items-center gap-1">
          <button className="p-1.5 rounded hover:bg-slate-100 transition-colors">
            <ThumbsUp className="w-4 h-4 text-gray-400" />
          </button>
          <button className="p-1.5 rounded hover:bg-slate-100 transition-colors">
            <ThumbsDown className="w-4 h-4 text-gray-400" />
          </button>
          <button className="p-1.5 rounded hover:bg-slate-100 transition-colors">
            <RefreshCw className="w-4 h-4 text-gray-400" />
          </button>
        </div>
        <span className="text-[10px] text-gray-400 leading-4">오후 2:31</span>
      </div>
    </div>
  );
}

export default function ChatClient({ userName }: Props) {
  const [inputValue, setInputValue] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 새 메시지 전송 핸들러 (현재는 UI 전용 목업)
  function handleSend() {
    if (!inputValue.trim()) return;
    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: "user",
      content: inputValue.trim(),
      timestamp: new Date().toLocaleTimeString("ko-KR", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }),
    };
    setMessages((prev) => [...prev, newMsg]);
    setInputValue("");
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="relative bg-slate-50 min-h-screen">
      <ChatSidebar />

      <div className="pl-64 flex flex-col min-h-screen">
        <div className="p-8 flex flex-col gap-8 flex-1">
          {/* 헤더 */}
          <div className="w-full flex justify-between items-center">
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
                  <p className="text-[10px] text-slate-400">
                    Product Design Team
                  </p>
                </div>
                <img
                  src="https://placehold.co/40x40"
                  alt="프로필"
                  className="w-10 h-10 rounded-full border-2 border-white shadow-sm"
                />
              </div>
            </div>
          </div>

          {/* 본문 영역 */}
          <div className="flex gap-8 items-start flex-1">
            {/* 채팅 메인 */}
            <div className="flex-1 min-w-0 flex flex-col gap-8">
              {/* 환영 섹션 */}
              <div className="pt-12 flex flex-col items-center gap-1.5">
                <div className="pb-9 flex justify-center">
                  <div className="w-12 h-12 bg-blue-50 rounded-2xl shadow-sm outline outline-1 outline-offset-[-1px] outline-blue-100 flex items-center justify-center">
                    <Sparkles className="w-6 h-6 text-blue-500" />
                  </div>
                </div>
                <h1 className="text-2xl font-bold text-slate-900 leading-8 text-center">
                  무엇을 도와드릴까요?
                </h1>
                <p className="text-base text-slate-500 leading-6 text-center">
                  연결된 워크스페이스의 데이터를 실시간으로 분석하여
                  <br />
                  정확한 답변과 해결 방안을 제안합니다.
                </p>
              </div>

              {/* 메시지 목록 */}
              <div className="flex flex-col gap-8">
                {/* 유저 메시지 */}
                <div className="flex justify-end">
                  <div className="flex items-start gap-3 max-w-[480px]">
                    <div className="flex flex-col items-end gap-3 flex-1">
                      <div className="px-4 py-4 bg-blue-600 rounded-tl-2xl rounded-bl-2xl rounded-br-2xl shadow-sm">
                        <p className="text-sm text-white leading-5 whitespace-pre-line">
                          {INITIAL_MESSAGES[0].content}
                        </p>
                      </div>
                      <span className="text-[10px] text-gray-400 leading-4 pt-1">
                        {INITIAL_MESSAGES[0].timestamp}
                      </span>
                    </div>
                    <img
                      src="https://placehold.co/40x40"
                      alt="유저"
                      className="w-10 h-10 rounded-full border-2 border-white shadow-sm shrink-0"
                    />
                  </div>
                </div>

                {/* AI 응답 */}
                <AssistantRiskResponse />

                {/* 추가로 전송된 메시지들 */}
                {messages.slice(2).map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${
                      msg.role === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    {msg.role === "user" ? (
                      <div className="flex items-start gap-3 max-w-[480px]">
                        <div className="flex flex-col items-end gap-3 flex-1">
                          <div className="px-4 py-4 bg-blue-600 rounded-tl-2xl rounded-bl-2xl rounded-br-2xl shadow-sm">
                            <p className="text-sm text-white leading-5 whitespace-pre-line">
                              {msg.content}
                            </p>
                          </div>
                          <span className="text-[10px] text-gray-400 leading-4 pt-1">
                            {msg.timestamp}
                          </span>
                        </div>
                        <img
                          src="https://placehold.co/40x40"
                          alt="유저"
                          className="w-10 h-10 rounded-full border-2 border-white shadow-sm shrink-0"
                        />
                      </div>
                    ) : (
                      <div className="flex items-start gap-3 flex-1">
                        <img
                          src="https://placehold.co/40x40"
                          alt="AI"
                          className="w-10 h-10 rounded-full border border-gray-100 shrink-0"
                        />
                        <div className="flex-1 px-6 py-6 bg-white rounded-tr-2xl rounded-bl-2xl rounded-br-2xl outline outline-1 outline-offset-[-1px] outline-slate-100 shadow-sm">
                          <p className="text-sm text-gray-800 leading-6">
                            {msg.content}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                ))}

                <div ref={messagesEndRef} />
              </div>

              {/* 추천 프롬프트 + 입력창 */}
              <div className="flex flex-col gap-3.5">
                {/* 추천 프롬프트 */}
                <div className="px-16 flex flex-col items-center gap-2">
                  <div className="flex items-end justify-center gap-2 flex-wrap">
                    {SUGGESTED_PROMPTS.slice(0, 2).map((prompt) => (
                      <button
                        key={prompt}
                        onClick={() => setInputValue(prompt)}
                        className="flex items-center gap-1.5 px-4 py-2 bg-white rounded-full shadow-sm outline outline-1 outline-offset-[-1px] outline-slate-100 text-xs text-gray-700 hover:bg-slate-50 transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                        {prompt}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center justify-center gap-2 flex-wrap">
                    {SUGGESTED_PROMPTS.slice(2).map((prompt) => (
                      <button
                        key={prompt}
                        onClick={() => setInputValue(prompt)}
                        className="flex items-center gap-1.5 px-4 py-2 bg-white rounded-full shadow-sm outline outline-1 outline-offset-[-1px] outline-slate-100 text-xs text-gray-700 hover:bg-slate-50 transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 입력창 */}
                <div className="pt-6 border-t border-slate-100">
                  <div className="flex flex-col gap-2">
                    <div className="pl-4 pr-2 py-2 bg-white rounded-2xl shadow-sm outline outline-1 outline-offset-[-1px] outline-slate-100 flex items-center gap-2">
                      {/* 첨부 버튼 */}
                      <button className="p-2 shrink-0">
                        <Paperclip className="w-5 h-5 text-gray-400" />
                      </button>

                      {/* 텍스트 입력 */}
                      <textarea
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="프로젝트 일정이나 문서에 대해 질문해보세요..."
                        rows={1}
                        className="flex-1 px-2 py-3 text-sm text-slate-700 placeholder:text-gray-500 bg-transparent resize-none focus:outline-none leading-5"
                      />

                      {/* 액션 버튼들 */}
                      <div className="flex items-center gap-2 pr-2 shrink-0">
                        <button className="p-2">
                          <Mic className="w-5 h-5 text-gray-400" />
                        </button>
                        <button
                          onClick={handleSend}
                          className="w-10 h-10 bg-blue-600 rounded-xl shadow-sm flex items-center justify-center hover:bg-blue-700 transition-colors"
                        >
                          <Send className="w-5 h-5 text-white" />
                        </button>
                      </div>
                    </div>

                    {/* 안내 문구 */}
                    <p className="text-center text-[10px] text-gray-400 leading-4">
                      OrbitA는 실제 데이터를 기반으로 답변을 생성하지만, 최종
                      확인은 사용자의 몫입니다.{" "}
                      <span className="underline cursor-pointer">
                        개인정보 보호정책
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* 우측 패널 */}
            <div className="w-72 shrink-0 flex flex-col gap-10">
              {/* 현재 참조 중인 소스 */}
              <div className="flex flex-col gap-4">
                <h3 className="text-lg font-bold text-slate-900 leading-7">
                  현재 참조 중인 소스
                </h3>
                <div className="p-5 bg-white rounded-2xl outline outline-1 outline-offset-[-1px] outline-slate-100 flex flex-col gap-1.5">
                  {DATA_SOURCES.map((source) => (
                    <div key={source.name} className="flex items-center gap-3">
                      <span
                        className={`w-2 h-2 ${source.color} rounded-full shrink-0`}
                      />
                      <span className="text-xs text-gray-500 leading-4">
                        {source.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 다음 추천 단계 */}
              <div className="flex flex-col gap-4">
                <h3 className="text-lg font-bold text-slate-900 leading-7">
                  다음 추천 단계
                </h3>
                <div className="flex flex-col gap-4">
                  {NEXT_ACTIONS.map((action) => (
                    <div
                      key={action.id}
                      className={`p-5 rounded-2xl outline outline-1 outline-offset-[-1px] flex flex-col gap-2 ${
                        action.recommended
                          ? "bg-blue-50 outline-blue-50"
                          : "bg-white outline-slate-100"
                      }`}
                    >
                      {action.recommended && (
                        <div className="px-2 py-1 bg-white rounded-md self-start">
                          <span className="text-[10px] font-bold text-blue-600 leading-4">
                            Recommended
                          </span>
                        </div>
                      )}
                      <div className="flex flex-col gap-1">
                        <p className="text-sm font-bold text-slate-800 leading-5">
                          {action.title}
                        </p>
                        <p className="text-[10px] text-gray-500 leading-4">
                          {action.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Context Health */}
              <div className="p-5 bg-blue-50 rounded-2xl outline outline-1 outline-offset-[-1px] outline-blue-50 flex flex-col gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white rounded-xl shadow-sm flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5 text-blue-600" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <p className="text-sm font-bold text-slate-800 leading-5">
                      Context Health
                    </p>
                    <p className="text-[10px] text-gray-500 leading-4">
                      데이터 분석 신뢰도: 98%
                    </p>
                  </div>
                </div>
                <div className="h-1.5 bg-blue-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full"
                    style={{ width: "98%" }}
                  />
                </div>
              </div>

              {/* 연결된 서비스 관리 */}
              <div className="border-t border-gray-200 flex flex-col gap-3">
                <p className="pr-2 pt-7 text-xs font-normal text-gray-400 uppercase leading-4 tracking-wide">
                  연결된 서비스 관리
                </p>
                <div className="flex flex-wrap gap-2">
                  {CONNECTED_SERVICES.map((service) => (
                    <div
                      key={service}
                      className="px-3 py-1 bg-white rounded-lg outline outline-1 outline-offset-[-1px] outline-slate-100"
                    >
                      <span className="text-xs font-medium text-gray-600 leading-4">
                        {service}
                      </span>
                    </div>
                  ))}
                </div>
                <button className="px-2 pt-1 text-xs text-blue-500 leading-4 text-center hover:text-blue-700 transition-colors self-start">
                  + 추가
                </button>
              </div>
            </div>
          </div>

          {/* 푸터 */}
          <footer className="w-full pt-8 border-t border-slate-100 flex justify-between items-center">
            <p className="text-xs text-slate-400 leading-4">
              © 2026 OrbitA Intelligence Productivity System. All rights
              reserved.
            </p>
            <div className="flex items-center gap-6">
              <button className="text-xs text-slate-400 hover:text-slate-600">
                이용약관
              </button>
              <button className="text-xs text-slate-400 hover:text-slate-600">
                개인정보처리방침
              </button>
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />
                <span className="text-xs text-slate-400">
                  시스템 정상 작동 중
                </span>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
