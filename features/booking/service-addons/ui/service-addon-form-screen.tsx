import { useState } from "react";
import { router } from "expo-router";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { FormScreen, TextField } from "@/shared/ui/form-screen";
import { SwitchRow } from "@/shared/ui/switch-row";
import {
  useCreateServiceAddon,
  useServiceAddons,
  useUpdateServiceAddon,
} from "../hooks/use-service-addons";
import type { ServiceAddon } from "../types/service-addon.type";

/** Add or edit a service add-on, on its own page (it was a sheet). */
export function ServiceAddonFormScreen({ addonId }: { addonId?: string }) {
  const { data: addons = [], isLoading } = useServiceAddons();
  const addon = addonId ? addons.find((a) => a.id === addonId) : null;
  if (addonId && (isLoading || !addon)) {
    return (
      <FormScreen
        title="Add-on"
        submitLabel="Save changes"
        onSubmit={() => {}}
        loading={isLoading}
        missing="This add-on was removed."
      />
    );
  }
  return <AddonForm key={addon?.id ?? "new"} addon={addon ?? null} />;
}

function AddonForm({ addon }: { addon: ServiceAddon | null }) {
  const { activeStoreId, activeStoreCurrency } = useStoreScope();
  const create = useCreateServiceAddon();
  const update = useUpdateServiceAddon(addon?.id ?? "");
  const [name, setName] = useState(addon?.name ?? "");
  const [description, setDescription] = useState(addon?.description ?? "");
  // priceMinor is in kobo here, as the add-on sheet treated it.
  const [price, setPrice] = useState(
    addon ? (addon.priceMinor / 100).toString() : "",
  );
  const [sortOrder, setSortOrder] = useState(
    addon?.sortOrder != null ? String(addon.sortOrder) : "",
  );
  const [isActive, setIsActive] = useState(addon?.isActive ?? true);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    if (!name.trim()) return setError("Enter a name");
    const value = parseFloat(price);
    if (!price.trim() || Number.isNaN(value) || value < 0) {
      return setError("Enter a price of 0 or more");
    }
    setError(null);
    const body = {
      name: name.trim(),
      description: description.trim() || undefined,
      priceMinor: Math.round(value * 100),
      sortOrder: sortOrder.trim() ? parseInt(sortOrder, 10) : undefined,
      isActive,
    };
    try {
      if (addon) await update.mutateAsync(body);
      else await create.mutateAsync({ storeId: activeStoreId ?? "", ...body });
      router.back();
    } catch (e) {
      setError(getApiErrorMessage(e) ?? "That didn't save. Try again.");
    }
  };

  return (
    <FormScreen
      title={addon ? "Add-on" : "New add-on"}
      submitLabel={addon ? "Save changes" : "Add add-on"}
      onSubmit={save}
      submitting={create.isPending || update.isPending}
      error={error}
    >
      <TextField
        label="Name"
        value={name}
        onChangeText={setName}
        placeholder="e.g. Deep conditioning"
        autoCapitalize="words"
      />
      <TextField
        label="Description (optional)"
        value={description}
        onChangeText={setDescription}
        placeholder="What it adds to the service"
        multiline
      />
      <TextField
        label={`Price (${activeStoreCurrency ?? ""})`}
        value={price}
        onChangeText={setPrice}
        placeholder="0.00"
        keyboardType="decimal-pad"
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
        hint={isActive ? "Customers can add it when booking." : "Hidden when booking."}
        value={isActive}
        onValueChange={setIsActive}
        last
      />
    </FormScreen>
  );
}
