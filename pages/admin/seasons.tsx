import * as React from "react";
import { PageParamsProvider as PageParamsProvider__ } from "@plasmicapp/react-web/lib/host";
import { PlasmicQueryDataProvider } from "@plasmicapp/react-web/lib/query";
import { useRouter } from "next/router";
import { Plasmicシーズン管理 } from "../../components/plasmic/blank_project/Plasmicシーズン管理";

function シーズン管理() {
  const router = useRouter();

  const [seasonData, setSeasonData] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    const controller = new AbortController();

    async function loadSeasons() {
      try {
        const response = await fetch("/admin/api/seasons", {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
          signal: controller.signal
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const result = await response.json();

        if (!result.success || !result.data) {
          throw new Error("データの取得に失敗しました");
        }

        setSeasonData(result.data);
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : "通信エラーが発生しました"
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadSeasons();

    return () => controller.abort();
  }, []);

  if (loading || error || !seasonData) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#0C1220",
          color: "#F1EEE6",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "16px"
        }}
      >
        <div style={{ color: "#C6AE77", fontWeight: "bold" }}>
          PIXEL LEAGUE
        </div>

        <div>
          {loading
            ? "シーズン情報を取得しています..."
            : error || "データがありません"}
        </div>

        {!loading && (
          <button
            onClick={() => window.location.reload()}
            style={{
              padding: "10px 24px",
              background: "#C6AE77",
              color: "#0C1220",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer"
            }}
          >
            再読み込み
          </button>
        )}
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
        <Plasmicシーズン管理
          overrides={{
            運営シーズン管理全体: {
              props: {
                seasonData: seasonData
              }
            }
          }}
        />
      </PageParamsProvider__>
    </PlasmicQueryDataProvider>
  );
}

export default シーズン管理;
