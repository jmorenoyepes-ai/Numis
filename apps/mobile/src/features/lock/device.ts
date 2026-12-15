import * as LocalAuthentication from 'expo-local-authentication';
import type { DeviceAuth } from './controller';

/** Huella/rostro with the phone PIN/patrón as fallback; Numis has no PIN of its own (docs/08). */
export const deviceAuth: DeviceAuth = {
  async hasDeviceLock() {
    return (await LocalAuthentication.getEnrolledLevelAsync()) !== LocalAuthentication.SecurityLevel.NONE;
  },
  async authenticate() {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Desbloquea Numis',
      cancelLabel: 'Cancelar',
      fallbackLabel: 'Usar el PIN del celular',
      disableDeviceFallback: false,
    });
    return result.success;
  },
};
