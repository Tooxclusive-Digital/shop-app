import { render, fireEvent } from "@testing-library/react-native";
import { Toggle } from "../toggle";

describe("Toggle", () => {
  it("reflects the value prop", async () => {
    const { getByRole } = await render(
      <Toggle value onValueChange={() => {}} />,
    );
    expect(getByRole("switch").props.value).toBe(true);
  });

  it("calls onValueChange with the new value when toggled", async () => {
    const onValueChange = jest.fn();
    const { getByRole } = await render(
      <Toggle value={false} onValueChange={onValueChange} />,
    );

    fireEvent(getByRole("switch"), "valueChange", true);

    expect(onValueChange).toHaveBeenCalledWith(true);
  });

  it("uses the default track colors when none are passed", async () => {
    // RN's native Switch flattens {false, true} trackColor into
    // tintColor (off) / onTintColor (on) host props.
    const { getByRole } = await render(
      <Toggle value onValueChange={() => {}} />,
    );
    const { tintColor, onTintColor } = getByRole("switch").props;
    expect(typeof tintColor).toBe("string");
    expect(typeof onTintColor).toBe("string");
  });

  it("respects a custom trackColor override", async () => {
    const customTrackColor = { false: "#000000", true: "#ffffff" };
    const { getByRole } = await render(
      <Toggle value onValueChange={() => {}} trackColor={customTrackColor} />,
    );
    const { tintColor, onTintColor } = getByRole("switch").props;
    expect(tintColor).toBe(customTrackColor.false);
    expect(onTintColor).toBe(customTrackColor.true);
  });

  it("passes through the disabled prop", async () => {
    const { getByRole } = await render(
      <Toggle value onValueChange={() => {}} disabled />,
    );
    expect(getByRole("switch").props.disabled).toBe(true);
  });
});
