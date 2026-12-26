import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ToastOverlay } from '@/components/ui/Primitives';
import { useAppTheme } from '@/hooks/useAppTheme';
import { initializeNotifications, triggerWebLocalAlert } from '@/services/notifications';
import { useWakeUpStore } from '@/store/useWakeUpStore';
import { computeNextAlarmTrigger } from '@/utils/time';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});

function AlarmRuntimeDaemon() {
  const ringingAlarmId = useWakeUpStore((s) => s.ringingAlarmId);
  const alarms = useWakeUpStore((s) => s.alarms);
  const holidays = useWakeUpStore((s) => s.holidayExceptions);
  const travelOffset = useWakeUpStore((s) =>
    s.settings.travelMode.enabled ? s.settings.travelMode.shiftHours : 0
  );
  const triggerAlarmNow = useWakeUpStore((s) => s.triggerAlarmNow);
  const tickCountdowns = useWakeUpStore((s) => s.tickCountdowns);
  const lastFiredMapRef = useRef<Record<string, string>>({});

  // Navigate to full-screen ringing screen whenever an alarm becomes active
  useEffect(() => {
    if (ringingAlarmId) {
      router.push('/ringing');
    }
  }, [ringingAlarmId]);

  // 1-second timer tick for countdown timers & sleep mixer timer
  useEffect(() => {
    const id = setInterval(() => {
      tickCountdowns();
    }, 1000);
    return () => clearInterval(id);
  }, [tickCountdowns]);

  // Foreground alarm scheduler watcher (checks every 10s for exact minute hits)
  useEffect(() => {
    const check = () => {
      if (useWakeUpStore.getState().ringingAlarmId) return;
      const now = new Date();
      const minuteKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${now.getHours()}-${now.getMinutes()}`;
      for (const alarm of alarms) {
        if (!alarm.enabled) continue;
        const oneMinAgo = new Date(now.getTime() - 55_000);
        const next = computeNextAlarmTrigger(alarm, oneMinAgo, holidays, travelOffset);
        if (!next) continue;
        const deltaMs = Math.abs(next.getTime() - now.getTime());
        if (deltaMs <= 20_000 && next.getHours() === now.getHours() && next.getMinutes() === now.getMinutes()) {
          if (lastFiredMapRef.current[alarm.id] === minuteKey) continue;
          lastFiredMapRef.current[alarm.id] = minuteKey;
          triggerWebLocalAlert(`⏰ ${alarm.label}`, 'Time to wake up and complete your mission!');
          triggerAlarmNow(alarm.id);
          break;
        }
      }
    };
    const id = setInterval(check, 10_000);
    return () => clearInterval(id);
  }, [alarms, holidays, travelOffset, triggerAlarmNow]);

  // Listen to native notification taps to jump straight into ringing/mission screen
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let sub: { remove: () => void } | undefined;
    void (async () => {
      try {
        const Notifications = await import('expo-notifications');
        sub = Notifications.addNotificationResponseReceivedListener((resp) => {
          const data = resp.notification.request.content.data as { alarmId?: string };
          if (data?.alarmId) {
            useWakeUpStore.getState().triggerAlarmNow(data.alarmId);
          }
        });
      } catch {
        // ignore if unsupported
      }
    })();
    return () => sub?.remove();
  }, []);

  return null;
}

function RootNavigator() {
  const theme = useAppTheme();
  const hydrated = useWakeUpStore((s) => s.hydrated);
  const hydrate = useWakeUpStore((s) => s.hydrate);

  useEffect(() => {
    void (async () => {
      await hydrate();
      await initializeNotifications();
      await SplashScreen.hideAsync().catch(() => undefined);
    })();
  }, [hydrate]);

  if (!hydrated) {
    return (
      <View style={[styles.boot, { backgroundColor: theme.bg }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      <AlarmRuntimeDaemon />
      <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="auth" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="alarm-dial" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="alarm-editor" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="ringing" options={{ presentation: 'fullScreenModal', gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen name="assistant" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="habits" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="gamification" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="social" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="calendar" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="widgets" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="missions-lab" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="subscription" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="settings" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="admin" options={{ animation: 'slide_from_right' }} />
      </Stack>
      <ToastOverlay />
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <RootNavigator />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  boot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
