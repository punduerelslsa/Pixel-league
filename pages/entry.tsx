// This page is owned by you. Plasmic manages the generated component,
// while this file attaches the entry form behavior.
import * as React from "react";
import { PageParamsProvider as PageParamsProvider__ } from "@plasmicapp/react-web/lib/host";
import { Plasmic大会エントリー } from "../components/plasmic/blank_project/Plasmic\u5927\u4F1A\u30A8\u30F3\u30C8\u30EA\u30FC";
import { useRouter } from "next/router";
import { PlasmicQueryDataProvider } from "@plasmicapp/react-web/lib/query";
import Script from "next/script";
import { PlasmicTermsModal } from "../components/plasmic/blank_project/PlasmicTermsModal";

const ENTRY_API =
  "https://pixel-league-api.punduerelslsa.workers.dev/api/entries";

// Cloudflare Turnstile の「サイトキー」をここに貼り付ける。
// シークレットキーではありません。
const TURNSTILE_SITE_KEY: string = "0x4AAAAAAHAvYVH-PwyLiJY_";

// 実際に公開する大会規約に対応する版番号。
// API Worker の ENTRY_TERMS_VERSION と一致させる。
const TERMS_VERSION = "season01-v1";

type EntryStatus = {
  accepting: boolean;
  season: { id: number; name: string } | null;
  termsVersion: string | null;
};

type TurnstileApi = {
  render: (element: HTMLElement, options: {
    sitekey: string;
    action: string;
    theme: "dark";
    size: "flexible";
    callback: (token: string) => void;
    "expired-callback": () => void;
    "error-callback": () => boolean;
    "timeout-callback": () => void;
  }) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
};

function getTurnstile() {
  return (window as Window & { turnstile?: TurnstileApi }).turnstile;
}

