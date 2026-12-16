import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { pathForUser, useAuth } from './AuthProvider';
import { FullPageSpinner } from '@/components/ui/Spinner';

/** Protects app routes; sends anonymous visitors to sign in. */
export function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <FullPageSpinner />;
  if (status === 'anonymous') return <Navigate to="/signin" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

/** Keeps signed-in users out of the sign-in screens. */
export function GuestOnly() {
  const { status, user } = useAuth();
  if (status === 'loading') return <FullPageSpinner />;
  if (status === 'authenticated' && user) return <Navigate to={pathForUser(user)} replace />;
  return <Outlet />;
}
