import { create } from 'zustand';

import { SUGGESTED_CATEGORIES } from '@/repos/setup';

interface OnboardingDraftState {
  selectedKeys: string[];
  toggleKey: (key: string) => void;
  reset: () => void;
}

const ALL_KEYS = SUGGESTED_CATEGORIES.map((c) => c.key);

export const useOnboardingDraft = create<OnboardingDraftState>()((set) => ({
  selectedKeys: ALL_KEYS,
  toggleKey: (key) =>
    set((state) => ({
      selectedKeys: state.selectedKeys.includes(key)
        ? state.selectedKeys.filter((k) => k !== key)
        : [...state.selectedKeys, key],
    })),
  reset: () => set({ selectedKeys: ALL_KEYS }),
}));
