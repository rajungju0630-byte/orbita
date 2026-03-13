import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { FeedbackType } from "@/types/database";

type FeedbackPayload = {
  recommendation_id?: string;
  feedback_type?: FeedbackType;
  item_key?: string;
  item_rank?: number;
  item_title?: string;
};

const ALLOWED_TYPES: FeedbackType[] = ["accepted", "modified", "rejected"];

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
    }

    const body = (await request.json().catch(() => ({}))) as FeedbackPayload;
    const recommendationId = body.recommendation_id?.trim();
    const feedbackType = body.feedback_type;
    const itemKey = body.item_key?.trim();

    if (!recommendationId || !feedbackType || !itemKey || !ALLOWED_TYPES.includes(feedbackType)) {
      return NextResponse.json({ error: "피드백 요청 형식이 올바르지 않습니다." }, { status: 400 });
    }

    const metadata = JSON.stringify({
      item_key: itemKey,
      item_rank: body.item_rank ?? null,
      item_title: body.item_title ?? null,
    });

    const { error } = await supabase.from("feedbacks").insert({
      recommendation_id: recommendationId,
      user_id: user.id,
      feedback_type: feedbackType,
      reason: "recommendation_item_feedback",
      modified_content: metadata,
    });

    if (error) {
      return NextResponse.json({ error: "피드백 저장에 실패했습니다." }, { status: 500 });
    }

    const messageByType: Record<FeedbackType, string> = {
      accepted: "추천을 수용으로 저장했습니다.",
      modified: "추천을 수정 검토 대상으로 저장했습니다.",
      rejected: "추천을 거절로 저장했습니다.",
    };

    return NextResponse.json({
      ok: true,
      message: messageByType[feedbackType],
    });
  } catch {
    return NextResponse.json({ error: "피드백 저장 중 오류가 발생했습니다." }, { status: 500 });
  }
}
