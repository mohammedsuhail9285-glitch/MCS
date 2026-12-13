"use client";

import { create } from "zustand";

interface UIState {
  cartOpen: boolean;
  mobileNavOpen: boolean;
  searchOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  setMobileNav: (open: boolean) => void;
  setSearch: (open: boolean) => void;
  closeAll: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  cartOpen: false,
  mobileNavOpen: false,
  searchOpen: false,
  openCart: () => set({ cartOpen: true, mobileNavOpen: false, searchOpen: false }),
  closeCart: () => set({ cartOpen: false }),
  setMobileNav: (open) => set({ mobileNavOpen: open, searchOpen: false }),
  setSearch: (open) => set({ searchOpen: open, mobileNavOpen: false }),
  closeAll: () => set({ cartOpen: false, mobileNavOpen: false, searchOpen: false }),
}));
