import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';

import { useSession } from '@/contexts/session-context';
import {
  appModeHomeHref,
  readAppMode,
  type AppMode,
} from '@/services/app-mode-storage';

/**
 * Root entry: sends users to the correct top-level flow. Keeps a single owner
 * for `/` and avoids duplicate index routes under route groups.
 */
export default function RootIndex() {
  const { isAuthenticated, isLoading, isProfileComplete } = useSession();
  const [appMode, setAppMode] = useState<AppMode | null>(null);

  useEffect(() => {
    let active = true;
    readAppMode().then((mode) => {
      if (active) setAppMode(mode);
    });
    return () => {
      active = false;
    };
  }, []);

  if (isLoading || appMode === null) return null;
  if (isAuthenticated) {
    if (!isProfileComplete) {
      return <Redirect href="/(auth)/name" />;
    }
    return <Redirect href={appModeHomeHref(appMode)} />;
  }
  return <Redirect href="/(auth)/welcome" />;
}
