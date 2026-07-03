export type AbandonedCart = {
  id: string;
  storeId: string | null;
  storeName: string | null;
  customerId: string | null;
  customerEmail: string | null;
  customerFirstName: string | null;
  customerLastName: string | null;
  currency: string | null;
  total: string | null;
  itemCount: number;
  abandonedAt: string | null;
  recoverySentAt: string | null;
};
