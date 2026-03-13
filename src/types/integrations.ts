/**
 * 외부 API 수집 데이터 공통 타입
 */

// 모든 소스의 데이터를 정규화한 공통 포맷
export type WorkItem = {
  id: string;
  source: "notion" | "google_calendar" | "jira";
  type: "document" | "event" | "task";
  title: string;
  description: string;
  url: string | null;
  due_date: string | null; // ISO 8601
  status: string | null;
  last_updated: string; // ISO 8601
  metadata: Record<string, unknown>;
};

// Notion API 원시 데이터
export type NotionPage = {
  id: string;
  url: string;
  last_edited_time: string;
  created_time: string;
  properties: Record<string, NotionProperty>;
  parent: { type: string; page_id?: string; database_id?: string };
};

export type NotionProperty = {
  type: string;
  title?: { plain_text: string }[];
  rich_text?: { plain_text: string }[];
  date?: { start: string; end: string | null } | null;
  status?: { name: string } | null;
  select?: { name: string } | null;
  checkbox?: boolean;
  number?: number | null;
  url?: string | null;
};

export type NotionSearchResult = {
  results: NotionPage[];
  next_cursor: string | null;
  has_more: boolean;
};

// Google Calendar API 원시 데이터
export type CalendarEvent = {
  id: string;
  calendarId?: string;
  calendarSummary?: string;
  summary: string;
  description?: string;
  htmlLink: string;
  start: { dateTime?: string; date?: string };
  end: { dateTime?: string; date?: string };
  status: string;
  attendees?: { email: string; displayName?: string; responseStatus: string }[];
  updated: string;
};

export type CalendarEventsResult = {
  items: CalendarEvent[];
  nextPageToken?: string;
};

export type CalendarListEntry = {
  id: string;
  summary: string;
  primary?: boolean;
  accessRole?: string;
  selected?: boolean;
};

export type CalendarListResult = {
  items: CalendarListEntry[];
};
