"use client";

import { create } from "zustand";

interface UIState {
  cartOpen: boolean;
  mobileNavOpen: boolean;
  searchOpen: boolean;
  conciergeOpen: boolean;
  conciergeProductSlug: string | null;
  conciergeInitialPrompt: string | null;
  openCart: () => void;
  closeCart: () => void;
  setMobileNav: (open: boolean) => void;
  setSearch: (open: boolean) => void;
  openConcierge: (opts?: { productSlug?: string; prompt?: string }) => void;
  closeConcierge: () => void;
  closeAll: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  cartOpen: false,
  mobileNavOpen: false,
  searchOpen: false,
  conciergeOpen: false,
  conciergeProductSlug: null,
  conciergeInitialPrompt: null,
  openCart: () => set({ cartOpen: true, mobileNavOpen: false, searchOpen: false, conciergeOpen: false }),
  closeCart: () => set({ cartOpen: false }),
  setMobileNav: (open) => set({ mobileNavOpen: open, searchOpen: false, conciergeOpen: false }),
  setSearch: (open) => set({ searchOpen: open, mobileNavOpen: false, conciergeOpen: false }),
  openConcierge: (opts) =>
    set({
      conciergeOpen: true,
      conciergeProductSlug: opts?.productSlug ?? null,
      conciergeInitialPrompt: opts?.prompt ?? null,
      cartOpen: false,
      mobileNavOpen: false,
      searchOpen: false,
    }),
  closeConcierge: () => set({ conciergeOpen: false }),
  closeAll: () =>
    set({ cartOpen: false, mobileNavOpen: false, searchOpen: false, conciergeOpen: false }),
}));
