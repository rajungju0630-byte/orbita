import { collectCalendarEvents } from "@/services/data-collector/google-calendar";

const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";

type IntegrationRow = {
  id: string;
  access_token: string;
  refresh_token: string | null;
  expires_at: string | null;
};

function isExpiringSoon(expiresAt: string | null) {
  if (!expiresAt) return true;
  return new Date(expiresAt).getTime() <= Date.now() + 60_000;
}

async function refreshGoogleAccessToken(refreshToken: string) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error("Google OAuth client 설정이 없습니다.");
  }

  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    access_token?: string;
    expires_in?: number;
    refresh_token?: string;
    error?: string;
    error_description?: string;
  };

  if (!response.ok || !payload.access_token) {
    throw new Error(payload.error_description ?? payload.error ?? "Google 토큰 갱신에 실패했습니다.");
  }

  return {
    accessToken: payload.access_token,
    refreshToken: payload.refresh_token ?? refreshToken,
    expiresAt: new Date(Date.now() + (payload.expires_in ?? 3600) * 1000).toISOString(),
  };
}

export async function getCalendarEventsForWorkspace(
  supabase: any,
  workspaceId: string
) {
  const { data: integration } = await supabase
    .from("integrations")
    .select("id, access_token, refresh_token, expires_at")
    .eq("workspace_id", workspaceId)
    .eq("provider", "google_calendar")
    .eq("is_active", true)
    .maybeSingle();

  if (!integration?.access_token) {
    return [];
  }

  let accessToken = integration.access_token;

  try {
    if (isExpiringSoon(integration.expires_at) && integration.refresh_token) {
      const refreshed = await refreshGoogleAccessToken(integration.refresh_token);
      accessToken = refreshed.accessToken;

      await supabase
        .from("integrations")
        .update({
          access_token: refreshed.accessToken,
          refresh_token: refreshed.refreshToken,
          expires_at: refreshed.expiresAt,
          is_active: true,
        })
        .eq("id", integration.id);
    }

    return await collectCalendarEvents(accessToken);
  } catch (error) {
    if (integration.refresh_token) {
      try {
        const refreshed = await refreshGoogleAccessToken(integration.refresh_token);
        accessToken = refreshed.accessToken;

        await supabase
          .from("integrations")
          .update({
            access_token: refreshed.accessToken,
            refresh_token: refreshed.refreshToken,
            expires_at: refreshed.expiresAt,
            is_active: true,
          })
          .eq("id", integration.id);

        return await collectCalendarEvents(accessToken);
      } catch (refreshError) {
        console.warn("[Google Calendar] 토큰 갱신 실패:", refreshError);
      }
    } else {
      console.warn("[Google Calendar] refresh_token이 없어 토큰을 갱신할 수 없습니다.");
    }

    console.warn("[Google Calendar] 일정 조회 실패, 빈 결과로 대체:", error);
    return [];
  }
}
