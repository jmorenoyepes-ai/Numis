import { requireOptionalNativeModule } from 'expo';
import { Platform, TurboModuleRegistry } from 'react-native';
import type { WidgetState } from '@/features/shortcuts/service';

/*
 * The app ↔ widget link. react-native-android-widget is native and only exists in an Android
 * APK built with it (never Expo Go, never iPhone), and importing it without its module throws.
 * So everything here checks `widgetSupported()` first and loads the library lazily.
 *
 * The widget is drawn outside the app (when it's added or resized, the app may be closed), so
 * the last state is also saved as a small JSON file the widget task can read without SQLite.
 */

type WidgetLib = typeof import('react-native-android-widget');
type FileSystem = typeof import('expo-file-system');
/* eslint-disable @typescript-eslint/no-require-imports -- loaded only when the native modules exist */
const widgetLib = () => require('react-native-android-widget') as WidgetLib;
const fileSystem = () => (requireOptionalNativeModule('FileSystem') ? (require('expo-file-system') as FileSystem) : null);
/* eslint-enable @typescript-eslint/no-require-imports */

const STATE_FILE = 'widget-state.json';

export function widgetSupported(): boolean {
  return Platform.OS === 'android' && TurboModuleRegistry.get('AndroidWidget') !== null;
}

function stateFile() {
  const fs = fileSystem();
  return fs ? new fs.File(fs.Paths.document, STATE_FILE) : null;
}

/** Last state the app published, or null (widget added before opening the app). */
export function readSavedWidgetState(): WidgetState | null {
  try {
    const file = stateFile();
    if (!file?.exists) return null;
    return JSON.parse(file.textSync()) as WidgetState;
  } catch {
    return null;
  }
}

/** Saves the state and redraws every Numis widget on the home screen. */
export async function publishWidgetState(state: WidgetState): Promise<void> {
  if (!widgetSupported()) return;
  try {
    stateFile()?.write(JSON.stringify(state));
    const { renderRegistroWidget, WIDGET_NAME } = await import('./RegistroWidget');
    await widgetLib().requestWidgetUpdate({ widgetName: WIDGET_NAME, renderWidget: () => renderRegistroWidget(state) });
  } catch {
    // The app keeps working without the widget.
  }
}

/** Registers the task that draws the widget when Android asks (added, resized). Call it in the entry file. */
export function registerWidget(): void {
  if (!widgetSupported()) return;
  const { registerWidgetTaskHandler } = widgetLib();
  registerWidgetTaskHandler(async ({ widgetAction, renderWidget }) => {
    if (widgetAction === 'WIDGET_DELETED' || widgetAction === 'WIDGET_CLICK') return;
    const { renderRegistroWidget } = await import('./RegistroWidget');
    const { widgetState } = await import('@/features/shortcuts/service');
    // Before the app opened once there are no favorites yet: only Gasto and Ingreso.
    renderWidget(renderRegistroWidget(readSavedWidgetState() ?? widgetState([])));
  });
}
