import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type {
  Quote,
  QuoteWithItems,
  ListQuotesParams,
  QuoteStatus,
} from "../types/quote.type";

function useEnabled() {
  const { session } = useAuthStore();
  return Boolean(session?.backendTokens?.accessToken);
}

export function useGetQuotes(params: ListQuotesParams) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["quotes", params],
    enabled: enabled && !!params.storeId,
    queryFn: async (): Promise<{
      rows: Quote[];
      count: number;
      limit: number;
      offset: number;
    }> => {
      const res = await axios.get("/api/quotes", { params });
      return res.data.data;
    },
    placeholderData: (prev) => prev,
  });
}

export function useGetQuote(id?: string) {
  const axios = useAxiosAuth();
  const enabled = useEnabled();

  return useQuery({
    queryKey: ["quotes", id],
    enabled: enabled && !!id,
    queryFn: async (): Promise<QuoteWithItems> => {
      const res = await axios.get(`/api/quotes/${id}`);
      return res.data.data;
    },
  });
}

export function useCreateQuote() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      storeId: string;
      customerId?: string | null;
      customerName: string;
      /** Optional since backend #295; left out when blank. */
      customerEmail?: string;
      customerNote?: string | null;
      paymentTerms?: string | null;
      items?: {
        variantId: string;
        name: string;
        variantLabel?: string | null;
        imageUrl?: string | null;
        quantity: number;
      }[];
      meta?: any;
    }): Promise<Quote> => {
      const res = await axios.post("/api/quotes", payload);
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["quotes"] });
    },
  });
}

export function useUpdateQuoteStatus() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (args: { id: string; status: QuoteStatus }) => {
      const res = await axios.patch(`/api/quotes/${args.id}`, {
        status: args.status,
      });
      return res.data.data;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["quotes"] });
      qc.invalidateQueries({ queryKey: ["quotes", vars.id] });
    },
  });
}

export function useUpdateQuoteItems() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      quoteId: string;
      items: {
        itemId: string;
        /** Omit to leave quantity unchanged. */
        quantity?: number;
        /** Naira, whole numbers only. Omit to leave price unchanged. */
        unitPriceMinor?: number;
        /** Omit to leave unchanged; null clears the tax. */
        taxId?: string | null;
        taxExempt?: boolean;
        /** The line's description on the quote PDF; null clears it. */
        note?: string | null;
      }[];
    }) => {
      const res = await axios.patch(`/api/quotes/${payload.quoteId}/items`, {
        items: payload.items,
      });
      return res.data.data;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["quotes"] });
      qc.invalidateQueries({ queryKey: ["quotes", vars.quoteId] });
    },
  });
}

export function useUpdateQuotePricing() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      quoteId: string;
      /** Naira. Setting this clears discountPercent server-side. */
      discountMinor?: number;
      /** 0-100. Setting this clears discountMinor server-side. */
      discountPercent?: number;
      shippingMinor?: number;
      adjustmentMinor?: number;
      taxInclusive?: boolean;
    }) => {
      const { quoteId, ...body } = payload;
      const res = await axios.patch(`/api/quotes/${quoteId}/pricing`, body);
      return res.data.data;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["quotes"] });
      qc.invalidateQueries({ queryKey: ["quotes", vars.quoteId] });
    },
  });
}

export function useRemoveQuoteItems() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: { quoteId: string; itemIds: string[] }) => {
      const res = await axios.delete(`/api/quotes/${payload.quoteId}/items`, {
        data: { itemIds: payload.itemIds },
      });
      return res.data.data;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["quotes"] });
      qc.invalidateQueries({ queryKey: ["quotes", vars.quoteId] });
    },
  });
}

export function useDeleteQuote() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await axios.delete(`/api/quotes/${id}`);
      return res.data.data;
    },
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: ["quotes"] });
      qc.removeQueries({ queryKey: ["quotes", id] });
    },
  });
}

export function useConvertQuoteToOrder() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (args: {
      quoteId: string;
      payload: {
        channel: string;
        currency: string;
        originInventoryLocationId: string;
        fulfillmentModel: string;
        skipDraft: boolean;
        customerId?: string | null;
        shippingAddress?: unknown;
        billingAddress?: unknown;
      };
    }) => {
      const res = await axios.post(
        `/api/quotes/${args.quoteId}/convert-to-order`,
        args.payload,
      );
      return res.data.data as { orderId: string };
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["quotes"] });
      qc.invalidateQueries({ queryKey: ["quotes", vars.quoteId] });
    },
  });
}

export function useAddQuoteItems() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      quoteId: string;
      items: { variantId: string; quantity: number }[];
    }) => {
      const res = await axios.post(`/api/quotes/${payload.quoteId}/items`, {
        items: payload.items,
      });
      return res.data.data;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["quotes"] });
      qc.invalidateQueries({ queryKey: ["quotes", vars.quoteId] });
    },
  });
}

export function useAddQuoteCustomItem() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      quoteId: string;
      name: string;
      unitPrice: number;
      quantity?: number;
      note?: string | null;
    }) => {
      const res = await axios.post(
        `/api/quotes/${payload.quoteId}/custom-items`,
        {
          name: payload.name,
          unitPrice: payload.unitPrice,
          quantity: payload.quantity,
          note: payload.note,
        },
      );
      return res.data.data;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["quotes"] });
      qc.invalidateQueries({ queryKey: ["quotes", vars.quoteId] });
    },
  });
}

export function useDownloadQuotePdf() {
  const axios = useAxiosAuth();

  return useMutation({
    mutationFn: async (args: { quoteId: string }) => {
      const res = await axios.post(`/api/quotes/${args.quoteId}/pdf`);
      return res.data.data as { pdfUrl: string; fileName: string };
    },
  });
}

/** Who the quote bills and its terms (PATCH /quotes/:id). */
export function useUpdateQuote() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      ...body
    }: {
      id: string;
      customerId?: string | null;
      customerName?: string;
      customerEmail?: string;
      paymentTerms?: string | null;
      /** YYYY-MM-DD, "Valid until" on the PDF; null clears it. */
      expiresAt?: string | null;
    }) => {
      const res = await axios.patch(`/api/quotes/${id}`, body);
      return res.data.data;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["quotes"] });
      qc.invalidateQueries({ queryKey: ["quotes", vars.id] });
    },
  });
}

/** Email the quote PDF to the customer (POST /quotes/:id/send, admin #109). */
export function useSendQuoteToCustomer() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      quoteId,
      ...body
    }: {
      quoteId: string;
      /** Overrides the quote's email for this send only. */
      toEmail?: string;
      message?: string;
    }): Promise<{ sentAt: string; toEmail: string }> => {
      const res = await axios.post(`/api/quotes/${quoteId}/send`, body);
      return res.data.data;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["quotes"] });
      qc.invalidateQueries({ queryKey: ["quotes", vars.quoteId] });
    },
  });
}
