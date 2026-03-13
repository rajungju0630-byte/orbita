import type {
  CalendarEvent,
  CalendarEventsResult,
  CalendarListEntry,
  CalendarListResult,
} from "@/types/integrations";

const CALENDAR_API_URL = "https://www.googleapis.com/calendar/v3";

/**
 * Google Calendar API 헤더 생성
 */
function calendarHeaders(accessToken: string) {
  return {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
  };
}

/**
 * 접근 가능한 Google Calendar 목록 수집
 */
async function listCalendars(accessToken: string): Promise<CalendarListEntry[]> {
  const response = await fetch(`${CALENDAR_API_URL}/users/me/calendarList`, {
    headers: calendarHeaders(accessToken),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(`Google Calendar API 오류: ${error.error?.message ?? response.statusText}`);
  }

  const data: CalendarListResult = await response.json();
  return (data.items ?? []).filter(
    (calendar) => calendar.accessRole !== "freeBusyReader"
  );
}

/**
 * 특정 캘린더 이벤트 수집
 * 오늘부터 2주 이내 이벤트 수집
 */
async function collectEventsForCalendar(
  accessToken: string,
  calendar: CalendarListEntry
): Promise<CalendarEvent[]> {
  const events: CalendarEvent[] = [];

  const now = new Date();
  const twoWeeksLater = new Date();
  twoWeeksLater.setDate(twoWeeksLater.getDate() + 14);

  const params = new URLSearchParams({
    timeMin: now.toISOString(),
    timeMax: twoWeeksLater.toISOString(),
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: "50",
  });

  try {
    let pageToken: string | undefined = undefined;

    do {
      if (pageToken) params.set("pageToken", pageToken);

      const response = await fetch(
        `${CALENDAR_API_URL}/calendars/${encodeURIComponent(calendar.id)}/events?${params.toString()}`,
        { headers: calendarHeaders(accessToken) }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(`Google Calendar API 오류: ${error.error?.message ?? response.statusText}`);
      }

      const data: CalendarEventsResult = await response.json();
      events.push(
        ...(data.items ?? []).map((item) => ({
          ...item,
          calendarId: calendar.id,
          calendarSummary: calendar.summary,
        }))
      );
      pageToken = data.nextPageToken;
    } while (pageToken);

    return events;
  } catch (error) {
    console.error(`[Calendar Collector] ${calendar.summary} 수집 실패:`, error);
    return [];
  }
}

/**
 * Google Calendar 이벤트 수집
 * 접근 가능한 모든 캘린더에서 오늘부터 2주 이내 이벤트 수집
 */
export async function collectCalendarEvents(accessToken: string): Promise<CalendarEvent[]> {
  try {
    const calendars = await listCalendars(accessToken);

    const eventGroups = await Promise.all(
      calendars.map((calendar) => collectEventsForCalendar(accessToken, calendar))
    );

    const deduped = new Map<string, CalendarEvent>();
    for (const event of eventGroups.flat()) {
      const key = `${event.calendarId ?? "primary"}:${event.id}`;
      if (!deduped.has(key)) {
        deduped.set(key, event);
      }
    }

    return Array.from(deduped.values()).sort(
      (a, b) => new Date(extractEventStart(a)).getTime() - new Date(extractEventStart(b)).getTime()
    );
  } catch (error) {
    console.error("[Calendar Collector] 수집 실패:", error);
    throw error;
  }
}

/**
 * 이벤트 시작 시간 추출 (날짜 또는 날짜+시간)
 */
export function extractEventStart(event: CalendarEvent): string {
  return event.start.dateTime ?? event.start.date ?? "";
}

/**
 * 이벤트가 회의인지 판단 (참석자 2명 이상)
 */
export function isMeeting(event: CalendarEvent): boolean {
  return (event.attendees?.length ?? 0) >= 2;
}
