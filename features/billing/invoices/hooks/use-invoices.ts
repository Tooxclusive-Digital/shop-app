import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type { Invoice, InvoiceWithLines } from "../types/invoice.type";
import { useCreateMutation } from "@/shared/hooks/use-create-mutation";

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export function useGetInvoices(params: {
  storeId?: string | null;
  status?: string;
  type?: string;
  q?: string;
  limit?: number;
  offset?: number;
}) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: [
      "billing",
      "invoices",
      "list",
      params.storeId ?? "all",
      params.status ?? "all",
      params.q ?? "",
      params.limit ?? 50,
      params.offset ?? 0,
    ],
    enabled,
    queryFn: async (): Promise<{
      rows: Invoice[];
      count: number;
      limit: number;
      offset: number;
    }> => {
      const res = await axios.get("/api/invoices", { params });
      return res.data.data;
    },
  });
}

export function useGetInvoiceWithLines(invoiceId?: string) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["billing", "invoices", "detail", invoiceId],
    enabled: enabled && !!invoiceId,
    queryFn: async (): Promise<InvoiceWithLines> => {
      const res = await axios.get(`/api/invoices/${invoiceId}`);
      return res.data.data;
    },
  });
}

export function useIssueInvoice() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (args: { invoiceId: string; input: any }) => {
      const res = await axios.post(
        `/api/invoices/${args.invoiceId}/issue`,
        args.input,
      );
      return res.data.data as Invoice;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({
        queryKey: ["billing", "invoices", "detail", vars.invoiceId],
      });
      qc.invalidateQueries({ queryKey: ["billing", "invoices", "list"] });
    },
  });
}

export function useUpdateInvoiceDraft() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (args: {
      invoiceId: string;
      input: { issuedAt?: string | null; dueAt?: string | null };
    }) => {
      const res = await axios.patch(
        `/api/invoices/${args.invoiceId}`,
        args.input,
      );
      return res.data.data as Invoice;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({
        queryKey: ["billing", "invoices", "detail", vars.invoiceId],
      });
      qc.invalidateQueries({ queryKey: ["billing", "invoices", "list"] });
    },
  });
}

export function useGenerateInvoicePdf() {
  const axios = useAxiosAuth();

  return useMutation({
    mutationFn: async (args: {
      invoiceId: string;
      templateId?: string;
      storeId?: string;
    }) => {
      const res = await axios.post(
        `/api/invoice-templates/${args.invoiceId}/pdf`,
        undefined,
        { params: { templateId: args.templateId, storeId: args.storeId } },
      );
      return res.data.data as { pdfUrl: string; fileName: string };
    },
  });
}

export function useRecordInvoicePayment(invoiceId: string) {
  return useCreateMutation({
    endpoint: `/api/invoices/${invoiceId}/payments`,
    successMessage: "Payment recorded successfully.",
    // Customers too: store credit can pay, or keep an overpayment.
    refetchKey: ["billing", "customers"],
  });
}

export function useUpdateInvoiceLine() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (args: {
      invoiceId: string;
      lineId: string;
      input: { taxId?: string | null };
    }) => {
      const res = await axios.patch(
        `/api/invoices/${args.invoiceId}/lines/${args.lineId}`,
        args.input,
      );
      return res.data.data;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({
        queryKey: ["billing", "invoices", "detail", vars.invoiceId],
      });
      qc.invalidateQueries({ queryKey: ["billing", "invoices", "list"] });
    },
  });
}

/** The invoice's own note, printed on its PDF (admin #274, backend #336). */
export function useUpdateInvoiceNotes() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (args: { invoiceId: string; notes: string | null }) => {
      const res = await axios.patch(`/api/invoices/${args.invoiceId}/notes`, {
        notes: args.notes,
      });
      return res.data.data as { id: string; notes: string | null };
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: ["billing", "invoices", "detail", vars.invoiceId],
      });
    },
  });
}
