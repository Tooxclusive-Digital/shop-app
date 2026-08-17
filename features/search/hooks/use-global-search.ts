/* eslint-disable react-hooks/set-state-in-effect -- fetch kickoff (abort +
   loading flag) tied to a debounced value, mirrors admin's
   use-global-search.ts; not expressible as derived render state. */
import { useState, useEffect, useRef } from "react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useDebounceValue } from "@/shared/hooks/use-debounce";

export type SearchScope = "all" | "orders" | "invoices" | "quotes" | "customers";

export interface SearchResult {
  id: string;
  number: string | null;
  customer: string | null;
  status: string | null;
  email?: string | null;
}

export interface SearchResults {
  orders: SearchResult[];
  invoices: SearchResult[];
  quotes: SearchResult[];
  customers: SearchResult[];
}

const EMPTY: SearchResults = { orders: [], invoices: [], quotes: [], customers: [] };

/** Mirrors admin's useGlobalSearch (admin/src/features/admin-nav/hooks/use-global-search.ts)
 * against the same `/api/search` endpoint, so mobile and web search behave identically. */
export function useGlobalSearch() {
  const axios = useAxiosAuth();

  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<SearchScope>("all");
  const [results, setResults] = useState<SearchResults>(EMPTY);
  const [isLoading, setIsLoading] = useState(false);

  const debouncedQuery = useDebounceValue(query, 300);
  const abortRef = useRef<AbortController | null>(null);

  const queryTooShort = !debouncedQuery || debouncedQuery.trim().length < 2;

  useEffect(() => {
    if (queryTooShort) return;

    abortRef.current?.abort();
    abortRef.current = new AbortController();
    setIsLoading(true);

    axios
      .get("/api/search", {
        params: { q: debouncedQuery.trim(), type: scope },
        signal: abortRef.current.signal,
      })
      .then((res) => {
        setResults(res.data.data ?? EMPTY);
      })
      .catch((error) => {
        if (error?.name !== "CanceledError" && error?.code !== "ERR_CANCELED") {
          setResults(EMPTY);
        }
      })
      .finally(() => {
        setIsLoading(false);
      });

    return () => {
      abortRef.current?.abort();
    };
  }, [axios, debouncedQuery, scope, queryTooShort]);

  const effectiveResults = queryTooShort ? EMPTY : results;

  const clear = () => {
    abortRef.current?.abort();
    setQuery("");
    setResults(EMPTY);
  };

  const totalResults =
    effectiveResults.orders.length +
    effectiveResults.invoices.length +
    effectiveResults.quotes.length +
    effectiveResults.customers.length;

  return {
    query,
    setQuery,
    scope,
    setScope,
    results: effectiveResults,
    isLoading,
    clear,
    totalResults,
    debouncedQuery,
  };
}
