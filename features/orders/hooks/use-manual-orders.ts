import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";

type ChannelValue =
  | "manual"
  | "whatsapp"
  | "instagram"
  | "facebook"
  | "tiktok"
  | "chowdeck"
  | "glovo"
  | "jumia"
  | "konga"
  | "amazon";

export type CreateManualOrderPayload = {
  storeId?: string | null;
  currency: string;
  channel?: ChannelValue;
  originInventoryLocationId: string;
  fulfillmentModel: "payment_first" | "stock_first";
  skipDraft?: boolean;
  customerId?: string | null;
  shippingAddress?: Record<string, unknown> | null;
  billingAddress?: Record<string, unknown> | null;
  /** Products picked before saving, added with the order (backend #208). */
  items?: { variantId: string; quantity: number; unitPrice?: number }[];
  /** Lines that aren't products, added the same way. */
  customItems?: { name: string; quantity: number; unitPrice: number }[];
};

export function useManualOrders(orderId?: string, canCheckStock = false) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  const { session } = useAuthStore();
  const enabled = Boolean(session?.backendTokens?.accessToken);

  const createManualOrder = useMutation({
    mutationFn: async (data: CreateManualOrderPayload) => {
      const res = await axios.post("/api/orders/manual", data);
      return res.data.data ?? res.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orders"] }),
  });

  const submitForPayment = useMutation({
    mutationFn: async () => {
      const res = await axios.patch(
        `/api/orders/manual/${orderId}/submit-for-payment`,
      );
      return res.data.data ?? res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["orders", orderId] });
    },
  });

  const stockCheck = useQuery({
    queryKey: ["orders", "stock-check", orderId],
    enabled: enabled && !!orderId && canCheckStock,
    staleTime: 30_000,
    queryFn: async () => {
      const res = await axios.get(`/api/orders/manual/${orderId}/stock-check`);
      return res.data.data as {
        ready: boolean;
        fulfillmentModel: "stock_first" | "payment_first";
        items: {
          itemId: string;
          variantId: string;
          name: string;
          requested: number;
          sellable: number;
          sufficient: boolean;
          shortfall: number;
          availableElsewhere: {
            locationId: string;
            locationName: string;
            sellable: number;
          }[];
        }[];
      };
    },
  });

  return { createManualOrder, submitForPayment, stockCheck };
}
