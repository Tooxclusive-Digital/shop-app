import { useState } from "react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

export type GenerateSeoInput = {
  entityType: "product";
  storeId: string;
  name: string;
  description?: string;
  categoryNames?: string[];
};

export type GeneratedSeo = {
  seoTitle: string;
  seoDescription: string;
};

export function useGenerateSeo() {
  const axios = useAxiosAuth();
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = async (
    input: GenerateSeoInput,
  ): Promise<GeneratedSeo | null> => {
    setIsGenerating(true);
    setError(null);
    try {
      const res = await axios.post("/api/admin/seo/generate", input);
      return res.data.data as GeneratedSeo;
    } catch (e) {
      setError(getApiErrorMessage(e) ?? "Failed to generate SEO copy");
      return null;
    } finally {
      setIsGenerating(false);
    }
  };

  return { generate, isGenerating, error };
}
