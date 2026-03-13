import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Bell, BarChart2, FolderOpen, Users } from "lucide-react";

type FeatureCard = {
  icon: "chart" | "team" | "project";
  title: string;
  description: string;
};

type ComingSoonProps = {
  badge?: string;
  title: string;
  description: string;
  highlightTitle: string;
  highlightDescription: string;
  featureCards: FeatureCard[];
  inputPlaceholder?: string;
  ctaLabel?: string;
  backHref?: string;
  backLabel?: string;
};

function FeatureIcon({ icon }: { icon: FeatureCard["icon"] }) {
  if (icon === "team") {
    return <Users className="w-5 h-5 text-blue-600" />;
  }

  if (icon === "project") {
    return <FolderOpen className="w-5 h-5 text-blue-600" />;
  }

  return <BarChart2 className="w-5 h-5 text-blue-600" />;
}

export default function ComingSoon({
  badge = "Upcoming Feature",
  title,
  description,
  highlightTitle,
  highlightDescription,
  featureCards,
  inputPlaceholder = "이메일 주소를 입력하세요",
  ctaLabel = "업데이트 알림 받기",
  backHref = "/dashboard",
  backLabel = "대시보드로 돌아가기",
}: ComingSoonProps) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 h-20 flex items-center">
        <div className="w-full max-w-[1440px] mx-auto px-6 flex items-center">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <div className="w-5 h-5 bg-white [clip-path:polygon(35%_8%,65%_8%,58%_52%,78%_52%,30%_92%,42%_58%,22%_58%)]" />
          </div>
          <span className="pl-2 text-xl font-bold text-blue-600">OrbitA</span>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-6 md:px-12 xl:px-40 py-12">
        <div className="flex flex-col gap-8 items-center">
          <div className="flex flex-col items-center gap-4">
            <div className="px-3 py-1 bg-blue-50 rounded-full outline outline-[0.5px] outline-offset-[-0.5px] outline-blue-600">
              <span className="text-blue-600 text-lg font-semibold">{badge}</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-slate-800 text-center">
              {title}
            </h1>
            <p className="text-base md:text-lg text-gray-500 text-center leading-6">
              {description}
            </p>
          </div>

          <div className="w-full max-w-[1120px] grid gap-8 lg:grid-cols-2 items-start">
            <div className="flex flex-col items-center gap-8 pb-4">
              <div className="flex flex-col items-center">
                <div className="w-full max-w-[360px] rounded-[32px] bg-white p-6 shadow-sm outline outline-1 outline-slate-100">
                  <div className="aspect-[1/1] relative">
                    <Image
                      src="/images/notfound.png"
                      alt={`${title} 준비중 이미지`}
                      fill
                      className="object-contain"
                      priority
                    />
                  </div>
                </div>

                <div className="pt-6 flex flex-col items-center gap-2">
                  <h2 className="text-xl font-medium text-gray-800 text-center">
                    {highlightTitle}
                  </h2>
                  <p className="w-full max-w-80 text-xs text-gray-400 text-center leading-4">
                    {highlightDescription}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-8 pb-4">
              <div className="flex flex-col gap-3">
                {featureCards.map((card) => (
                  <div
                    key={card.title}
                    className="p-6 bg-white rounded-2xl shadow-sm outline outline-1 outline-offset-[-1px] outline-gray-100 flex flex-col gap-4"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center shrink-0">
                        <FeatureIcon icon={card.icon} />
                      </div>
                      <span className="text-base font-medium text-slate-800 leading-6">
                        {card.title}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500 leading-5">
                      {card.description}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-3">
                <div className="px-6 py-4 bg-white rounded-2xl shadow-sm outline outline-1 outline-offset-[-1px] outline-gray-100 flex items-center gap-2">
                  <Bell className="w-5 h-5 text-gray-400 shrink-0" />
                  <input
                    type="email"
                    placeholder={inputPlaceholder}
                    className="flex-1 text-base text-gray-400 bg-transparent focus:outline-none placeholder:text-gray-400"
                  />
                </div>
                <button
                  type="button"
                  className="px-6 py-4 bg-blue-600 rounded-2xl shadow-sm flex items-center justify-center gap-2 hover:bg-blue-700 transition-colors"
                >
                  <Bell className="w-5 h-5 text-white" />
                  <span className="text-base font-bold text-sky-50">{ctaLabel}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      <div className="pt-8 pb-16 flex flex-col items-center gap-6">
        <p className="text-base text-gray-500 leading-5 text-center px-6">
          출시 예정일: 2026년 상반기 | 현재 베타 테스트 진행 중
        </p>
        <Link
          href={backHref}
          className="px-7 py-4 bg-white rounded-xl shadow-[0px_20px_25px_0px_rgba(0,0,0,0.10)] outline outline-1 outline-offset-[-1px] outline-gray-100 flex items-center gap-2 hover:bg-slate-50 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-blue-600" />
          <span className="text-lg md:text-xl font-bold text-blue-600">
            {backLabel}
          </span>
        </Link>
      </div>

      <footer className="p-8 border-t border-slate-100 flex flex-col gap-4 md:flex-row md:justify-between md:items-center">
        <p className="text-xs text-slate-400 leading-4 text-center md:text-left">
          © 2026 OrbitA Intelligence Productivity System. All rights reserved.
        </p>
        <div className="flex items-center justify-center gap-6 flex-wrap">
          <button className="text-xs text-slate-400 hover:text-slate-600">
            이용약관
          </button>
          <button className="text-xs text-slate-400 hover:text-slate-600">
            개인정보처리방침
          </button>
          <button className="text-xs text-slate-400 hover:text-slate-600">
            도움말
          </button>
          <button className="text-xs text-slate-400 hover:text-slate-600">
            문의하기
          </button>
        </div>
      </footer>
    </div>
  );
}
