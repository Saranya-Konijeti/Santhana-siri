import { Redirect, Tabs } from 'expo-router';
import { useAuth } from '../../../auth/AuthProvider';
import { useLanguage } from '../../../i18n';
import { colors, fontFamily } from '../../../ui/theme';

export default function DoctorTabsLayout() {
  const { ready, principal } = useAuth();
  const { language, t } = useLanguage();
  if (!ready) return null;
  if (!principal) return <Redirect href="/login" />;
  if (principal.role !== 'DOCTOR') return <Redirect href="/unsupported" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.navy,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: fontFamily(language, 'medium'), fontSize: 11 },
        tabBarStyle: {
          height: 66,
          paddingTop: 7,
          paddingBottom: 8,
          backgroundColor: colors.white,
          borderTopColor: colors.border,
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('doctorDashboard') }} />
      <Tabs.Screen name="review" options={{ title: t('reviewQueue') }} />
      <Tabs.Screen name="counsellors" options={{ title: t('counsellorMonitoring') }} />
    </Tabs>
  );
}
