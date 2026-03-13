import type { WorkItem, NotionPage, CalendarEvent } from "@/types/integrations";
import {
  extractNotionTitle,
  extractNotionDescription,
  extractNotionDueDate,
  extractNotionStatus,
} from "@/services/data-collector/notion";
import { extractEventStart, isMeeting } from "@/services/data-collector/google-calendar";

/**
 * Notion 페이지 → WorkItem 정규화
 */
export function normalizeNotionPage(page: NotionPage): WorkItem {
  return {
    id: `notion_${page.id}`,
    source: "notion",
    type: "document",
    title: extractNotionTitle(page),
    description: extractNotionDescription(page),
    url: page.url,
    due_date: extractNotionDueDate(page),
    status: extractNotionStatus(page),
    last_updated: page.last_edited_time,
    metadata: {
      notion_id: page.id,
      created_time: page.created_time,
      parent_type: page.parent.type,
    },
  };
}

/**
 * Google Calendar 이벤트 → WorkItem 정규화
 */
export function normalizeCalendarEvent(event: CalendarEvent): WorkItem {
  const start = extractEventStart(event);
  return {
    id: `calendar_${event.calendarId ?? "primary"}_${event.id}`,
    source: "google_calendar",
    type: "event",
    title: event.summary ?? "제목 없음",
    description: event.description ?? "",
    url: event.htmlLink,
    due_date: start,
    status: event.status,
    last_updated: event.updated,
    metadata: {
      calendar_id: event.calendarId ?? "primary",
      calendar_summary: event.calendarSummary ?? "Primary Calendar",
      event_id: event.id,
      end: event.end.dateTime ?? event.end.date,
      is_meeting: isMeeting(event),
      attendees_count: event.attendees?.length ?? 0,
    },
  };
}

/**
 * 전체 소스 데이터 정규화 — 통합 WorkItem 배열 반환
 */
export function normalizeAll({
  notionPages,
  calendarEvents,
}: {
  notionPages: NotionPage[];
  calendarEvents: CalendarEvent[];
}): WorkItem[] {
  const items: WorkItem[] = [
    ...notionPages.map(normalizeNotionPage),
    ...calendarEvents.map(normalizeCalendarEvent),
  ];

  // 최신 수정일 기준 정렬
  return items.sort(
    (a, b) => new Date(b.last_updated).getTime() - new Date(a.last_updated).getTime()
  );
}
