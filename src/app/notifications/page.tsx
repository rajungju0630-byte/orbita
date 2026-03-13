import ComingSoon from "@/components/ui/coming-soon";

export default function NotificationsPage() {
  return (
    <ComingSoon
      title="알림 센터 준비중"
      description="중요한 리스크와 새 추천, 피드백 히스토리를 곧 OrbitA 안에서 바로 확인할 수 있어요."
      highlightTitle="AI 알림 허브"
      highlightDescription="지연 위험, 새로운 추천, 피드백 루프 변화를 모아 실시간으로 확인할 수 있는 알림 경험을 준비 중입니다."
      inputPlaceholder="알림 센터 오픈 소식을 받을 이메일"
      ctaLabel="알림 센터 업데이트 받기"
      featureCards={[
        {
          icon: "chart",
          title: "실시간 리스크 감지",
          description: "마감 임박, 정체 업무, 의존성 충돌을 빠르게 감지해 중요한 변화만 알려줍니다.",
        },
        {
          icon: "team",
          title: "피드백 루프 기록",
          description: "추천 수용, 수정, 거절 이력을 모아 AI가 어떻게 학습 중인지 추적할 수 있게 됩니다.",
        },
      ]}
    />
  );
}
