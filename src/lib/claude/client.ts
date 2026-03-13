import Anthropic from "@anthropic-ai/sdk";

/**
 * Claude API 클라이언트 싱글톤
 * 서버사이드에서만 사용 (API Key 노출 방지)
 */
export const claude = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
});

/**
 * Claude API 기본 모델
 */
export const CLAUDE_MODEL = "claude-sonnet-4-6";

/**
 * Claude API 호출 토큰 로깅
 */
export function logTokenUsage(
  usage: { input_tokens: number; output_tokens: number },
  context: string
) {
  console.log(
    `[Claude Token Usage] ${context} — input: ${usage.input_tokens}, output: ${usage.output_tokens}`
  );
}
