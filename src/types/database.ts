/**
 * Supabase DB 핵심 타입 정의
 * (Supabase CLI로 자동 생성 전 임시 수동 정의)
 */

import type { RecommendationItem } from "@/types/ai";

export type UserProfile = {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
};

export type Workspace = {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
};

export type Integration = {
  id: string;
  workspace_id: string;
  provider: "notion" | "google_calendar" | "jira" | "slack";
  access_token: string; // 암호화 저장
  refresh_token: string | null;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type Project = {
  id: string;
  workspace_id: string;
  name: string;
  description: string | null;
  status: "active" | "completed" | "archived";
  created_at: string;
  updated_at: string;
};

export type ContextBundle = {
  id: string;
  project_id: string;
  workspace_id: string;
  summary: string;
  raw_data: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type PriorityRecommendation = {
  id: string;
  workspace_id: string;
  user_id: string;
  context_bundle_id: string;
  recommendations: RecommendationItem[];
  context_summary?: string | null;
  created_at: string;
};

export type FeedbackType = "accepted" | "modified" | "rejected";

export type Feedback = {
  id: string;
  recommendation_id: string;
  user_id: string;
  feedback_type: FeedbackType;
  reason: string | null;
  modified_content: string | null;
  created_at: string;
};
