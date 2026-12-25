import * as React from "react";
import {
  Plasmicカウントダウン,
  DefaultカウントダウンProps
} from "./plasmic/blank_project/Plasmicカウントダウン";
import { HTMLElementRefOf } from "@plasmicapp/react-web";

const API_URL =
  "https://pixel-league-api.punduerelslsa.workers.dev/api/next-event";

type EventData = {
  kind: string;
  target_at: string | null;
  server_now: string;
};

export interface カウントダウンProps
  extends DefaultカウントダウンProps {}

function カウントダウン_(
  props: カウントダウンProps,
  ref: HTMLElementRefOf<"section">
) {
  const [event, setEvent] =
    React.useState<EventData | null>(null);

  const [now, setNow] = React.useState(0);
  const [error, setError] = React.useState(false);
  const offset = React.useRef(0);

  // APIから開催日時を取得
  React.useEffect(() => {
    let active = true;
    let loading = false;
    const controller = new AbortController();

    async function loadEvent() {
      if (loading) return;
      loading = true;

      try {
        const response = await fetch(API_URL, {
          cache: "no-store",
          signal: controller.signal
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error("API error");
        }

        if (!active) return;

        const serverNow = Date.parse(
          result.data.server_now
        );

        offset.current = Number.isFinite(serverNow)
          ? serverNow - Date.now()
          : 0;

        setNow(Date.now() + offset.current);
        setEvent(result.data);
        setError(false);

      } catch {
        if (active) setError(true);
      } finally {
        loading = false;
      }
    }

    loadEvent();

    // 60秒ごとに開催日時を再確認
    const refresh = window.setInterval(
      loadEvent,
      60000
    );

    return () => {
      active = false;
      controller.abort();
      window.clearInterval(refresh);
    };
  }, []);

  // 1秒ごとに表示を更新
  React.useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now() + offset.current);
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  const target = event?.target_at
    ? Date.parse(event.target_at)
    : NaN;

  const hasTarget =
    Number.isFinite(target) && now > 0;

  const remaining = hasTarget
    ? Math.max(0, Math.ceil((target - now) / 1000))
    : 0;

  const days = Math.floor(remaining / 86400);
  const hours = Math.floor(remaining / 3600) % 24;
  const minutes = Math.floor(remaining / 60) % 60;
  const seconds = remaining % 60;

  const pad = (value: number) =>
    hasTarget
      ? String(value).padStart(2, "0")
      : "--";

  let label = "PIXEL LEAGUE";
  let title = "開催日時を確認中";
  let dateText = "—";

  if (event) {
    switch (event.kind) {
      case "opening":
        label = "COUNTDOWN TO OPENING CEREMONY";
        title = "開会式まで、あと";
        break;

      case "match":
        label = "COUNTDOWN TO NEXT MATCH";
        title = "次回試合まで、あと";
        break;

      case "completed":
        label = "SEASON COMPLETED";
        title = "大会終了";
        break;

      default:
        label = "SCHEDULE";
        title = "開催日程は後日発表";
        break;
    }
  }

  if (error && !event) {
    title = "開催日時を取得できません";
  }

  // 開催日時を日本時間で表示
  if (hasTarget) {
    const date = new Date(target);

    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Tokyo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    }).formatToParts(date);

    const get = (type: string) =>
      parts.find(p => p.type === type)?.value || "";

    dateText =
      `${get("year")}.${get("month")}.${get("day")} ` +
      `${get("weekday").toUpperCase()} / ` +
      `${get("hour")}:${get("minute")} JST`;
  }

  return (
    <Plasmicカウントダウン
      root={{ ref }}
      {...props}
      countdownLabel={{ children: label }}
      countdownTitle={{ children: title }}
      countdownDate={{ children: dateText }}
      countdownDays={{ children: pad(days) }}
      countdownHours={{ children: pad(hours) }}
      countdownMinutes={{ children: pad(minutes) }}
      countdownSeconds={{ children: pad(seconds) }}
    />
  );
}

const カウントダウン =
  React.forwardRef(カウントダウン_);

export default カウントダウン;
