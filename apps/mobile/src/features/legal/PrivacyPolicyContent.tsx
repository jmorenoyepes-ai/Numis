import {
  PRIVACY_POLICY_SECTIONS,
  PRIVACY_POLICY_SUMMARY,
  PRIVACY_POLICY_TITLE,
} from '@numis/shared';
import { ShieldCheck } from 'phosphor-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { Card, Text } from '@/ui';

/**
 * Renders the official Numis privacy policy from `@numis/shared` (`RNF-18`)
 * for both the signup flow and Ajustes › Privacidad.
 */
export function PrivacyPolicyContent() {
  const { colors, spacing } = useTheme();

  return (
    <>
      <Card style={{ gap: spacing.sm }}>
        <View style={[styles.row, { gap: spacing.sm }]}>
          <ShieldCheck size={22} weight="duotone" color={colors.primary} />
          <Text variant="heading" style={styles.title}>
            {PRIVACY_POLICY_TITLE}
          </Text>
        </View>
        <Text variant="body" color="ink">
          {PRIVACY_POLICY_SUMMARY}
        </Text>
      </Card>

      {PRIVACY_POLICY_SECTIONS.map((section) => (
        <Card key={section.title} style={{ gap: spacing.sm }}>
          <Text variant="label" color="primary">
            {section.title}
          </Text>
          {section.paragraphs.map((paragraph, index) => (
            <Text key={index} variant="body" color="inkMuted">
              {paragraph}
            </Text>
          ))}
        </Card>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    flex: 1,
  },
});
