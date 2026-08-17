import { render } from "@testing-library/react-native";
import { CustomerRow } from "../customer-row";
import type { AdminCustomerRow } from "../../types/admin-customer.type";

const baseCustomer: AdminCustomerRow = {
  id: "1",
  email: "jane@example.com",
  firstName: "Jane",
  lastName: "Doe",
  createdAt: "2026-01-15T10:00:00+00",
};

describe("CustomerRow", () => {
  it("renders normally with a valid createdAt", async () => {
    const { getByText } = await render(
      <CustomerRow customer={baseCustomer} onPress={() => {}} />,
    );
    expect(getByText("Jane Doe")).toBeTruthy();
  });

  it("does not crash when createdAt is null/missing (regression)", async () => {
    // The row previously called normalizeDate(customer.createdAt) before
    // checking whether createdAt existed, so a customer with no createdAt
    // threw on String.prototype.replace and blanked the whole list.
    const customer = { ...baseCustomer, createdAt: null as unknown as string };
    const { getByText } = await render(
      <CustomerRow customer={customer} onPress={() => {}} />,
    );
    expect(getByText("Jane Doe")).toBeTruthy();
    expect(getByText(/—/)).toBeTruthy();
  });

  it("falls back to '?' when both firstName and email are missing an initial", async () => {
    const customer = {
      ...baseCustomer,
      firstName: null,
      email: "",
    };
    const { getByText } = await render(
      <CustomerRow customer={customer} onPress={() => {}} />,
    );
    expect(getByText("?")).toBeTruthy();
  });
});
