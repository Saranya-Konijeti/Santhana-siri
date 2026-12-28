import { Redirect, Tabs } from 'expo-router';
import { useAuth } from '../../../auth/AuthProvider';
import { useLanguage } from '../../../i18n';
import { colors, fontFamily } from '../../../ui/theme';

export default function AdminTabsLayout() {
  const { ready, principal } = useAuth();
  const { language, t } = useLanguage();
  if (!ready) return null;
  if (!principal) return <Redirect href="/login" />;
  if (principal.role !== 'ADMIN') return <Redirect href="/unsupported" />;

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
      <Tabs.Screen name="index" options={{ title: t('adminDashboard') }} />
      <Tabs.Screen name="counsellors" options={{ title: t('counsellorMonitoring') }} />
      <Tabs.Screen
        name="staff"
        options={{ title: language === 'en' ? 'Staff' : 'సిబ్బంది' }}
      />
      <Tabs.Screen
        name="locations"
        options={{ title: language === 'en' ? 'PHCs & villages' : 'పీహెచ్‌సీలు & గ్రామాలు' }}
      />
    </Tabs>
  );
}
