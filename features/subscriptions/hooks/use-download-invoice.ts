import { useMutation } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";

// The invoice endpoint streams raw PDF bytes (rendered fresh on every
// request, never stored/uploaded server-side — see
// SubscriptionInvoicePdfService's own doc comment), unlike e.g. payment
// receipts which upload to S3 and hand back a URL. So this fetches the
// bytes directly rather than a hosted link — see billing-history-mobile.tsx
// for how the result gets written to a local file and shared.
export function useDownloadInvoicePdf() {
  const axios = useAxiosAuth();

  return useMutation({
    mutationFn: async (invoiceId: string) => {
      const res = await axios.get(
        `/api/subscriptions/invoices/${invoiceId}/pdf`,
        { responseType: "arraybuffer" },
      );
      return {
        data: res.data as ArrayBuffer,
        fileName: `invoice-SC-${invoiceId.slice(0, 8).toUpperCase()}.pdf`,
      };
    },
  });
}
