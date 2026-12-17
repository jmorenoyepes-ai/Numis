import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

/*
 * Profile photo (RF-SET-02): picked from the gallery and copied into the app's documents, so it
 * stays when the original is deleted and works without internet. It lives only on this phone;
 * syncing it between phones is Fase 6.
 *
 * expo-image-picker and expo-file-system are native. An APK built before they were added
 * doesn't have them, so they are loaded only when their native modules exist; otherwise
 * `photoAvailable()` is false and the screen keeps the initials.
 */

type ImagePicker = typeof import('expo-image-picker');
type FileSystem = typeof import('expo-file-system');

export function photoAvailable(): boolean {
  if (Platform.OS === 'web') return false;
  return requireOptionalNativeModule('ExponentImagePicker') !== null && requireOptionalNativeModule('FileSystem') !== null;
}

function modules(): { picker: ImagePicker; fs: FileSystem } | null {
  if (!photoAvailable()) return null;
  /* eslint-disable @typescript-eslint/no-require-imports -- loaded only when the native modules exist */
  return {
    picker: require('expo-image-picker') as ImagePicker,
    fs: require('expo-file-system') as FileSystem,
  };
  /* eslint-enable @typescript-eslint/no-require-imports */
}

/**
 * Opens the gallery with a square crop and saves the chosen photo. Returns its new uri, or null
 * if the user cancelled or the phone can't do it. `previous` is deleted once the new one is saved.
 */
export async function pickProfilePhoto(userId: string, previous: string | null): Promise<string | null> {
  const m = modules();
  if (!m) return null;
  const result = await m.picker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.7,
  });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;

  // A new name each time, so the image cache never shows the old photo.
  const saved = new m.fs.File(m.fs.Paths.document, `perfil-${userId}-${Date.now()}.jpg`);
  new m.fs.File(asset.uri).copy(saved);
  deleteProfilePhoto(previous);
  return saved.uri;
}

export function deleteProfilePhoto(uri: string | null): void {
  const m = modules();
  if (!m || !uri) return;
  try {
    const file = new m.fs.File(uri);
    if (file.exists) file.delete();
  } catch {
    // Already gone: nothing to do.
  }
}

/** Uploads the photo to a signed Storage URL (sync step, RF-SET-02). Throws if it can't. */
export async function uploadProfilePhoto(uri: string, url: string): Promise<void> {
  const m = modules();
  if (!m) throw new Error('Este celular no puede subir la foto');
  const result = await new m.fs.File(uri).upload(url, { httpMethod: 'PUT', headers: { 'content-type': 'image/jpeg' } });
  if (result.status < 200 || result.status >= 300) throw new Error(`Subida de la foto: HTTP ${result.status}`);
}

/** Downloads the photo another phone set and returns its local uri (sync step, RF-SET-02). */
export async function downloadProfilePhoto(url: string, userId: string): Promise<string> {
  const m = modules();
  if (!m) throw new Error('Este celular no puede guardar la foto');
  const file = await m.fs.File.downloadFileAsync(url, new m.fs.File(m.fs.Paths.document, `perfil-${userId}-${Date.now()}.jpg`));
  return file.uri;
}
