export type OrderStatus =
  | "pending_payment"
  | "paid"
  | "cancelled"
  | "fulfilled"
  | "draft"
  | "lay_buy"
  | "awaiting_dispatch"
  | "refunded";

export type OrderChannel = "online" | "pos" | string;

export type OrderEvent = {
  id: string;
  type: string;
  fromStatus: string | null;
  toStatus: string | null;
  actorUserId: string | null;
  ipAddress: string | null;
  message: string | null;
  meta: any | null;
  createdAt: string;
};

export type Order = {
  id: string;
  orderNumber: string;
  storeId: string | null;
  customerId?: string | null;
  status: OrderStatus;
  channel: OrderChannel;
  currency: string;
  sourceType: string;
  deliveryMethodType?: "shipping" | "pickup" | null;
  shippingMethodLabel?: string | null;
  subtotal?: string;
  discountTotal?: string;
  taxTotal?: string;
  shippingTotal?: string;
  total?: string;
  shippingAddress?: any | null;
  billingAddress?: any | null;
  fulfillmentModel?: "stock_first" | "payment_first" | null;
  originInventoryLocationId?: string | null;
  originLocationName?: string | null;
  createdAt?: string;
  updatedAt?: string;
  itemCount?: number;
  firstItemName?: string | null;
  firstItemImageUrl?: string | null;
  /** Set only when the first item is a booking/service line. */
  firstItemAppointmentAt?: string | null;
};

export type ListOrdersParams = {
  limit?: number;
  offset?: number;
  search?: string;
  status?: OrderStatus;
  storeId?: string | null;
  channel?: OrderChannel;
};

export type OrderItem = {
  id: string;
  orderId: string;
  productId?: string | null;
  variantId?: string | null;
  sku?: string | null;
  name: string;
  quantity: number;
  unitPrice: any;
  lineTotal: any;
  imageUrl?: string | null;
  metadata?: any;
  isCustom?: boolean;
};

export type OrderWithItems = Order & {
  items: OrderItem[];
  events?: OrderEvent[];
};
