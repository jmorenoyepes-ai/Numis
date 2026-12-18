import { PRIVACY_POLICY_VERSION } from '@numis/shared';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { Check, CheckSquare, Square } from 'phosphor-react-native';
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { AuthShell } from '@/features/auth/AuthShell';
import { useAuthActions } from '@/features/auth/useAuthActions';
import { es } from '@/i18n/es';
import { getCategoryColor, useTheme } from '@/theme';
import {
  Button,
  Card,
  ProgressBar,
  ScreenHeader,
  Text,
  TextField,
  Toast,
  friendlyErrorMessage,
} from '@/ui';

type UsernameStatus = 'idle' | 'checking' | 'available' | 'taken' | 'invalid';

const AVATAR_COLOR_IDS = ['arcilla', 'oliva', 'ocre', 'salvia', 'ciruela', 'petroleo'] as const;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'N';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

/**
 * 2-step signup with ProgressBar, field-level errors, and password rules on focus (SKILL.md § 5).
 */
export default function SignupScreen() {
  const { colors, isDark, spacing } = useTheme();
  const { checkUsernameAvailable, signup } = useAuthActions();

  const [step, setStep] = useState<1 | 2>(1);
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [avatarColorId, setAvatarColorId] = useState<string>('arcilla');
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);

  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>('idle');
  const [usernameError, setUsernameError] = useState<string | undefined>();
  const [nameError, setNameError] = useState<string | undefined>();
  const [emailError, setEmailError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();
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

  const handleNextStep = () => {
    let valid = true;
    if (!displayName.trim()) {
      setNameError('Escribe tu nombre o apodo');
      valid = false;
    } else {
      setNameError(undefined);
    }
    if (!username.trim()) {
      setUsernameError('Elige un @usuario');
      valid = false;
    } else if (usernameStatus === 'taken' || usernameStatus === 'invalid') {
      valid = false;
    }
    if (valid) setStep(2);
  };

  const handleSubmit = async () => {
    setFormError(undefined);
    setEmailError(undefined);
    setPasswordError(undefined);

    if (!email.trim().includes('@')) {
      setEmailError('Ingresa un correo válido');
      return;
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setPasswordError('Usa mínimo 8 caracteres con letra y número');
      return;
    }
    if (!acceptedPrivacy) {
      setFormError(es.auth.signup.privacyError);
      return;
    }

    setSubmitting(true);
    const result = await signup({
      displayName: displayName.trim(),
      username: username.trim().toLowerCase(),
      email: email.trim(),
      password,
      // Only reached with the box ticked (just above): the server records this version (RNF-18).
      acceptedPolicyVersion: PRIVACY_POLICY_VERSION,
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
    <AuthShell showBack={false}>
      <ScreenHeader
        title={es.auth.signup.title}
        onBack={() => {
          if (step === 2) {
            setStep(1);
          } else if (router.canGoBack()) {
            router.back();
          } else {
            router.replace('/(auth)' as never);
          }
        }}
      />

      <View style={{ gap: spacing.xs }}>
        <ProgressBar progress={step === 1 ? 0.5 : 1} height={6} />
        <Text variant="caption" color="inkMuted">
          Paso {step} de 2
        </Text>
      </View>

      {step === 1 ? (
        <>
          <Card style={{ gap: spacing.md }}>
            <View style={styles.carnetRow}>
              <View
                style={[
                  styles.coinAvatar,
                  { backgroundColor: activeCoin.soft, borderColor: activeCoin.fg },
                ]}
              >
                <Text variant="heading" style={{ color: activeCoin.fg }}>
                  {getInitials(displayName)}
                </Text>
              </View>

              <View style={styles.carnetInfo}>
                <Text variant="heading" numberOfLines={1}>
                  {displayName.trim() || es.auth.signup.cardEmptyName}
                </Text>
                <Text
                  variant="caption"
                  color={usernameStatus === 'available' ? 'income' : 'inkMuted'}
                >
                  {username.trim()
                    ? `@${username.trim().toLowerCase()}`
                    : es.auth.signup.cardEmptyUser}
                  {usernameStatus === 'available' ? ` · ${es.auth.signup.usernameAvailable}` : ''}
                </Text>
              </View>
            </View>

            <View style={[styles.colorRow, { borderTopColor: colors.border }]}>
              <Text variant="caption" color="inkMuted">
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
                        if (Platform.OS !== 'web') void Haptics.selectionAsync();
                        setAvatarColorId(cid);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={cid}
                      accessibilityState={{ selected }}
                      style={[
                        styles.colorDot,
                        {
                          backgroundColor: pair.fg,
                          borderColor: selected ? colors.primary : 'transparent',
                        },
                      ]}
                    />
                  );
                })}
              </View>
            </View>
          </Card>

          <Card style={{ gap: spacing.md }}>
            <TextField
              label={es.auth.signup.displayNameLabel}
              placeholder={es.auth.signup.displayNamePlaceholder}
              value={displayName}
              onChangeText={(t) => {
                setDisplayName(t);
                setNameError(undefined);
              }}
              error={nameError}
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

          <View style={{ gap: spacing.sm }}>
            <Button
              label="Continuar"
              variant="primary"
              size="lg"
              disabled={usernameStatus === 'taken'}
              onPress={handleNextStep}
            />
            <Button
              label={es.auth.signup.haveAccountLink}
              variant="ghost"
              size="md"
              onPress={() => router.replace('/(auth)/login' as never)}
            />
          </View>
        </>
      ) : (
        <>
          <Card style={{ gap: spacing.md }}>
            <TextField
              label={es.auth.signup.emailLabel}
              placeholder={es.auth.signup.emailPlaceholder}
              value={email}
              onChangeText={(t) => {
                setEmail(t);
                setEmailError(undefined);
              }}
              error={emailError}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="emailAddress"
            />

            <TextField
              label={es.auth.signup.passwordLabel}
              placeholder={es.auth.signup.passwordPlaceholder}
              value={password}
              onChangeText={(t) => {
                setPassword(t);
                setPasswordError(undefined);
              }}
              onFocus={() => setPasswordFocused(true)}
              onBlur={() => setPasswordFocused(false)}
              error={passwordError}
              isPassword
              textContentType="newPassword"
            />

            {passwordFocused || password.length > 0 ? (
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
            ) : null}

            <View style={{ gap: spacing.xs }}>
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
              <Pressable
                onPress={() => router.push('/(auth)/privacidad' as never)}
                accessibilityRole="link"
                style={{ paddingLeft: 30, paddingVertical: 2 }}
              >
                <Text
                  variant="caption"
                  color="primary"
                  style={{ textDecorationLine: 'underline' }}
                >
                  Leer política de privacidad
                </Text>
              </Pressable>
            </View>

            {formError ? (
              <Text variant="caption" color="danger">
                {formError}
              </Text>
            ) : null}
          </Card>

          <Button
            label={es.auth.signup.submit}
            variant="primary"
            size="lg"
            loading={submitting}
            onPress={() => void handleSubmit()}
          />
        </>
      )}

      <Toast
        visible={toastMsg !== null}
        message={toastMsg ?? ''}
        onDismiss={() => setToastMsg(null)}
      />
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  carnetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  coinAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  carnetInfo: {
    flex: 1,
    gap: 2,
  },
  colorRow: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 8,
    borderTopWidth: 1,
    paddingTop: 12,
  },
  dotsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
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
