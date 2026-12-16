"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useMe } from "./useAuth";
import type { WishlistItem } from "@/types";

interface WishlistResponse {
  id: string;
  items: WishlistItem[];
}

export function useWishlist() {
  const { data: user } = useMe();
  return useQuery<WishlistResponse>({
    queryKey: ["wishlist"],
    queryFn: () => api<WishlistResponse>("/wishlist"),
    enabled: Boolean(user),
    staleTime: 30_000,
  });
}

export function useWishlistMutations() {
  const queryClient = useQueryClient();

  const add = useMutation({
    mutationFn: (productId: string) =>
      api<WishlistResponse>("/wishlist/items", {
        method: "POST",
        body: JSON.stringify({ productId }),
      }),
    onSuccess: (data) => queryClient.setQueryData(["wishlist"], data),
  });

  const remove = useMutation({
    mutationFn: (productId: string) =>
      api<WishlistResponse>(`/wishlist/items/${productId}`, { method: "DELETE" }),
    onSuccess: (data) => queryClient.setQueryData(["wishlist"], data),
  });

  return { add, remove };
}
