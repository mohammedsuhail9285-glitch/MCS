"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useMe } from "./useAuth";
import type { Cart } from "@/types";

export function useCart() {
  const { data: user } = useMe();
  return useQuery<Cart>({
    queryKey: ["cart"],
    queryFn: () => api<Cart>("/cart"),
    enabled: Boolean(user),
    staleTime: 15_000,
  });
}

function useCartMutation<TVariables>(
  fn: (variables: TVariables) => Promise<Cart>,
  successMessage?: string,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (cart) => {
      queryClient.setQueryData(["cart"], cart);
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
    ...(successMessage ? { meta: { successMessage } } : {}),
  });
}

export function useAddToCart() {
  return useCartMutation(
    (input: { variantId: string; quantity: number }) =>
      api<Cart>("/cart/items", { method: "POST", body: JSON.stringify(input) }),
  );
}

export function useUpdateCartItem() {
  return useCartMutation(
    (input: { itemId: string; quantity: number }) =>
      api<Cart>(`/cart/items/${input.itemId}`, {
        method: "PATCH",
        body: JSON.stringify({ quantity: input.quantity }),
      }),
  );
}

export function useRemoveCartItem() {
  return useCartMutation((itemId: string) =>
    api<Cart>(`/cart/items/${itemId}`, { method: "DELETE" }),
  );
}

export function useClearCart() {
  return useCartMutation(() => api<Cart>("/cart", { method: "DELETE" }));
}
