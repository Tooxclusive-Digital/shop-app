export type DispatchStatus = "pending" | "dispatched" | "cancelled";

export type DispatchListItem = {
  id: string;
  orderId: string;
  storeId: string;
  status: DispatchStatus;
  requestedByUserId: string | null;
  confirmedByUserId: string | null;
  note: string | null;
  dispatchedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  orderNumber: string | null;
  orderStatus: string | null;
  customerName: string | null;
  currency: string | null;
  total: string | null;
  itemCount: number;
  shippingAddress: Record<string, any> | null;
};

export type DispatchItem = {
  id: string;
  name: string;
  sku: string | null;
  quantity: number;
  unitPrice: string | null;
  lineTotal: string | null;
  variantId: string | null;
  productId: string | null;
};

export type DispatchDetail = DispatchListItem & {
  items: DispatchItem[];
};
