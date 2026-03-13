import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OrbitA — AI 업무 실행 엔진",
  description: "흩어진 업무 맥락을 AI가 연결해 오늘 가장 중요한 일을 제안합니다.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="antialiased">{children}</body>
    </html>
  );
}
