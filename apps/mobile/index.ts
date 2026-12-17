/*
 * App entry. Registers the Android widget task before Expo Router starts, because Android can
 * ask to draw the widget while the app is closed. It does nothing on iPhone, Expo Go or an APK
 * built without the widget module.
 */
import { registerWidget } from './src/widget/bridge';
import 'expo-router/entry';

registerWidget();
