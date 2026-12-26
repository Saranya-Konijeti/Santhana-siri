import { Redirect, Tabs } from 'expo-router';
import { useAuth } from '../../../auth/AuthProvider';
import { useLanguage } from '../../../i18n';
import { colors, fontFamily } from '../../../ui/theme';

export default function CounsellorTabsLayout() {
  const { ready, principal } = useAuth();
  const { language, t } = useLanguage();
  if (!ready) return null;
  if (!principal) return <Redirect href="/login" />;
  if (principal.forcePasswordChange) {
    return <Redirect href="/change-password" />;
  }
  if (principal.role !== 'COUNSELLOR') return <Redirect href="/unsupported" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.teal,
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
      <Tabs.Screen name="index" options={{ title: t('counsellorHome') }} />
      <Tabs.Screen name="couples" options={{ title: t('assignedCouples') }} />
      <Tabs.Screen name="register" options={{ title: t('registration') }} />
    </Tabs>
  );
}