function 大会エントリー() {
  const router = useRouter();

  const [status, setStatus] = React.useState<EntryStatus | null>(null);
  const [statusError, setStatusError] = React.useState("");
  const [agreed, setAgreed] = React.useState(false);
  const [scriptReady, setScriptReady] = React.useState(false);
  const [token, setToken] = React.useState("");
  const [challengeError, setChallengeError] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [completed, setCompleted] = React.useState(false);

  const termsDialog = React.useRef<HTMLDialogElement>(null);
  const termsTrigger = React.useRef<HTMLElement | null>(null);

  function openTerms(event: React.MouseEvent<HTMLElement>) {
    event.preventDefault();
    termsTrigger.current = event.currentTarget;
    const dialog = termsDialog.current;
    if (dialog && !dialog.open) dialog.showModal();
  }

  function closeTerms() {
    if (termsDialog.current?.open) termsDialog.current.close();
  }

  const widgetContainer = React.useRef<HTMLDivElement>(null);
  const widgetId = React.useRef<string | null>(null);
  const tokenRef = React.useRef("");
  const sendingRef = React.useRef(false);
  const aliveRef = React.useRef(false);

  const siteKeyConfigured = /^[A-Za-z0-9_-]{10,100}$/.test(TURNSTILE_SITE_KEY);

  React.useEffect(() => {
    aliveRef.current = true;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 10000);

    async function loadStatus() {
      try {
        const res = await fetch(ENTRY_API, {
          cache: "no-store",
          signal: controller.signal
        });
        const json = await res.json();
        if (!res.ok || json.success !== true ||
            typeof json.data?.accepting !== "boolean") {
          throw new Error("Invalid status");
        }
        if (aliveRef.current && !controller.signal.aborted) {
          setStatus(json.data);
        }
      } catch {
        if (aliveRef.current && !unmounted) {
          setStatusError("受付状況を取得できませんでした。ページを再読み込みしてください。");
        }
      } finally {
        window.clearTimeout(timeout);
      }
    }

    let unmounted = false;
    void loadStatus();
    return () => {
      unmounted = true;
      aliveRef.current = false;
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, []);

  // 認証ウィジェットを Plasmic の turnstileMount に表示する。
  // Next.js のページ移動時には破棄し、戻ってきたときに再生成する。
  React.useEffect(() => {
    if (!scriptReady || !siteKeyConfigured || !widgetContainer.current) {
      return;
    }
    const turnstile = getTurnstile();
    if (!turnstile) {
      setChallengeError("認証の初期化に失敗しました。ページを再読み込みしてください。");
      return;
    }

    let disposed = false;
    const clearToken = () => {
      tokenRef.current = "";
      setToken("");
    };

    try {
      const id = turnstile.render(widgetContainer.current, {
        sitekey: TURNSTILE_SITE_KEY,
        action: "entry",
        theme: "dark",
        size: "flexible",
        callback: (newToken) => {
          if (disposed) return;
          tokenRef.current = newToken;
          setToken(newToken);
          setChallengeError("");
        },
        "expired-callback": () => {
          if (disposed) return;
          clearToken();
          setChallengeError("認証の有効期限が切れました。もう一度認証してください。");
          if (widgetId.current !== null) turnstile.reset(widgetId.current);
        },
        "timeout-callback": () => {
          if (disposed) return;
          clearToken();
          setChallengeError("認証がタイムアウトしました。もう一度認証してください。");
        },
        "error-callback": () => {
          if (!disposed) {
            clearToken();
            setChallengeError("認証に失敗しました。認証欄を確認してください。");
          }
          return true;
        }
      });
      widgetId.current = id;
    } catch {
      setChallengeError("認証の表示に失敗しました。ページを再読み込みしてください。");
    }

    return () => {
      disposed = true;
      if (widgetId.current !== null) {
        try {
          turnstile.remove(widgetId.current);
        } catch {
          // ページ遷移時の破棄失敗が他のページに影響しないようにする。
        }
      }
      widgetId.current = null;
      tokenRef.current = "";
    };
  }, [scriptReady, siteKeyConfigured]);

  const accepting =
    status?.accepting === true &&
    Number.isSafeInteger(status.season?.id) &&
    status.termsVersion === TERMS_VERSION;

  const resetChallenge = () => {
    tokenRef.current = "";
    setToken("");
    if (widgetId.current !== null) {
      try {
        getTurnstile()?.reset(widgetId.current);
      } catch {
        setChallengeError("認証を更新できませんでした。ページを再読み込みしてください。");
      }
    }
  };

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (sendingRef.current || completed) return;
    if (!accepting || !status?.season) {
      setMessage("現在はエントリーを受け付けていません。");
      return;
    }
    if (!tokenRef.current) {
      setMessage("認証を完了してから送信してください。");
      return;
    }

    const form = new FormData(event.currentTarget);
    const discordUsername = String(form.get("discordUsername") || "").trim();
    const riotId = String(form.get("riotId") || "").trim();
    const experience = form.get("experience");

    if (!discordUsername || !riotId ||
        (experience !== "beginner" && experience !== "experienced") ||
        !agreed || form.get("agreed") !== "true") {
      setMessage("未入力の項目や規約への同意を確認してください。");
      return;
    }

    // 送信中に連打や二重送信が発生しないようにする。
    sendingRef.current = true;
    setSubmitting(true);
    setMessage("エントリー情報を確認しています…");

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 30000);
    let succeeded = false;

    try {
      const response = await fetch(ENTRY_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          seasonId: status.season.id,
          termsVersion: TERMS_VERSION,
          discordUsername,
          riotId,
          experience,
          agreed: true,
          turnstileToken: tokenRef.current
        })
      });
      const result = await response.json();

      if (!aliveRef.current) return;

      if (!response.ok || result.success !== true) {
        if (result.code === "entry_changed" || result.code === "entry_closed") {
          setStatus(null);
          setStatusError("受付情報が変わりました。ページを再読み込みしてください。");
        }
        setMessage(typeof result.error === "string"
          ? result.error
          : "受付に失敗しました。もう一度お試しください。");
        return;
      }

      succeeded = true;
      setCompleted(true);
      setMessage("エントリーを受け付けました！ 運営の承認をお待ちください。");
      tokenRef.current = "";
      setToken("");
    } catch {
      if (aliveRef.current) {
        setMessage("通信に失敗しました。すでに受付済みの可能性もあるため、再送して重複表示が出た場合は運営にご確認ください。");
      }
    } finally {
      window.clearTimeout(timeout);
      sendingRef.current = false;
      if (aliveRef.current) {
        setSubmitting(false);
        if (!succeeded) resetChallenge();
      }
    }
  }

  const displayedMessage = message || statusError ||
    (!status
      ? "受付状況を確認中…"
      : !status.accepting
        ? "現在はエントリーを受け付けていません。"
        : status.termsVersion !== TERMS_VERSION
          ? "大会規約の更新を確認中です。"
          : !siteKeyConfigured
            ? "認証の設定が完了していません。"
            : challengeError || (!token ? "認証を完了してから送信してください。" : ""));

  const disabled = !accepting || !token || submitting || completed;

  return (
    <>
      {siteKeyConfigured && (
        <Script
          id="pixel-league-turnstile"
          src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
          strategy="afterInteractive"
          onReady={() => setScriptReady(true)}
          onError={() => setChallengeError("認証サービスに接続できません。ページを再読み込みしてください。")}
        />
      )}
      <PlasmicQueryDataProvider>
        <PageParamsProvider__
          route={router.pathname}
          params={router.query}
          query={router.query}
        >
          <Plasmic大会エントリー
            overrides={{
              entryForm: {
                props: { method: "post", onSubmit: handleSubmit }
              },
              discordInput: {
                props: { disabled: submitting || completed }
              },
              riotInput: {
                props: { disabled: submitting || completed }
              },
              beginnerRadio: {
                props: { disabled: submitting || completed }
              },
              experiencedRadio: {
                props: { disabled: submitting || completed }
              },
              termsLink: {
                props: {
                  onClick: openTerms,
                  "aria-haspopup": "dialog"
                }
              },
              termsCheckbox: {
                props: {
                  checked: agreed,
                  disabled: submitting || completed,
                  onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
                    setAgreed(event.currentTarget.checked);
                  }
                }
              },
              turnstileMount: {
                props: {
                  children: <div ref={widgetContainer} style={{ width: "100%" }} />
                }
              },
              submitButton: {
                props: {
                  type: "submit",
                  disabled,
                  "aria-busy": submitting
                }
              },
              entryMessage: {
                props: {
                  role: "status",
                  "aria-live": "polite",
                  children: displayedMessage
                }
              }
            }}
          />

          {/* 規約モーダルはフォームと別の位置に置く。
              フォームは開閉してもアンマウントされない。 */}
          <dialog
            id="pixel-league-terms-dialog"
            ref={termsDialog}
            aria-label="大会規約"
            onClose={() => termsTrigger.current?.focus()}
            onClick={(event) => {
              if (event.target === event.currentTarget) closeTerms();
            }}
            style={{
              width: "min(720px, 92vw)",
              maxWidth: "92vw",
              maxHeight: "85vh",
              margin: "auto",
              padding: 0,
              overflowY: "auto",
              border: "1px solid #39485c",
              borderRadius: 12,
              background: "#152131",
              color: "#f1eee6",
              boxSizing: "border-box"
            }}
          >
            <PlasmicTermsModal
              overrides={{
                root: {
                  props: {
                    style: {
                      width: "100%",
                      maxWidth: "100%",
                      minWidth: 0,
                      height: "auto",
                      boxSizing: "border-box"
                    }
                  }
                },
                freeBox: {
                  props: {
                    style: {
                      maxHeight: "60vh",
                      minHeight: 0,
                      overflowY: "auto",
                      minWidth: 0
                    }
                  }
                },
                closeButton: {
                  // closeButton は既存の Plasmic Button コンポーネント。
                  // ボタンの内部実装を変更せず、クリックを受け取る。
                  wrap: (node: React.ReactNode) => (
                    <div
                      style={{ display: "contents" }}
                      onClickCapture={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        closeTerms();
                      }}
                    >
                      {node}
                    </div>
                  )
                }
              }}
            />
          </dialog>
          <style>{`
            #pixel-league-terms-dialog::backdrop {
              background: rgba(0, 0, 0, 0.65);
            }
          `}</style>
        </PageParamsProvider__>
      </PlasmicQueryDataProvider>
    </>
  );
}

export default 大会エントリー;
