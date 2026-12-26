import { Redirect, Stack } from 'expo-router';
import { useAuth } from '../../auth/AuthProvider';
import { colors } from '../../ui/theme';

export default function AdminLayout() {
  const { ready, principal } = useAuth();
  if (!ready) return null;
  if (!principal) return <Redirect href="/login" />;
  if (principal.forcePasswordChange) return <Redirect href="/change-password" />;
  if (principal.role !== 'ADMIN') return <Redirect href="/unsupported" />;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    />
  );
}
