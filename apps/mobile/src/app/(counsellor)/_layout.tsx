import { Redirect, Stack } from 'expo-router';
import { useAuth } from '../../auth/AuthProvider';
import { useLanguage } from '../../i18n';
import { colors, fontFamily } from '../../ui/theme';

export default function CounsellorLayout() {
  const { ready, principal } = useAuth();
  const { language } = useLanguage();
  if (!ready) return null;
  if (!principal) return <Redirect href="/login" />;
  if (principal.forcePasswordChange) {
    return <Redirect href="/change-password" />;
  }
  if (principal.role !== 'COUNSELLOR') return <Redirect href="/unsupported" />;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        headerTitleStyle: { fontFamily: fontFamily(language, 'semiBold') },
      }}
    />
  );
}
