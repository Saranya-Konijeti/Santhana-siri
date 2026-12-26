import { Redirect } from 'expo-router';
import { useAuth } from '../auth/AuthProvider';

export default function IndexRoute() {
  const { principal } = useAuth();
  if (!principal) return <Redirect href="/login" />;
  if (principal.forcePasswordChange) {
    return <Redirect href="/change-password" />;
  }
  if (principal.role === 'COUPLE') return <Redirect href="/(patient)" />;
  if (principal.role === 'COUNSELLOR') return <Redirect href="/(counsellor)" />;
  if (principal.role === 'DOCTOR') return <Redirect href="/(doctor)" />;
  if (principal.role === 'ADMIN') return <Redirect href="/(admin)" />;
  return <Redirect href="/unsupported" />;
}
