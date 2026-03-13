import ComingSoon from "@/components/ui/coming-soon";

export default function ProjectPage() {
  return (
    <ComingSoon
      title="프로젝트 조회 준비중"
      description="프로젝트별 맥락과 연결된 문서, 일정, 태스크를 곧 한 화면에서 볼 수 있어요."
      highlightTitle="프로젝트 맥락 허브"
      highlightDescription="흩어진 문서와 일정, 태스크를 프로젝트 단위로 묶어 현재 상태와 다음 액션을 더 빠르게 파악할 수 있도록 준비 중입니다."
      inputPlaceholder="프로젝트 조회 오픈 소식을 받을 이메일"
      ctaLabel="프로젝트 조회 알림 받기"
      featureCards={[
        {
          icon: "project",
          title: "프로젝트별 Context Bundle",
          description: "문서, 일정, 태스크를 프로젝트 단위로 묶어 연결 상태를 한눈에 보여줍니다.",
        },
        {
          icon: "chart",
          title: "진행률과 리스크 가시화",
          description: "주요 마일스톤, 지연 위험, 우선순위 변화를 시각적으로 확인할 수 있게 됩니다.",
        },
      ]}
    />
  );
}
