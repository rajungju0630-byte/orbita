import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import OnboardingClient from "./onboarding-client";

export default async function OnboardingPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // 워크스페이스 조회
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id, name")
    .eq("user_id", user.id)
    .single();

  // 기존 연동 현황 조회
  const { data: integrations } = await supabase
    .from("integrations")
    .select("provider, is_active")
    .eq("workspace_id", workspace?.id ?? "");

  const connectedProviders = integrations?.map((i) => i.provider) ?? [];

  return (
    <OnboardingClient
      workspaceName={workspace?.name ?? "내 워크스페이스"}
      connectedProviders={connectedProviders}
    />
  );
}
