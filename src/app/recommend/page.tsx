import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import RecommendClient from "./recommend-client";
import type { RecommendationItem } from "@/types/ai";
import type { WorkItem } from "@/types/integrations";

type PriorityRecommendationRow = {
  id: string;
  recommendations: RecommendationItem[] | null;
  context_bundle_id: string | null;
  created_at: string;
};

export default async function RecommendPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("full_name")
    .eq("id", user.id)
    .single();

  const displayName = profile?.full_name ?? user.email ?? "사용자";

  // 최신 추천 1건 조회
  const { data: latestRec } = await supabase
    .from("priority_recommendations")
    .select("id, recommendations, context_bundle_id, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const recommendation = (latestRec ?? null) as PriorityRecommendationRow | null;

  // 추천이 참조하는 Context Bundle의 raw items 일부를 화면에 노출(연결된 소스 데이터)
  let bundleItems: WorkItem[] = [];
  if (recommendation?.context_bundle_id) {
    const { data: bundle } = await supabase
      .from("context_bundles")
      .select("raw_data")
      .eq("id", recommendation.context_bundle_id)
      .maybeSingle();

    bundleItems = ((bundle?.raw_data as { items?: WorkItem[] } | null)?.items ?? []);
  }

  return (
    <RecommendClient
      userId={user.id}
      userName={displayName}
      initialRecommendation={recommendation}
      initialBundleItems={bundleItems}
    />
  );
}
