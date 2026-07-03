import { useMutation, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";

export type UpdateOrderCustomerShippingInput = {
  orderId: string;
  customerId?: string;
  shippingAddressId?: string;
  billingAddressId?: string | null;
  shippingRateId?: string | null;
};

export function useUpdateOrderCustomerShipping() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpdateOrderCustomerShippingInput) => {
      const { orderId, ...body } = payload;
      const res = await axios.patch(
        `/api/orders/${orderId}/customer-shipping`,
        body,
      );
      return res.data.data;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["orders", vars.orderId] });
    },
  });
}
