// This file is owned by you. Plasmic manages the generated UI;
// this page connects the UI to the authenticated admin API.
import * as React from "react";
import { PageParamsProvider as PageParamsProvider__ } from "@plasmicapp/react-web/lib/host";
import { Plasmicエントリー管理 } from "../../components/plasmic/blank_project/Plasmic\u30A8\u30F3\u30C8\u30EA\u30FC\u7BA1\u7406";
import { PlasmicEntryRow } from "../../components/plasmic/blank_project/PlasmicEntryRow";
import type 運営管理項目 from "../../components/\u904B\u55B6\u7BA1\u7406\u9805\u76EE";
import { useRouter } from "next/router";
import { PlasmicQueryDataProvider } from "@plasmicapp/react-web/lib/query";

const API = "/admin/api/entries";

// 現在の画面の Season 01 表示と対象を一致させる。
// シーズン選択 UI の実装時に、この固定IDを選択値へ変更する。
const SEASON_ID = 1;

type EntryState = "pending" | "approved" | "rejected" | "withdrawn";
type EntryFilter = "all" | "pending" | "approved" | "rejected";
type ReviewState = "approved" | "rejected";

type Entry = {
  id: number;
  season_id: number;
  discord_username: string;
  riot_game_name: string | null;
  riot_tag_line: string | null;
  experience: string;
  status: EntryState;
  created_at: string;
  reviewed_at: string | null;
  review_note: string | null;
  reviewed_by_name: string | null;
};

type EntryData = {
  season: { id: number; name: string; status: string } | null;
  counts: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
    withdrawn: number;
  };
  entries: Entry[];
  can_review: boolean;
};

type CardValue = React.ComponentProps<typeof 運営管理項目>["value"];

const statusLabels: Record<EntryState, string> = {
  pending: "承認待ち",
  approved: "承認済み",
  rejected: "却下済み",
  withdrawn: "辞退済み"
};

const statusColors: Record<EntryState, string> = {
  pending: "#f0c878",
  approved: "#a5e6bd",
  rejected: "#efa3af",
  withdrawn: "#aab7c9"
};

function formatEntryDate(value: string) {
  if (!value) return "—";
  // D1 の CURRENT_TIMESTAMP は UTC。日本時間で画面に表示する。
  const iso = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value)
    ? value.replace(" ", "T") + "Z"
    : value;
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return "—";
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).format(date);
}

// 運営管理項目の value は表示用の値。
function cardValue(value: number | undefined): CardValue {
  return String(value ?? 0) as unknown as CardValue;
}

