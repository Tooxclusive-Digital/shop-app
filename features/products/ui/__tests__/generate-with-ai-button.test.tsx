import { render, fireEvent } from "@testing-library/react-native";
import { GenerateWithAiButton } from "../generate-with-ai-button";

const mockAccess = { hasAccess: true };
jest.mock("@/features/subscriptions/hooks/use-plan-feature", () => ({
  usePlanFeature: () => mockAccess,
}));

// The button now draws the AI Assistant's mark (react-native-svg) in
// place of the old zap icon and spinner, in both states.
describe("GenerateWithAiButton", () => {
  it("shows the label and generates on press", async () => {
    const onGenerate = jest.fn();
    const { getByText } = await render(
      <GenerateWithAiButton onGenerate={onGenerate} />,
    );
    fireEvent.press(getByText("Generate with AI"));
    expect(onGenerate).toHaveBeenCalledTimes(1);
  });

  it("says it's generating, with the mark thinking, and can't be pressed", async () => {
    const onGenerate = jest.fn();
    const { getByText } = await render(
      <GenerateWithAiButton onGenerate={onGenerate} isGenerating />,
    );
    fireEvent.press(getByText("Generating…"));
    expect(onGenerate).not.toHaveBeenCalled();
  });
});
