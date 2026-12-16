import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Camera, Check, CheckSquare, Square } from 'phosphor-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { AuthShell } from '@/features/auth/AuthShell';
import { useAuthActions } from '@/features/auth/useAuthActions';
import { es } from '@/i18n/es';
import { getCategoryColor, useTheme } from '@/theme';
import { Button, Card, Text, TextField, Toast, friendlyErrorMessage } from '@/ui';

type UsernameStatus = 'idle' | 'checking' | 'available' | 'taken' | 'invalid';

const AVATAR_COLOR_IDS = ['arcilla', 'oliva', 'ocre', 'salvia', 'ciruela', 'petroleo'] as const;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'N';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export default function SignupScreen() {
  const { colors, isDark, spacing } = useTheme();
  const { checkUsernameAvailable, signup } = useAuthActions();

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [avatarColorId, setAvatarColorId] = useState<string>('arcilla');
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>('idle');
  const [usernameError, setUsernameError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const handleUsernameChange = (next: string) => {
    setUsername(next);
    const trimmed = next.trim().toLowerCase();
    if (!trimmed) {
      setUsernameStatus('idle');
      setUsernameError(undefined);
    } else {
      setUsernameStatus('checking');
      setUsernameError(undefined);
    }
  };

  useEffect(() => {
    const trimmed = username.trim().toLowerCase();
    if (!trimmed) return;

    let cancelled = false;
    const timer = setTimeout(() => {
      void checkUsernameAvailable(trimmed).then((res) => {
        if (cancelled) return;
        if (!res.valid) {
          setUsernameStatus('invalid');
          setUsernameError(friendlyErrorMessage(res.error));
        } else if (!res.available) {
          setUsernameStatus('taken');
          setUsernameError(es.auth.signup.usernameTaken);
        } else {
          setUsernameStatus('available');
          setUsernameError(undefined);
        }
      });
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [username, checkUsernameAvailable]);

  const handleSubmit = async () => {
    setFormError(undefined);
    if (!acceptedPrivacy) {
      setFormError(es.auth.signup.privacyError);
      return;
    }
    if (usernameStatus === 'taken') {
      setFormError(es.auth.signup.usernameTaken);
      return;
    }

    setSubmitting(true);
    const result = await signup({
      displayName: displayName.trim(),
      username: username.trim().toLowerCase(),
      email: email.trim(),
      password,
    });
    setSubmitting(false);

    if (!result.ok) {
      setFormError(friendlyErrorMessage(result.message));
      return;
    }
    setToastMsg(es.auth.signup.successToast);
  };

  const activeCoin = getCategoryColor(avatarColorId, isDark);
  const hasLength = password.length >= 8;
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumber = /\d/.test(password);

  const usernameHelper =
    usernameStatus === 'checking'
      ? es.auth.signup.usernameChecking
      : usernameStatus === 'available'
        ? es.auth.signup.usernameAvailable
        : undefined;

  return (
    <AuthShell title={es.auth.signup.title} subtitle={es.auth.signup.subtitle}>
      {/* Live Apple-Wallet Style Numis Pass Card */}
      <View
        style={[
          styles.walletPass,
          {
            backgroundColor: isDark ? '#2A1E17' : '#241811',
            borderColor: 'rgba(255, 253, 249, 0.16)',
            borderRadius: 24,
            padding: spacing.lg,
            gap: spacing.md,
          },
          Platform.OS === 'web'
            ? ({
                backgroundImage:
                  'radial-gradient(circle at 88% 15%, rgba(224, 122, 79, 0.34), transparent 52%), linear-gradient(145deg, #2E1F16 0%, #1B120C 100%)',
                boxShadow: '0 14px 30px rgba(36, 24, 17, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.18)',
              } as unknown as ViewStyle)
            : undefined,
        ]}
      >
        <View style={styles.carnetRow}>
          <Pressable
            onPress={() => {
              if (Platform.OS === 'web') {
                fileInputRef.current?.click();
              }
            }}
            accessibilityRole="button"
            accessibilityLabel="Elegir foto de perfil"
            style={[
              styles.coinAvatar,
              {
                backgroundColor: activeCoin.soft,
                borderColor: activeCoin.fg,
              },
            ]}
          >
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={styles.avatarImage} contentFit="cover" />
            ) : (
              <Text variant="heading" style={{ color: activeCoin.fg }}>
                {getInitials(displayName)}
              </Text>
            )}
            {Platform.OS === 'web' ? (
              <View
                style={[
                  styles.cameraBadge,
                  {
                    backgroundColor: '#FFFDF9',
                    borderColor: 'rgba(36, 24, 17, 0.16)',
                  },
                ]}
              >
                <Camera size={12} weight="bold" color="#A84B25" />
              </View>
            ) : null}
          </Pressable>

          {Platform.OS === 'web' ? (
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  setAvatarUri(URL.createObjectURL(file));
                }
              }}
            />
          ) : null}

          <View style={styles.carnetInfo}>
            <Text variant="micro" style={{ color: '#E07A4F', letterSpacing: 1.2 }}>
              {es.auth.signup.cardBadge}
            </Text>
            <Text variant="heading" numberOfLines={1} style={{ color: '#FFFDF9' }}>
              {displayName.trim() || es.auth.signup.cardEmptyName}
            </Text>
            <Text
              variant="caption"
              style={{ color: usernameStatus === 'available' ? '#A3B56B' : '#B5A496' }}
            >
              {username.trim() ? `@${username.trim().toLowerCase()}` : es.auth.signup.cardEmptyUser}
              {usernameStatus === 'available' ? ` · ${es.auth.signup.usernameAvailable}` : ''}
            </Text>
          </View>
        </View>

        <View style={[styles.colorRow, { borderTopWidth: 1, borderTopColor: 'rgba(255,253,249,0.1)', paddingTop: 12 }]}>
          <Text variant="caption" style={{ color: '#B5A496' }}>
            {es.auth.signup.avatarColorLabel}
          </Text>
          <View style={styles.dotsRow}>
            {AVATAR_COLOR_IDS.map((cid) => {
              const pair = getCategoryColor(cid, isDark);
              const selected = avatarColorId === cid;
              return (
                <Pressable
                  key={cid}
                  onPress={() => {
                    if (Platform.OS !== 'web') {
                      void Haptics.selectionAsync();
                    }
                    setAvatarColorId(cid);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={cid}
                  accessibilityState={{ selected }}
                  style={[
                    styles.colorDot,
                    {
                      backgroundColor: pair.fg,
                      borderColor: selected ? '#FFFDF9' : 'transparent',
                    },
                  ]}
                />
              );
            })}
          </View>
        </View>
      </View>

      {/* Step 1: Identity */}
      <Card style={{ gap: spacing.md }}>
        <TextField
          label={es.auth.signup.displayNameLabel}
          placeholder={es.auth.signup.displayNamePlaceholder}
          value={displayName}
          onChangeText={setDisplayName}
          autoCapitalize="words"
          textContentType="name"
        />

        <TextField
          label={es.auth.signup.usernameLabel}
          placeholder={es.auth.signup.usernamePlaceholder}
          value={username}
          onChangeText={handleUsernameChange}
          autoCapitalize="none"
          autoCorrect={false}
          error={usernameError}
          helperText={usernameHelper}
          helperColor={usernameStatus === 'available' ? 'income' : 'inkMuted'}
        />
      </Card>

      {/* Step 2: Credentials & live password rules */}
      <Card style={{ gap: spacing.md }}>
        <TextField
          label={es.auth.signup.emailLabel}
          placeholder={es.auth.signup.emailPlaceholder}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
        />

        <TextField
          label={es.auth.signup.passwordLabel}
          placeholder={es.auth.signup.passwordPlaceholder}
          value={password}
          onChangeText={setPassword}
          isPassword
          textContentType="newPassword"
        />

        <View style={styles.rulesRow}>
          {[
            { ok: hasLength, label: es.auth.signup.ruleLength },
            { ok: hasLetter, label: es.auth.signup.ruleLetter },
            { ok: hasNumber, label: es.auth.signup.ruleNumber },
          ].map((rule) => (
            <View
              key={rule.label}
              style={[
                styles.ruleChip,
                {
                  backgroundColor: rule.ok ? colors.incomeSoft : colors.surface2,
                  borderColor: rule.ok ? colors.income : colors.border,
                },
              ]}
            >
              {rule.ok ? <Check size={12} weight="bold" color={colors.income} /> : null}
              <Text variant="caption" color={rule.ok ? 'income' : 'inkMuted'}>
                {rule.label}
              </Text>
            </View>
          ))}
        </View>

        <Pressable
          onPress={() => setAcceptedPrivacy((v) => !v)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: acceptedPrivacy }}
          style={styles.privacyRow}
        >
          {acceptedPrivacy ? (
            <CheckSquare size={22} weight="fill" color={colors.primary} />
          ) : (
            <Square size={22} weight="regular" color={colors.inkMuted} />
          )}
          <Text variant="caption" color="inkMuted" style={styles.privacyText}>
            {es.auth.signup.privacyLabel}
          </Text>
        </Pressable>

        {formError ? (
          <Text variant="caption" color="danger">
            {formError}
          </Text>
        ) : null}
      </Card>

      <View style={{ gap: spacing.sm }}>
        <Button
          label={submitting ? es.common.loading : es.auth.signup.submit}
          variant="primary"
          disabled={submitting || usernameStatus === 'taken'}
          onPress={() => void handleSubmit()}
        />
        <Button
          label={es.auth.signup.haveAccountLink}
          variant="ghost"
          onPress={() => router.replace('/(auth)/login' as never)}
        />
      </View>

      <Toast
        visible={toastMsg !== null}
        message={toastMsg ?? ''}
        onDismiss={() => setToastMsg(null)}
      />
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  walletPass: {
    borderWidth: 1,
  },
  carnetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  coinAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatarImage: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  cameraBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  carnetInfo: {
    flex: 1,
    gap: 2,
  },
  colorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  colorDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
  },
  rulesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  ruleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
  },
  privacyText: {
    flex: 1,
  },
});
