import { useState } from "react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

export type GenerateProductContentInput = {
  storeId: string;
  name: string;
  description?: string;
  categoryNames?: string[];
};

export type GeneratedProductContent = {
  description: string;
  details: string;
  howItFeelsAndLooks: string;
  whyYouWillLoveIt: string;
};

export function useGenerateProductContent() {
  const axios = useAxiosAuth();
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = async (
    input: GenerateProductContentInput,
  ): Promise<GeneratedProductContent | null> => {
    setIsGenerating(true);
    setError(null);
    try {
      const res = await axios.post(
        "/api/catalog/products/generate-content",
        input,
      );
      return res.data.data as GeneratedProductContent;
    } catch (e) {
      setError(getApiErrorMessage(e) ?? "Failed to generate product content");
      return null;
    } finally {
      setIsGenerating(false);
    }
  };

  return { generate, isGenerating, error };
}
