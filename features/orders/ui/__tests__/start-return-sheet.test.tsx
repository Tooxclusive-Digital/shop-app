import { fireEvent, render, screen } from "@testing-library/react-native";
import { StartReturnSheet } from "../start-return-sheet";
import type { OrderItem } from "../../types/order.type";

const mockMutate = jest.fn();

jest.mock("../../hooks/use-returns", () => ({
  useRequestReturn: () => ({ mutate: mockMutate, isPending: false }),
}));

jest.mock("@/shared/hooks/use-format-money", () => ({
  useFormatMoney: () => ({ money: (v: unknown) => `₦${v}` }),
}));

const line = (o: Partial<OrderItem>): OrderItem => ({
  id: "x",
  orderId: "o1",
  name: "Item",
  quantity: 1,
  unitPrice: 1000,
  lineTotal: 1000,
  ...o,
});

const items: OrderItem[] = [
  line({ id: "a", name: "Dress", quantity: 3, returnedQuantity: 1 }),
  line({ id: "b", name: "Scarf", quantity: 1, returnedQuantity: 1 }),
  line({ id: "c", name: "Gift wrap", quantity: 1, isCustom: true }),
];

describe("StartReturnSheet", () => {
  beforeEach(() => mockMutate.mockClear());

  it("lists only lines with something left to return", async () => {
    await render(
      <StartReturnSheet open onClose={jest.fn()} orderId="o1" items={items} />,
    );
    expect(screen.getByText("Dress")).toBeTruthy();
    expect(screen.getByText(/2 of 3 returnable/)).toBeTruthy();
    // Fully returned, and a custom line: not returnable.
    expect(screen.queryByText("Scarf")).toBeNull();
    expect(screen.queryByText("Gift wrap")).toBeNull();
  });

  it("asks for a reason before starting the return", async () => {
    await render(
      <StartReturnSheet open onClose={jest.fn()} orderId="o1" items={items} />,
    );
    await fireEvent.press(screen.getByText("Dress"));
    await fireEvent.press(screen.getByText("Start return"));
    expect(screen.getByText("A reason is required")).toBeTruthy();
    expect(mockMutate).not.toHaveBeenCalled();
  });

  it("requests the picked lines, capped at what's returnable", async () => {
    await render(
      <StartReturnSheet open onClose={jest.fn()} orderId="o1" items={items} />,
    );
    await fireEvent.press(screen.getByText("Dress"));
    // Three taps up from 1: capped at the 2 still returnable.
    const plus = screen.getByTestId("return-qty-plus-a");
    await fireEvent.press(plus);
    await fireEvent.press(plus);
    await fireEvent.press(plus);
    await fireEvent.changeText(
      screen.getByPlaceholderText(/Customer changed their mind/),
      "Wrong size",
    );
    await fireEvent.press(screen.getByText("Start return"));

    expect(mockMutate).toHaveBeenCalledWith(
      {
        orderId: "o1",
        input: {
          items: [{ orderItemId: "a", quantity: 2, reason: undefined }],
          reason: "Wrong size",
          note: undefined,
        },
      },
      expect.any(Object),
    );
  });
});
