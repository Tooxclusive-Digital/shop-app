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

  it("falls back to '?' when there's no name or email to take an initial from", async () => {
    // The row shows the display name (admin #96), which falls back to the
    // contact's first then last name, then the email: all of them empty.
    const customer = {
      ...baseCustomer,
      displayName: null,
      firstName: null,
      lastName: null,
      email: "",
    };
    const { getByText } = await render(
      <CustomerRow customer={customer} onPress={() => {}} />,
    );
    expect(getByText("?")).toBeTruthy();
  });
});
