'use no memo';
// The React Compiler must skip this file: react-native-android-widget calls these components as
// plain functions, and compiled components use hooks ("Invalid hook call" and an empty widget).
import React from 'react';
import { FlexWidget, TextWidget, type HexColor } from 'react-native-android-widget';
import { deepLink, type ShortcutItem, type WidgetState } from '@/features/shortcuts/service';
import { darkColors, lightColors } from '@/theme/tokens';

/*
 * Android Home Screen widget (HU-43, RF-FAST-03): "− Gasto", "+ Ingreso", "🎤 Voz" (HU-80) and up to four
 * favorites. It never shows an amount or a balance: whoever sees the phone only sees names.
 * Each button opens the pocket mode route, which decides between quick add, pocket mode and
 * the lock (`entryTarget`), so the widget never skips the lock.
 */

export const WIDGET_NAME = 'Registro';

type Palette = {
  bg: HexColor;
  surface: HexColor;
  ink: HexColor;
  muted: HexColor;
  primary: HexColor;
  onPrimary: HexColor;
};

const hex = (c: string) => c as HexColor;
const palettes: Record<'light' | 'dark', Palette> = {
  light: {
    bg: hex(lightColors.bg),
    surface: hex(lightColors.surface),
    ink: hex(lightColors.ink),
    muted: hex(lightColors.inkMuted),
    primary: hex(lightColors.primary),
    onPrimary: '#FFFFFF',
  },
  dark: {
    bg: hex(darkColors.bg),
    surface: hex(darkColors.surface),
    ink: hex(darkColors.ink),
    muted: hex(darkColors.inkMuted),
    primary: hex(darkColors.primary),
    onPrimary: '#1A1411',
  },
};

function Button({ item, filled, p }: { item: ShortcutItem; filled: boolean; p: Palette }) {
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: deepLink(item.href) }}
      accessibilityLabel={item.title}
      style={{
        flex: 1,
        height: 'match_parent',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 16,
        paddingHorizontal: 8,
        backgroundColor: filled ? p.primary : p.surface,
      }}
    >
      <TextWidget
        text={item.title}
        truncate="END"
        maxLines={1}
        style={{ fontSize: 14, fontWeight: '600', color: filled ? p.onPrimary : p.ink }}
      />
    </FlexWidget>
  );
}

function Layout({ state, p }: { state: WidgetState; p: Palette }) {
  const [expense, income] = state.buttons;
  const favorites = state.favorites.slice(0, 4);
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: p.bg,
        borderRadius: 24,
        padding: 12,
        flexGap: 8,
      }}
    >
      <FlexWidget style={{ flex: 1, width: 'match_parent', flexDirection: 'row', flexGap: 8 }}>
        {expense ? <Button item={{ ...expense, title: '− Gasto' }} filled p={p} /> : null}
        {income ? <Button item={{ ...income, title: '+ Ingreso' }} filled={false} p={p} /> : null}
        {/* Older saved states have no voice button. */}
        {state.voice ? <Button item={{ ...state.voice, title: '🎤 Voz' }} filled={false} p={p} /> : null}
      </FlexWidget>
      {favorites.length > 0 ? (
        <FlexWidget style={{ flex: 1, width: 'match_parent', flexDirection: 'row', flexGap: 8 }}>
          {favorites.map((f) => (
            <Button key={f.id} item={{ ...f, title: `★ ${f.title}` }} filled={false} p={p} />
          ))}
        </FlexWidget>
      ) : (
        <TextWidget
          text="Tus favoritos aparecen aquí"
          style={{ fontSize: 12, color: p.muted }}
          clickAction="OPEN_URI"
          clickActionData={{ uri: deepLink('/ajustes/favoritos') }}
        />
      )}
    </FlexWidget>
  );
}

/** Light and dark versions; the launcher picks one with the system theme. */
export function renderRegistroWidget(state: WidgetState) {
  return {
    light: <Layout state={state} p={palettes.light} />,
    dark: <Layout state={state} p={palettes.dark} />,
  };
}
