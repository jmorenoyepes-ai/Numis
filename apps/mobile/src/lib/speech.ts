import { requireOptionalNativeModule } from 'expo';

/*
 * Speech to text for "registro por voz" (HU-80). expo-speech-recognition is native: it exists
 * in the APK (and an iOS build), never in Expo Go. Without it the voice screen falls back to
 * a text field, where the keyboard's microphone (Gboard / iPhone dictation) does the same job.
 */

type SpeechLib = typeof import('expo-speech-recognition');
/* eslint-disable @typescript-eslint/no-require-imports -- loaded only when the native module exists */
const speechLib = () =>
  requireOptionalNativeModule('ExpoSpeechRecognition') ? (require('expo-speech-recognition') as SpeechLib) : null;
/* eslint-enable @typescript-eslint/no-require-imports */

export function speechSupported(): boolean {
  try {
    return speechLib()?.ExpoSpeechRecognitionModule.isRecognitionAvailable() ?? false;
  } catch {
    return false;
  }
}

export type ListenResult =
  | { status: 'heard'; text: string }
  | { status: 'nothing' } // silence or not understood
  | { status: 'denied' } // no microphone permission
  | { status: 'unavailable' };

export interface Listening {
  /** Resolves once with what was heard. */
  result: Promise<ListenResult>;
  /** Live text while the person speaks. */
  onPartial(listener: (text: string) => void): void;
  /** Stops listening and keeps what was heard so far. */
  stop(): void;
}

/** Listens to one phrase in Colombian Spanish. */
export function listenOnce(): Listening {
  const lib = speechLib();
  let partial: (text: string) => void = () => undefined;
  if (!lib) {
    return { result: Promise.resolve({ status: 'unavailable' }), onPartial: () => undefined, stop: () => undefined };
  }
  const module = lib.ExpoSpeechRecognitionModule;
  const result = new Promise<ListenResult>((resolve) => {
    let last = '';
    let done = false;
    const subs: { remove(): void }[] = [];
    const finish = (value: ListenResult) => {
      if (done) return;
      done = true;
      subs.forEach((s) => s.remove());
      resolve(value);
    };
    subs.push(
      module.addListener('result', (event) => {
        const text = event.results[0]?.transcript?.trim() ?? '';
        if (text) {
          last = text;
          partial(text);
        }
        if (event.isFinal) finish(last ? { status: 'heard', text: last } : { status: 'nothing' });
      }),
      module.addListener('error', (event) => {
        if (event.error === 'not-allowed') finish({ status: 'denied' });
        else finish(last ? { status: 'heard', text: last } : { status: 'nothing' });
      }),
      module.addListener('end', () => finish(last ? { status: 'heard', text: last } : { status: 'nothing' })),
    );
    void module
      .requestPermissionsAsync()
      .then((permission) => {
        if (!permission.granted) {
          finish({ status: 'denied' });
          return;
        }
        module.start({
          lang: 'es-CO',
          interimResults: true,
          continuous: false,
          maxAlternatives: 1,
          // Helps with the words of the parser (docs/15 › B3).
          contextualStrings: ['luca', 'lucas', 'palo', 'palos', 'mil', 'gasté', 'me pagaron', 'Numis'],
        });
      })
      .catch(() => finish({ status: 'unavailable' }));
  });
  return {
    result,
    onPartial: (listener) => {
      partial = listener;
    },
    stop: () => {
      try {
        module.stop();
      } catch {
        // already stopped
      }
    },
  };
}
