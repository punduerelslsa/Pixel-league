import * as React from "react";
import {
  Plasmicエントリー状況,
  Defaultエントリー状況Props
} from "./plasmic/blank_project/Plasmicエントリー状況";
import { HTMLElementRefOf } from "@plasmicapp/react-web";

const API_URL =
  "https://pixel-league-api.punduerelslsa.workers.dev/api/entry-counts";

type EntryCounts = {
  total: number;
  beginner: number;
  experienced: number;
};

export interface エントリー状況Props
  extends Defaultエントリー状況Props {}

function エントリー状況_(
  props: エントリー状況Props,
  ref: HTMLElementRefOf<"div">
) {
  const [counts, setCounts] =
    React.useState<EntryCounts | null>(null);

  React.useEffect(() => {
    let active = true;
    let loading = false;
    const controller = new AbortController();

    async function loadCounts() {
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

        const data = result.data;

        if (
          !data ||
          ![data.total, data.beginner, data.experienced]
            .every(n => Number.isInteger(n) && n >= 0)
        ) {
          throw new Error("Invalid entry counts");
        }

        if (active) {
          setCounts(data);
        }
      } catch (error) {
        if (active) {
          console.error("Entry counts error:", error);
        }
      } finally {
        loading = false;
      }
    }

    loadCounts();

    const timer = window.setInterval(
      loadCounts,
      60000
    );

    return () => {
      active = false;
      controller.abort();
      window.clearInterval(timer);
    };
  }, []);

  return (
    <Plasmicエントリー状況
      root={{ ref }}
      {...props}
      totalCount={{
        children: counts ? String(counts.total) : "--"
      }}
      beginnerCount={{
        children: counts ? String(counts.beginner) : "--"
      }}
      experiencedCount={{
        children: counts ? String(counts.experienced) : "--"
      }}
    />
  );
}

const エントリー状況 =
  React.forwardRef(エントリー状況_);

export default エントリー状況;
