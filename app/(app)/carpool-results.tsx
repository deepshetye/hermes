import { useLocalSearchParams } from "expo-router";
import { useMemo } from "react";

import {
  CarpoolResultsScreen,
  type CarpoolSearchCriteria,
} from "@/components/carpool/carpool-results-screen";

export default function CarpoolResultsRoute() {
  const params = useLocalSearchParams<{
    from?: string;
    to?: string;
    date?: string;
    seats?: string;
  }>();

  const initialCriteria = useMemo((): CarpoolSearchCriteria => {
    const from = typeof params.from === "string" ? params.from : "";
    const to = typeof params.to === "string" ? params.to : "";
    let date = new Date();
    if (typeof params.date === "string" && params.date.length > 0) {
      const parsed = new Date(params.date);
      if (!Number.isNaN(parsed.getTime())) {
        date = parsed;
      }
    }
    const raw = parseInt(typeof params.seats === "string" ? params.seats : "1", 10);
    const seats = Math.min(6, Math.max(1, Number.isFinite(raw) ? raw : 1));
    return { from, to, date, seats };
  }, [params.from, params.to, params.date, params.seats]);

  return <CarpoolResultsScreen initialCriteria={initialCriteria} />;
}
