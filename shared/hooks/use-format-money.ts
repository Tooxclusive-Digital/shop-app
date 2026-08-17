import { useStoreScope } from "@/shared/providers/store-scope-provider";
import {
  formatMoney,
  formatMoneyFromMinor,
  fmtCompactMajor,
} from "@/shared/utils/format-money";

/**
 * Single source of truth for currency display across the mobile app.
 * Falls back to the active store's currency (via StoreScopeProvider) when
 * a call site doesn't have its own currency value to pass in (e.g. an
 * order/invoice that carries its own `currency` field).
 */
export function useFormatMoney() {
  const { activeStoreCurrency } = useStoreScope();

  return {
    money: (value: unknown, currency?: string | null) =>
      formatMoney(value, currency || activeStoreCurrency),
    fromMinor: (value: unknown, currency?: string | null) =>
      formatMoneyFromMinor(value, currency || activeStoreCurrency),
    compact: (value: unknown, currency?: string | null) =>
      fmtCompactMajor(value, currency || activeStoreCurrency),
  };
}
