import { Redirect, Tabs } from 'expo-router';
import { useAuth } from '../../auth/AuthProvider';
import { useLanguage } from '../../i18n';
import { PatientPortalProvider } from '../../patient/PatientPortalProvider';
import { colors, fontFamily } from '../../ui/theme';

export default function PatientTabsLayout() {
  const { ready, principal } = useAuth();
  const { language, t } = useLanguage();
  if (!ready) return null;
  if (!principal) return <Redirect href="/login" />;
  if (principal.forcePasswordChange) {
    return <Redirect href="/change-password" />;
  }
  if (principal.role !== 'COUPLE') return <Redirect href="/unsupported" />;

  return (
    <PatientPortalProvider>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.navy,
          tabBarInactiveTintColor: colors.muted,
          tabBarLabelStyle: {
            fontFamily: fontFamily(language, 'medium'),
            fontSize: 11,
          },
          tabBarStyle: {
            height: 66,
            paddingTop: 7,
            paddingBottom: 8,
            backgroundColor: colors.white,
            borderTopColor: colors.border,
          },
        }}
      >
        <Tabs.Screen name="index" options={{ title: t('dashboard') }} />
        <Tabs.Screen name="reports" options={{ title: t('reports') }} />
        <Tabs.Screen name="appointments" options={{ title: t('appointments') }} />
        <Tabs.Screen name="notifications" options={{ title: t('notifications') }} />
        <Tabs.Screen name="profile" options={{ title: t('profile') }} />
      </Tabs>
    </PatientPortalProvider>
  );
}