function エントリー管理() {
  const router = useRouter();
  const [data, setData] = React.useState<EntryData | null>(null);
  const [filter, setFilter] = React.useState<EntryFilter>("all");
  const [loading, setLoading] = React.useState(true);
  const [message, setMessage] = React.useState("読み込み中…");
  const [busyId, setBusyId] = React.useState<number | null>(null);
  const mounted = React.useRef(false);
  const requestVersion = React.useRef(0);
  const reviewLock = React.useRef(false);

  const fetchEntries = React.useCallback(async (signal?: AbortSignal) => {
    const version = ++requestVersion.current;
    try {
      const res = await fetch(API + "?season_id=" + SEASON_ID, {
        credentials: "same-origin",
        cache: "no-store",
        signal
      });
      if (!res.ok) throw new Error("List error");
      const result = await res.json();
      if (
        result.success !== true ||
        !result.data?.counts ||
        !Array.isArray(result.data.entries) ||
        result.data.season?.id !== SEASON_ID
      ) {
        throw new Error("Invalid season or data");
      }
      if (mounted.current && version === requestVersion.current && !signal?.aborted) {
        setData(result.data);
        return true;
      }
    } catch {
      // 初期読込時・再読込時でエラーメッセージは呼び出し側が決める。
    }
    return false;
  }, []);

  React.useEffect(() => {
    mounted.current = true;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 10000);

    async function init() {
      const ok = await fetchEntries(controller.signal);
      if (mounted.current && !disposed) {
        setLoading(false);
        setMessage(ok ? "" : "取得できませんでした。管理者認証と対象シーズンを確認して、ページを再読み込みしてください。");
      }
      window.clearTimeout(timer);
    }
    let disposed = false;
    void init();

    return () => {
      disposed = true;
      mounted.current = false;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [fetchEntries]);

  async function reviewEntry(entry: Entry, nextStatus: ReviewState) {
    if (reviewLock.current || !data?.can_review ||
        entry.status !== "pending" || entry.season_id !== SEASON_ID) return;

    const action = nextStatus === "approved" ? "承認" : "却下";
    if (!window.confirm(
      entry.discord_username + " さんのエントリーを" + action +
      "しますか？\n処理後はこの画面から取り消せません。"
    )) return;

    reviewLock.current = true;
    setBusyId(entry.id);
    setMessage(action + "しています…");
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 15000);

    try {
      const response = await fetch(API + "/" + entry.id, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
        signal: controller.signal
      });
      const result = await response.json();

      if (!mounted.current) return;

      if (!response.ok || result.success !== true ||
          result.data?.id !== entry.id || result.data?.status !== nextStatus) {
        if (response.status === 409) {
          await fetchEntries(controller.signal);
        }
        if (mounted.current) {
          setMessage(typeof result.error === "string"
            ? result.error
            : action + "に失敗しました。ページを更新して確認してください。");
        }
        return;
      }

      // 成功が確認できた場合だけ行の状態と件数を更新する。
      setData(previous => {
        if (!previous) return previous;
        const old = previous.entries.find(item => item.id === entry.id);
        if (!old || old.status !== "pending") return previous;
        return {
          ...previous,
          entries: previous.entries.map(item => item.id === entry.id ? {
            ...item,
            status: nextStatus,
            reviewed_at: result.data.reviewed_at ?? null,
            reviewed_by_name: result.data.reviewed_by_name ?? null,
            review_note: result.data.review_note ?? null
          } : item),
          counts: {
            ...previous.counts,
            pending: Math.max(0, previous.counts.pending - 1),
            [nextStatus]: previous.counts[nextStatus] + 1
          }
        };
      });
      setMessage(entry.discord_username + " さんを" + action + "しました。");

      const synced = await fetchEntries(controller.signal);
      if (!synced && mounted.current) {
        setMessage(action + "は完了しました。最新の一覧を取得できなかったので、必要に応じてページを再読み込みしてください。");
      }
    } catch {
      if (mounted.current) {
        // 通信切断時は処理済みの可能性があるため、再取得してから判断する。
        const refreshController = new AbortController();
        const refreshTimer = window.setTimeout(() => refreshController.abort(), 10000);
        const synced = await fetchEntries(refreshController.signal);
        window.clearTimeout(refreshTimer);
        if (mounted.current) {
          setMessage(synced
            ? "通信中にエラーが発生しました。最新の一覧で処理結果を確認してください。"
            : "処理結果を確認できませんでした。再操作せず、ページを再読み込みしてください。");
          if (!synced) setData(null);
        }
      }
    } finally {
      window.clearTimeout(timer);
      reviewLock.current = false;
      if (mounted.current) setBusyId(null);
    }
  }

  const filteredEntries = (data?.entries || []).filter(
    entry => filter === "all" || entry.status === filter
  );

  function filterButton(target: EntryFilter, title: string) {
    const active = filter === target;
    return {
      props: {
        type: "button" as const,
        onClick: () => { setFilter(target); },
        "aria-pressed": active,
        children: title,
        style: {
          backgroundColor: active ? "#d9b773" : "#152131",
          color: active ? "#111a28" : "#cfdae8",
          borderColor: active ? "#d9b773" : "#344257",
          cursor: "pointer"
        }
      }
    };
  }

  function renderEntries() {
    if (loading) {
      return <div style={{ padding: 16, color: "#aab7c9" }}>読み込み中…</div>;
    }
    if (!data) {
      return <div style={{ padding: 16, color: "#aab7c9" }}>一覧を取得できませんでした。</div>;
    }
    if (filteredEntries.length === 0) {
      return <div style={{ padding: 16, color: "#aab7c9" }}>対象のエントリーはありません。</div>;
    }

    return (
      <div style={{ display: "flex", flexDirection: "column", width: "100%", minWidth: 0, gap: 0 }}>
        {filteredEntries.map(entry => {
          const canReview = data.can_review && entry.status === "pending";
          const disabled = busyId !== null || !canReview;
          const buttonStyle: React.CSSProperties = {
            visibility: canReview ? "visible" : "hidden",
            opacity: disabled ? 0.5 : 1,
            cursor: disabled ? "default" : "pointer"
          };
          const displayedRiotId = entry.riot_game_name
            ? entry.riot_game_name + (entry.riot_tag_line ? "#" + entry.riot_tag_line : "")
            : "—";

          return (
            <PlasmicEntryRow
              key={entry.id}
              overrides={{
                root: { props: { style: { width: "100%", boxSizing: "border-box" } } },
discordName: {
  props: {
    children: entry.discord_username,
    style: { color: "var(--token-LVfqLCeEIvX6, #f1eee6)" }
  }
},
riotId: {
  props: { children: displayedRiotId }
},
experienceText: {
  props: {
    children: entry.experience === "beginner" ? "初心者"
      : entry.experience === "experienced" ? "経験者" : "—",
    style: { color: "var(--token-LVfqLCeEIvX6, #f1eee6)" }
  }
},
                entryDate: { props: { children: formatEntryDate(entry.created_at) } },
                statusText: {
                  props: {
                    children: statusLabels[entry.status] || entry.status,
                    style: { color: statusColors[entry.status] || "#cfdae8" }
                  }
                },
                approveButton: {
                  props: {
                    type: "button",
                    disabled,
                    onClick: () => void reviewEntry(entry, "approved"),
                    style: buttonStyle
                  }
                },
                rejectButton: {
                  props: {
                    type: "button",
                    disabled,
                    onClick: () => void reviewEntry(entry, "rejected"),
                    style: buttonStyle
                  }
                }
              }}
            />
          );
        })}
      </div>
    );
  }

  return (
    <PlasmicQueryDataProvider>
      <PageParamsProvider__
        route={router.pathname}
        params={router.query}
        query={router.query}
      >
        <Plasmicエントリー管理
          overrides={{
            totalCard: { props: { value: cardValue(data?.counts.total), href: "#" } },
            pendingCard: { props: { value: cardValue(data?.counts.pending), href: "#" } },
            approvedCard: { props: { value: cardValue(data?.counts.approved), href: "#" } },
            filterAll: filterButton("all", "すべて"),
            filterPending: filterButton("pending", "承認待ち"),
            filterApproved: filterButton("approved", "承認済み"),
            filterRejected: filterButton("rejected", "却下済み"),
            // 既存の1行インスタンスを、APIから取得した全行に置き換える。
            entryRow: { render: renderEntries },
            entryMessage: {
              props: {
                children: message || (data && !data.can_review ? "このアカウントは閲覧専用です。" : ""),
                role: "status",
                "aria-live": "polite"
              }
            }
          }}
        />
      </PageParamsProvider__>
    </PlasmicQueryDataProvider>
  );
}

export default エントリー管理;
