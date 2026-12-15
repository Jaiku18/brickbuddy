"use client";

import { useEffect, useSyncExternalStore } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { Inventory } from "@/lib/bricks/build";

interface InventoryState {
  items: Inventory;
  /** Plan builds with the user's own brick sizes. */
  useStock: boolean;
  /** Swap colors the user lacks for ones they have. */
  swapColors: boolean;
  /** Whether the user has opened My bricks yet (the "New" hint shows until then). */
  seenMyBricks: boolean;
  setCount: (key: string, count: number) => void;
  add: (inv: Inventory) => void;
  replace: (inv: Inventory) => void;
  clear: () => void;
  setUseStock: (on: boolean) => void;
  setSwapColors: (on: boolean) => void;
  markSeen: () => void;
}

/** The user's bricks, saved in this browser so they're there next visit. */
export const useInventory = create<InventoryState>()(
  persist(
    (set) => ({
      items: {},
      useStock: true,
      swapColors: true,
      seenMyBricks: false,
      setCount: (key, count) =>
        set((s) => {
          const items = { ...s.items };
          if (count > 0) items[key] = Math.min(9999, Math.round(count));
          else delete items[key];
          return { items };
        }),
      add: (inv) =>
        set((s) => {
          const items = { ...s.items };
          for (const [k, n] of Object.entries(inv)) if (n > 0) items[k] = Math.min(9999, (items[k] ?? 0) + n);
          return { items };
        }),
      replace: (inv) => set({ items: { ...inv } }),
      clear: () => set({ items: {} }),
      setUseStock: (useStock) => set({ useStock }),
      setSwapColors: (swapColors) => set({ swapColors }),
      markSeen: () => set({ seenMyBricks: true }),
    }),
    {
      name: "brickbuddy-inventory",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
    },
  ),
);

const noop = () => () => {};

/** Loads the saved inventory after the first render, so server and browser render the same. */
export function useInventoryReady() {
  // On the server there's no localStorage, so the persist API isn't attached.
  const api = useInventory.persist as typeof useInventory.persist | undefined;
  const ready = useSyncExternalStore(
    api ? (onChange) => api.onFinishHydration(onChange) : noop,
    () => api?.hasHydrated() ?? false,
    () => false,
  );
  useEffect(() => {
    if (api && !api.hasHydrated()) void api.rehydrate();
  }, [api]);
  return ready;
}

/** Whether the My bricks panel is open. Anything can open it: the top bar, the welcome screen, a model. */
export const useMyBricksPanel = create<{ open: boolean; setOpen: (open: boolean) => void }>()((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}));
