import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import type {
  Expense,
  ExpenseCategory,
  ExpenseInput,
  ExpenseListResponse,
  Supplier,
} from "../types/expense.type";

export type ExpenseFilters = {
  from?: string;
  to?: string;
  categoryId?: string;
  supplierId?: string;
  storeId?: string;
  limit?: number;
  offset?: number;
};

export function useExpenses(filters: ExpenseFilters = {}) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();
  const { activeStoreId } = useStoreScope();

  const listKey = ["expenses", "list", filters] as const;

  const query = useQuery({
    queryKey: listKey,
    queryFn: async () => {
      const res = await axios.get("/api/expenses", { params: filters });
      return res.data.data as ExpenseListResponse;
    },
  });

  // Every list is filtered differently, so invalidating the whole prefix
  // is the only way to be sure the one on screen refreshes.
  const invalidate = () => qc.invalidateQueries({ queryKey: ["expenses"] });

  const createExpense = useMutation({
    mutationFn: async (payload: ExpenseInput) => {
      const res = await axios.post("/api/expenses", {
        ...payload,
        storeId: payload.storeId ?? activeStoreId,
      });
      return res.data.data as Expense;
    },
    onSuccess: invalidate,
  });

  const updateExpense = useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: ExpenseInput;
    }) => {
      const res = await axios.patch(`/api/expenses/${id}`, payload);
      return res.data.data as Expense;
    },
    onSuccess: invalidate,
  });

  const deleteExpense = useMutation({
    mutationFn: async (id: string) => {
      await axios.delete(`/api/expenses/${id}`);
    },
    onSuccess: invalidate,
  });

  return {
    expenses: query.data?.data ?? [],
    total: query.data?.total ?? 0,
    totalAmount: query.data?.totalAmount ?? 0,
    isLoading: query.isLoading,
    refetch: query.refetch,
    createExpense,
    updateExpense,
    deleteExpense,
  };
}

/**
 * Categories and suppliers together — a form needs both at once, and
 * they behave identically: named lookups a merchant can add to inline.
 */
export function useExpenseLookups() {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  const categories = useQuery({
    queryKey: ["expenses", "categories"],
    queryFn: async () => {
      const res = await axios.get("/api/expenses/categories");
      return res.data.data as ExpenseCategory[];
    },
  });

  const suppliers = useQuery({
    queryKey: ["expenses", "suppliers"],
    queryFn: async () => {
      const res = await axios.get("/api/expenses/suppliers");
      return res.data.data as Supplier[];
    },
  });

  const createCategory = useMutation({
    mutationFn: async (name: string) => {
      const res = await axios.post("/api/expenses/categories", { name });
      return res.data.data as ExpenseCategory;
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["expenses", "categories"] }),
  });

  const createSupplier = useMutation({
    mutationFn: async (name: string) => {
      const res = await axios.post("/api/expenses/suppliers", { name });
      return res.data.data as Supplier;
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["expenses", "suppliers"] }),
  });

  return {
    categories: categories.data ?? [],
    suppliers: suppliers.data ?? [],
    isLoading: categories.isLoading || suppliers.isLoading,
    createCategory,
    createSupplier,
  };
}

/**
 * Uploads a receipt straight to S3 and returns the key to store.
 *
 * Two steps rather than posting the file through the API: the device PUTs
 * to a presigned URL, so a phone photo never passes through the server.
 * The key is what the expense holds — the file is private and read back
 * through a short-lived signed URL.
 */
export function useUploadReceipt() {
  const axios = useAxiosAuth();

  return useMutation({
    mutationFn: async (file: {
      uri: string;
      name: string;
      type: string;
    }): Promise<string> => {
      const res = await axios.post("/api/expenses/receipt-upload-url", {
        fileName: file.name,
        contentType: file.type,
      });
      const { key, uploadUrl } = res.data.data as {
        key: string;
        uploadUrl: string;
      };

      // The file is read off the device and PUT as a blob. Plain fetch,
      // not the authed axios instance: this goes to S3, and an
      // Authorization header would break the presigned signature.
      const body = await fetch(file.uri).then((r) => r.blob());
      const put = await fetch(uploadUrl, {
        method: "PUT",
        body,
        headers: { "Content-Type": file.type },
      });
      if (!put.ok) throw new Error("Could not upload that receipt");

      return key;
    },
  });
}
