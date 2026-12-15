import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Loading } from '@/components/ui';
import { useAuth } from '@/features/auth/AuthContext';

export function ProtectedRoute({ roles }: { roles?: string[] }) {
  const { user, loading } = useAuth();
  const { t } = useTranslation();
  const location = useLocation();
  if (loading) return <div className="grid min-h-screen place-items-center"><Loading label={t('loading')} /></div>;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (roles && !roles.some((r) => user.roles.includes(r))) return <Navigate to="/app" replace />;
  return <Outlet />;
}
