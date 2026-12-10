export type OrderStatus =
  | "pending_payment"
  | "paid"
  | "cancelled"
  | "fulfilled"
  | "draft"
  | "lay_buy"
  | "awaiting_dispatch"
  | "refunded"
  // Some but not all of the order's lines refunded (RefundsService /
  // ReturnsService) — see docs/pos-gaps/refund-plan.md.
  | "partially_refunded";

export type OrderChannel = "online" | "pos" | string;

export type OrderEvent = {
  id: string;
  type: string;
  fromStatus: string | null;
  toStatus: string | null;
  actorUserId: string | null;
  /** Who did it, when a staff member did (backend #222). */
  actorName?: string | null;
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
  /** Delivery, Pickup or In store; null until someone decides. */
  deliveryMethodType?: "shipping" | "pickup" | "in_store" | null;
  shippingMethodLabel?: string | null;
  pickupLocationId?: string | null;
  subtotal?: string;
  discountTotal?: string;
  taxTotal?: string;
  shippingTotal?: string;
  total?: string;
  shippingAddress?: any | null;
  billingAddress?: any | null;
  fulfillmentModel?: "stock_first" | "payment_first" | null;
  /** The order holds stock now. For Payment First, set by Hold stock. */
  stockHeld?: boolean;
  originInventoryLocationId?: string | null;
  originLocationName?: string | null;
  createdAt?: string;
  updatedAt?: string;
  itemCount?: number;
  firstItemName?: string | null;
  firstItemImageUrl?: string | null;
  /** Set only when the first item is a booking/service line. */
  firstItemAppointmentAt?: string | null;
  /** The customer's display name; list rows only (enrichOrderRows). */
  customerName?: string | null;
  /** The order's delivery status; list rows only (backend #334). */
  deliveryStatus?: string | null;
  /** The checkout it came from. An order without one was entered by hand,
   * and can change its sales channel (admin #224). */
  checkoutId?: string | null;
  /** What to bring to the shipping location from the store's other
   * locations before sending (backend #323). */
  gather?: OrderGather[];
};

export type OrderGather = {
  locationId: string;
  locationName: string;
  items: { variantId: string; name: string; quantity: number }[];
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
  /** Set on a booking (service) line; such lines take no stock. */
  serviceId?: string | null;
  name: string;
  quantity: number;
  unitPrice: any;
  lineTotal: any;
  imageUrl?: string | null;
  metadata?: any;
  isCustom?: boolean;
  // How much of this line has been refunded / claimed by a return —
  // what's still returnable is quantity − returnedQuantity. Returned ≠
  // refunded: a returned unit can be exchanged instead.
  refundedQuantity?: number;
  refundedAmountMinor?: number;
  returnedQuantity?: number;
};

/** An address shaped like the order's own (GET /orders/:id). */
export type OrderAddress = {
  customerAddressId?: string;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  phone?: string | null;
  address1?: string | null;
  address2?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  country?: string | null;
};

/** The order's customer, sent with the order details (backend #207). */
export type OrderCustomer = {
  id: string;
  displayName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  companyName?: string | null;
  email?: string | null;
  phone?: string | null;
  defaultShippingAddress?: OrderAddress | null;
  defaultBillingAddress?: OrderAddress | null;
};

export type OrderWithItems = Order & {
  items: OrderItem[];
  events?: OrderEvent[];
  customer?: OrderCustomer | null;
};
