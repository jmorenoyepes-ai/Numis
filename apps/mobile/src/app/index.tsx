import { Redirect } from 'expo-router';
import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { NumisLogo, TerracotaBackdrop } from '@/ui';

export default function EntryRedirect() {
  const { colors } = useTheme();

  if (Platform.OS === 'web') {
    return <Redirect href="/(auth)" />;
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <TerracotaBackdrop />
      <NumisLogo size={76} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
