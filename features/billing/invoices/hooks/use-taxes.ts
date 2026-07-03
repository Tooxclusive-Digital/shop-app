import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/shared/store/auth-store";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";

export type Tax = {
  id: string;
  name: string;
  rateBps: number;
  isDefault?: boolean;
  isActive?: boolean;
};

export function useGetTaxes(params: {
  active?: boolean;
  storeId?: string | null;
}) {
  const axios = useAxiosAuth();
  const { session } = useAuthStore();

  return useQuery({
    queryKey: [
      "billing",
      "taxes",
      "list",
      params.storeId ?? "all",
      params.active,
    ],
    enabled: Boolean(session?.backendTokens?.accessToken),
    queryFn: async (): Promise<Tax[]> => {
      const res = await axios.get("/api/taxes", {
        params: {
          storeId: params.storeId ?? null,
          active:
            params.active === undefined ? undefined : String(params.active),
        },
      });
      return res.data.data;
    },
  });
}

export function useStoreTax(storeId: string | null) {
  const { data: taxes = [] } = useGetTaxes({
    active: true,
    storeId,
  });

  const tax = taxes.find((t) => t.isDefault) ?? taxes[0] ?? null;
  const rateBps = tax?.rateBps ?? 0;

  const applyTax = (price: number): number => {
    if (!rateBps || !price) return price;
    return Math.round(price * (1 + rateBps / 10000));
  };

  const taxRate = rateBps / 100; // e.g. 750 bps = 7.5%
  const taxLabel = tax ? `${tax.name} (${taxRate}%)` : null;

  return { tax, rateBps, taxRate, taxLabel, applyTax };
}
