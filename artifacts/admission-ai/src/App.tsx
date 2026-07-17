import { lazy } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import { ThemeProvider } from '@/components/theme-provider';
import { AuthProvider } from '@/components/auth-provider';
import { AppLayout } from '@/components/layout/app-layout';
import { ProtectedRoute } from '@/components/protected-route';

import Login from '@/pages/login';

// Use lazy loading for pages to improve initial bundle size
const Dashboard = lazy(() => import('@/pages/dashboard'));
const Students = lazy(() => import('@/pages/students'));
const StudentNew = lazy(() => import('@/pages/students/new'));
const StudentProfile = lazy(() => import('@/pages/students/profile'));
const StudentUpload = lazy(() => import('@/pages/students/upload'));
const Processing = lazy(() => import('@/pages/processing'));
const Activity = lazy(() => import('@/pages/activity'));
const Departments = lazy(() => import('@/pages/departments'));
const Settings = lazy(() => import('@/pages/settings'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRouter() {
  return (
    <ProtectedRoute>
      <AppLayout>
        <React.Suspense fallback={<div className="flex h-full w-full items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div></div>}>
          <Switch>
            <Route path="/" component={Dashboard} />
            <Route path="/students" component={Students} />
            <Route path="/students/new" component={StudentNew} />
            <Route path="/students/:id" component={StudentProfile} />
            <Route path="/students/:id/upload" component={StudentUpload} />
            <Route path="/processing" component={Processing} />
            <Route path="/activity" component={Activity} />
            <Route path="/departments" component={Departments} />
            <Route path="/settings" component={Settings} />
            <Route component={NotFound} />
          </Switch>
        </React.Suspense>
      </AppLayout>
    </ProtectedRoute>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/:rest*">
        <ProtectedRouter />
      </Route>
    </Switch>
  );
}

import React from 'react';

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light" storageKey="admission-ai-theme">
        <AuthProvider>
          <TooltipProvider delayDuration={0}>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
              <Router />
            </WouterRouter>
            <Toaster richColors position="top-right" />
          </TooltipProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
