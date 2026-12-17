import { usePrivacySettings } from '@/features/pocketMode/hooks';

export interface PrivacyState {
  hidden: boolean;
  toggle: () => void;
  setHidden: (hidden: boolean) => void;
}

/**
 * Global privacy state ("el ojito") backed by L's persisted usePrivacySettings()
 * so Inicio and Ajustes › Seguridad stay in sync across the entire app (RF-SET-04).
 */
export function usePrivacy(): PrivacyState;
export function usePrivacy<T>(selector: (state: PrivacyState) => T): T;
export function usePrivacy<T>(selector?: (state: PrivacyState) => T): PrivacyState | T {
  const { hideAmounts, setHideAmounts } = usePrivacySettings();
  const hidden = hideAmounts ?? false;
  const state: PrivacyState = {
    hidden,
    toggle: () => setHideAmounts(!hidden),
    setHidden: setHideAmounts,
  };
  return selector ? selector(state) : state;
}
