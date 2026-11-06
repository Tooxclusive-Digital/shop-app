import { useState } from "react";
import { router } from "expo-router";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { FormScreen, TextField } from "@/shared/ui/form-screen";
import { SwitchRow } from "@/shared/ui/switch-row";
import {
  useCreateServiceCategory,
  useServiceCategories,
  useUpdateServiceCategory,
} from "../hooks/use-service-categories";
import type { ServiceCategory } from "../types/service-category.type";

/** Add or edit a service category, on its own page (it was a sheet). */
export function ServiceCategoryFormScreen({
  categoryId,
}: {
  categoryId?: string;
}) {
  const { data: categories = [], isLoading } = useServiceCategories();
  const category = categoryId
    ? categories.find((c) => c.id === categoryId)
    : null;
  if (categoryId && (isLoading || !category)) {
    return (
      <FormScreen
        title="Category"
        submitLabel="Save changes"
        onSubmit={() => {}}
        loading={isLoading}
        missing="This category was removed."
      />
    );
  }
  return (
    <CategoryForm key={category?.id ?? "new"} category={category ?? null} />
  );
}

function CategoryForm({ category }: { category: ServiceCategory | null }) {
  const { activeStoreId } = useStoreScope();
  const create = useCreateServiceCategory();
  const update = useUpdateServiceCategory(category?.id ?? "");
  const [name, setName] = useState(category?.name ?? "");
  const [description, setDescription] = useState(category?.description ?? "");
  const [sortOrder, setSortOrder] = useState(
    category?.sortOrder != null ? String(category.sortOrder) : "",
  );
  const [isActive, setIsActive] = useState(category?.isActive ?? true);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    if (!name.trim()) return setError("Enter a name");
    if (!category && !activeStoreId) return setError("Pick a store first");
    setError(null);
    const body = {
      name: name.trim(),
      description: description.trim() || undefined,
      sortOrder: sortOrder.trim() ? Number(sortOrder) : undefined,
      isActive,
    };
    try {
      if (category) await update.mutateAsync(body);
      else await create.mutateAsync({ ...body, storeId: activeStoreId! });
      router.back();
    } catch (e) {
      setError(getApiErrorMessage(e) ?? "That didn't save. Try again.");
    }
  };

  return (
    <FormScreen
      title={category ? "Category" : "New category"}
      submitLabel={category ? "Save changes" : "Add category"}
      onSubmit={save}
      submitting={create.isPending || update.isPending}
      error={error}
    >
      <TextField
        label="Name"
        value={name}
        onChangeText={setName}
        placeholder="e.g. Hair services"
        autoCapitalize="words"
      />
      <TextField
        label="Description (optional)"
        value={description}
        onChangeText={setDescription}
        placeholder="What's in this category"
        multiline
      />
      <TextField
        label="Position in the list (optional)"
        value={sortOrder}
        onChangeText={setSortOrder}
        placeholder="e.g. 1"
        keyboardType="number-pad"
      />
      <SwitchRow
        label="Active"
        hint={isActive ? "Shown when booking." : "Hidden when booking."}
        value={isActive}
        onValueChange={setIsActive}
        last
      />
    </FormScreen>
  );
}
