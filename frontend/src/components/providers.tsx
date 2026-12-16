"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { Toaster } from "sonner";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster
        position="top-center"
        closeButton
        toastOptions={{
          style: {
            borderRadius: "999px",
            background: "#0B0F0E",
            color: "#F6F4EE",
            border: "1px solid rgba(246,244,238,0.15)",
            padding: "10px 18px",
          },
        }}
      />
    </QueryClientProvider>
  );
}
