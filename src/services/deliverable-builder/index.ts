import { claude, CLAUDE_MODEL, logTokenUsage } from "@/lib/claude/client";
import { buildDeliverablePrompt } from "@/lib/claude/prompts/deliverable-builder";
import type { ProjectCluster } from "@/services/data-pipeline/context-bundle-generator";
import type { DeliverableResult, DeliverableType, DELIVERABLE_LABELS } from "@/types/ai";
import { DELIVERABLE_LABELS as LABELS } from "@/types/ai";

/**
 * Context Bundle 기반 산출물 초안 생성
 */
export async function buildDeliverable(
  type: DeliverableType,
  bundle: ProjectCluster,
  additionalContext?: string
): Promise<DeliverableResult> {
  const prompt = buildDeliverablePrompt(type, bundle, additionalContext);

  try {
    const response = await claude.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: 3000,
      messages: [{ role: "user", content: prompt }],
    });

    logTokenUsage(response.usage, `deliverable-${type}`);

    const content = response.content[0];
    if (content.type !== "text") throw new Error("예상치 못한 응답 타입");

    return {
      type,
      title: `${LABELS[type]} — ${bundle.project_name}`,
      content: content.text,
      generated_at: new Date().toISOString(),
      project_name: bundle.project_name,
    };
  } catch (error) {
    console.error(`[Deliverable Builder] ${type} 생성 실패:`, error);
    throw error;
  }
}
