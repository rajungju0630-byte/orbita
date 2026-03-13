import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DashboardClient from "./dashboard-client";
import type { RecommendationItem } from "@/types/ai";
import type { CalendarEvent } from "@/types/integrations";
import { getCalendarEventsForWorkspace } from "@/services/integrations/google-calendar-auth";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("full_name")
    .eq("id", user.id)
    .single();

  const displayName = profile?.full_name ?? user.email ?? "사용자";

  const { data: latestRec } = await supabase
    .from("priority_recommendations")
    .select("id, recommendations, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const initialRecommendations = (latestRec?.recommendations ?? []) as RecommendationItem[];
  let initialCalendarEvents: CalendarEvent[] = [];

  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (workspace?.id) {
    try {
      initialCalendarEvents = await getCalendarEventsForWorkspace(supabase, workspace.id);
    } catch (error) {
      console.warn("[Dashboard Page] Google Calendar 일정 조회 실패:", error);
    }
  }

  return (
    <DashboardClient
      userId={user.id}
      userName={displayName}
      initialRecommendations={initialRecommendations}
      initialCalendarEvents={initialCalendarEvents}
    />
  );
}
