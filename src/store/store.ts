import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { seedData } from '@/model/seed';
import type { Data, Id, Trip } from '@/model/types';

import { storage } from './storage';

interface Store extends Data {
  /** Applies a pure change from `src/model` to everything stored. */
  update: (change: (data: Data) => Data) => void;
  updateTrip: (id: Id, change: (trip: Trip) => Trip) => void;
}

const pick = ({ questions, groups, items, trips }: Data): Data => ({ questions, groups, items, trips });

export const useStore = create<Store>()(
  persist<Store, [], [], Data>(
    (set) => ({
      ...seedData(),
      update: (change) => set((s) => change(pick(s))),
      updateTrip: (id, change) =>
        set((s) => (s.trips[id] ? { trips: { ...s.trips, [id]: change(s.trips[id]) } } : {})),
    }),
    {
      name: 'forget-not',
      version: 1,
      storage: createJSONStorage(() => storage),
      partialize: pick,
    },
  ),
);

export const getData = (): Data => pick(useStore.getState());

/** True once the saved data has been loaded from the phone's storage. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    (onChange) => useStore.persist.onFinishHydration(onChange),
    () => useStore.persist.hasHydrated(),
  );
}
