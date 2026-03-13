import type { NotionPage, NotionSearchResult } from "@/types/integrations";

const NOTION_API_URL = "https://api.notion.com/v1";
const NOTION_VERSION = "2022-06-28";

/**
 * Notion API 헤더 생성
 */
function notionHeaders(accessToken: string) {
  return {
    Authorization: `Bearer ${accessToken}`,
    "Notion-Version": NOTION_VERSION,
    "Content-Type": "application/json",
  };
}

/**
 * 사용자의 모든 Notion 페이지 수집
 * 최근 30일 이내 수정된 페이지만 수집
 */
export async function collectNotionPages(accessToken: string): Promise<NotionPage[]> {
  const pages: NotionPage[] = [];
  let cursor: string | undefined = undefined;

  // 최근 30일 기준
  const since = new Date();
  since.setDate(since.getDate() - 30);

  try {
    do {
      const body: Record<string, unknown> = {
        filter: {
          property: "object",
          value: "page",
        },
        sort: {
          direction: "descending",
          timestamp: "last_edited_time",
        },
        page_size: 50,
      };

      if (cursor) body.start_cursor = cursor;

      const response = await fetch(`${NOTION_API_URL}/search`, {
        method: "POST",
        headers: notionHeaders(accessToken),
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(`Notion API 오류: ${error.message ?? response.statusText}`);
      }

      const data: NotionSearchResult = await response.json();

      // 30일 이내 수정된 페이지만 필터링
      const recentPages = data.results.filter(
        (page) => new Date(page.last_edited_time) >= since
      );

      pages.push(...recentPages);

      // 최신순 정렬이므로 30일 지난 항목이 나오면 중단
      if (recentPages.length < data.results.length) break;

      cursor = data.next_cursor ?? undefined;
    } while (cursor);

    return pages;
  } catch (error) {
    console.error("[Notion Collector] 수집 실패:", error);
    throw error;
  }
}

/**
 * Notion 페이지 제목 추출
 */
export function extractNotionTitle(page: NotionPage): string {
  // title 타입 프로퍼티에서 제목 추출
  for (const prop of Object.values(page.properties)) {
    if (prop.type === "title" && prop.title && prop.title.length > 0) {
      return prop.title.map((t) => t.plain_text).join("");
    }
  }
  return "제목 없음";
}

/**
 * Notion 페이지 설명 추출 (rich_text 프로퍼티 기반)
 */
export function extractNotionDescription(page: NotionPage): string {
  for (const prop of Object.values(page.properties)) {
    if (prop.type === "rich_text" && prop.rich_text && prop.rich_text.length > 0) {
      return prop.rich_text.map((t) => t.plain_text).join("").slice(0, 300);
    }
  }
  return "";
}

/**
 * Notion 페이지 마감일 추출
 */
export function extractNotionDueDate(page: NotionPage): string | null {
  for (const prop of Object.values(page.properties)) {
    if (prop.type === "date" && prop.date) {
      return prop.date.start;
    }
  }
  return null;
}

/**
 * Notion 페이지 상태 추출
 */
export function extractNotionStatus(page: NotionPage): string | null {
  for (const prop of Object.values(page.properties)) {
    if (prop.type === "status" && prop.status) {
      return prop.status.name;
    }
    if (prop.type === "select" && prop.select) {
      return prop.select.name;
    }
  }
  return null;
}
