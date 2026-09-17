export type ExpenseCategory = {
  id: string;
  name: string;
  isActive: boolean;
};

export type Supplier = {
  id: string;
  name: string;
  isActive: boolean;
};

export type Expense = {
  id: string;
  /** Date only, "YYYY-MM-DD" — the day it was spent. */
  spentAt: string;
  /** The span a prepaid payment covers. Both null for a one-off. */
  coversFrom: string | null;
  coversTo: string | null;
  amount: string;
  currency: string;
  note: string | null;

  categoryId: string;
  categoryName: string | null;

  supplierId: string | null;
  supplierName: string | null;

  storeId: string | null;

  /** Signed and short-lived — never a stored link. Null when there is no
   *  receipt, or when signing failed. */
  receiptUrl: string | null;
  receiptKey: string | null;

  createdAt: string;
};

export type ExpenseListResponse = {
  data: Expense[];
  total: number;
  /** Sum across the whole filter, not just the page being shown. */
  totalAmount: number;
  limit: number;
  offset: number;
};

export type ExpenseInput = {
  spentAt: string;
  coversFrom?: string | null;
  coversTo?: string | null;
  amount: string;
  categoryId: string;
  supplierId?: string | null;
  note?: string | null;
  receiptKey?: string | null;
  storeId?: string | null;
};
