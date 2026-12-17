import { requireOptionalNativeModule } from 'expo';
import { Share } from 'react-native';

/*
 * Saves a text file in the app's cache and opens the system share sheet (Drive, WhatsApp,
 * correo, Archivos). expo-sharing and expo-file-system are native: Expo Go has both, an older
 * APK may not. Without them the text itself is shared, so exporting never fails.
 */

type FileSystem = typeof import('expo-file-system');
type Sharing = typeof import('expo-sharing');
/* eslint-disable @typescript-eslint/no-require-imports -- loaded only when the native modules exist */
const fileSystem = () => (requireOptionalNativeModule('FileSystem') ? (require('expo-file-system') as FileSystem) : null);
const sharing = () => (requireOptionalNativeModule('ExpoSharing') ? (require('expo-sharing') as Sharing) : null);
/* eslint-enable @typescript-eslint/no-require-imports */

export type ShareResult = 'file' | 'text';

export async function shareTextFile(fileName: string, content: string, mimeType: string): Promise<ShareResult> {
  const fs = fileSystem();
  const share = sharing();
  if (fs && share && (await share.isAvailableAsync())) {
    const file = new fs.File(fs.Paths.cache, fileName);
    if (file.exists) file.delete();
    file.create();
    file.write(content);
    await share.shareAsync(file.uri, { mimeType, dialogTitle: fileName, UTI: 'public.comma-separated-values-text' });
    return 'file';
  }
  await Share.share({ title: fileName, message: content });
  return 'text';
}
