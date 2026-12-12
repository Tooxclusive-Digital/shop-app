import { useMutation, useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import type { ReportCatalogue } from "../types/report.type";
import type { ReportData } from "../types/report-data.type";

export type ReportParams = {
  from?: string;
  to?: string;
  storeId?: string;
};

/**
 * The catalogue of available reports.
 *
 * Free to fetch on any plan — it carries titles and descriptions only, so
 * the hub can show what exists before a merchant can run any of it.
 */
export function useReportCatalogue(enabled = true) {
  const axios = useAxiosAuth();

  return useQuery({
    queryKey: ["reports", "catalogue"],
    enabled,
    queryFn: async () => {
      const res = await axios.get("/api/reports");
      return res.data.data as ReportCatalogue;
    },
    // The list of reports changes when we ship, not while a merchant is
    // using the app.
    staleTime: 1000 * 60 * 60,
  });
}

/** The rows for one report. */
export function useReportData(reportKey: string, params: ReportParams) {
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();

  const query = { ...params, storeId: params.storeId ?? activeStoreId };

  return useQuery({
    queryKey: ["reports", "data", reportKey, query],
    enabled: !!reportKey,
    queryFn: async () => {
      const res = await axios.get(`/api/reports/${reportKey}/data`, {
        params: query,
      });
      return res.data.data as ReportData;
    },
  });
}

/**
 * The same report as a file.
 *
 * Returns a URL rather than bytes: the backend builds the file, uploads
 * it and answers with a link, which the app hands to the share sheet.
 */
export function useExportReport(reportKey: string) {
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();

  return useMutation({
    mutationFn: async ({
      format,
      ...params
    }: ReportParams & { format: "csv" | "excel" }) => {
      const res = await axios.get(`/api/reports/${reportKey}/export`, {
        params: { ...params, format, storeId: params.storeId ?? activeStoreId },
      });
      return res.data.data as string;
    },
  });
}
