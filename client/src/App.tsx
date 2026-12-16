import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate, Outlet, RouterProvider } from 'react-router-dom';
import { GuestOnly, RequireAuth } from '@/auth/guards';
import { FullPageSpinner } from '@/components/ui/Spinner';
import { LandingPage } from '@/features/landing/LandingPage';
import { SignInPage } from '@/features/auth/SignInPage';
import { PasswordPage } from '@/features/auth/PasswordPage';
import { CreatePasswordPage } from '@/features/auth/CreatePasswordPage';
import { OtpPage } from '@/features/auth/OtpPage';
import { ForgotPasswordPage, ResetSentPage } from '@/features/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '@/features/auth/ResetPasswordPage';

// Signed-in areas are code-split so the auth flow loads fast.
const ProfilePage = lazy(() => import('@/features/onboarding/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const WebsitePage = lazy(() => import('@/features/onboarding/WebsitePage').then((m) => ({ default: m.WebsitePage })));
const AppShell = lazy(() => import('@/features/shell/AppShell').then((m) => ({ default: m.AppShell })));
const DashboardHome = lazy(() => import('@/features/dashboard/DashboardHome').then((m) => ({ default: m.DashboardHome })));
const BookingsPage = lazy(() => import('@/features/bookings/BookingsPage').then((m) => ({ default: m.BookingsPage })));
const AvailabilityPage = lazy(() => import('@/features/bookings/availability/AvailabilityPage').then((m) => ({ default: m.AvailabilityPage })));
const ComingSoon = lazy(() => import('@/features/shell/ComingSoon').then((m) => ({ default: m.ComingSoon })));
const DemoControls = import.meta.env.DEV ? lazy(() => import('@/features/dev/DemoControls').then((m) => ({ default: m.DemoControls }))) : null;

function Root() {
  return (
    <Suspense fallback={<FullPageSpinner />}>
      <Outlet />
      {DemoControls && <DemoControls />}
    </Suspense>
  );
}

const router = createBrowserRouter([
  {
    element: <Root />,
    children: [
      { path: '/', element: <LandingPage /> },
      { path: '/reset-password', element: <ResetPasswordPage /> },
      {
        element: <GuestOnly />,
        children: [
          { path: '/signin', element: <SignInPage /> },
          { path: '/signin/password', element: <PasswordPage /> },
          { path: '/signin/create', element: <CreatePasswordPage /> },
          { path: '/signin/verify', element: <OtpPage /> },
          { path: '/signin/forgot', element: <ForgotPasswordPage /> },
          { path: '/signin/forgot/sent', element: <ResetSentPage /> },
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          { path: '/onboarding/profile', element: <ProfilePage /> },
          { path: '/onboarding/website', element: <WebsitePage /> },
          {
            element: <AppShell />,
            children: [
              { path: '/dashboard', element: <DashboardHome /> },
              { path: '/bookings', element: <BookingsPage /> },
              { path: '/bookings/availability', element: <AvailabilityPage /> },
              ...['/messages', '/analytics', '/brands', '/dm-automation', '/scheduling', '/wallet', '/learn'].map((path) => ({ path, element: <ComingSoon /> })),
            ],
          },
        ],
      },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
], {
  future: { v7_relativeSplatPath: true, v7_fetcherPersist: true, v7_normalizeFormMethod: true, v7_partialHydration: true, v7_skipActionErrorRevalidation: true },
});

export function App() {
  return <RouterProvider router={router} future={{ v7_startTransition: true }} />;
}
