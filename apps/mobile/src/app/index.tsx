import { Redirect } from 'expo-router';
import React from 'react';

export default function EntryRedirect() {
  return <Redirect href="/(auth)" />;
}
