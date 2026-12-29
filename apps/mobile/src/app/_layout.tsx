import { useEffect } from 'react';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Image, StyleSheet, View } from 'react-native';
import {
  NotoSans_400Regular,
  NotoSans_500Medium,
  NotoSans_600SemiBold,
  NotoSans_700Bold,
} from '@expo-google-fonts/noto-sans';
import {
  NotoSansTelugu_400Regular,
  NotoSansTelugu_500Medium,
  NotoSansTelugu_600SemiBold,
  NotoSansTelugu_700Bold,
} from '@expo-google-fonts/noto-sans-telugu';
import { AuthProvider, useAuth } from '../auth/AuthProvider';
import { LanguageProvider } from '../i18n';
import { AppText } from '../ui/AppText';
import { colors } from '../ui/theme';

void SplashScreen.preventAutoHideAsync().catch((error: unknown) => {
  console.warn('Could not hold the native splash screen.', error);
});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    NotoSans: NotoSans_400Regular,
    'NotoSans-Medium': NotoSans_500Medium,
    'NotoSans-SemiBold': NotoSans_600SemiBold,
    'NotoSans-Bold': NotoSans_700Bold,
    NotoSansTelugu: NotoSansTelugu_400Regular,
    'NotoSansTelugu-Medium': NotoSansTelugu_500Medium,
    'NotoSansTelugu-SemiBold': NotoSansTelugu_600SemiBold,
    'NotoSansTelugu-Bold': NotoSansTelugu_700Bold,
  });

  return (
    <LanguageProvider>
      <AuthProvider>
        <RootNavigator
          fontsReady={fontsLoaded || fontError !== null}
          fontError={fontError}
        />
      </AuthProvider>
    </LanguageProvider>
  );
}

function RootNavigator({
  fontsReady,
  fontError,
}: {
  fontsReady: boolean;
  fontError: Error | null;
}) {
  const { ready: authReady } = useAuth();
  const ready = fontsReady && authReady;

  useEffect(() => {
    if (fontError) {
      console.warn('Could not load bundled fonts; using platform defaults.', fontError);
    }
  }, [fontError]);

  useEffect(() => {
    if (!ready) return;
    void SplashScreen.hideAsync().catch((error: unknown) => {
      console.warn('Could not hide the native splash screen.', error);
    });
  }, [ready]);

  if (!ready) {
    return (
      <View style={styles.loading}>
        <Image
          accessibilityLabel="Santhana Siri"
          source={require('../../assets/santhana-logo.png')}
          style={styles.loadingLogo}
          resizeMode="contain"
        />
        <ActivityIndicator color={colors.navy} size="large" />
        <AppText size={16} color={colors.navy}>సంతాన లక్ష్మి</AppText>
      </View>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: styles.content }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(patient)" />
        <Stack.Screen name="(counsellor)" />
        <Stack.Screen name="(doctor)" />
        <Stack.Screen name="(admin)" />
        <Stack.Screen name="unsupported" />
      </Stack>
    </>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    backgroundColor: colors.creamSoft,
    padding: 24,
  },
  loadingLogo: { width: 120, height: 120 },
  content: { backgroundColor: colors.background },
});
