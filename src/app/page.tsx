import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">OrbitA</h1>
        <p className="text-lg text-gray-600 mb-8">
          AI 업무 실행 엔진 — 흩어진 맥락을 연결해 오늘 가장 중요한 일을 제안합니다.
        </p>
        <Link
          href="/onboarding"
          className="bg-black text-white px-6 py-3 rounded-lg hover:bg-gray-800 transition-colors"
        >
          시작하기
        </Link>
      </div>
    </main>
  );
}
