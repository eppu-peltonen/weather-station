import { TanStackDevtools } from '@tanstack/react-devtools';
import { QueryClientProvider } from '@tanstack/react-query';
import { createRootRouteWithContext, Outlet, redirect } from '@tanstack/react-router';
import type { QueryClient } from '@tanstack/react-query';
import Header from '../components/Header';
import { queryClient } from '../queryClient';
import { getMe } from '../services/authService';

interface RouterContext {
  queryClient: QueryClient;
}

const RootLayout = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <Header />
      <Outlet />
      <TanStackDevtools />
    </QueryClientProvider>
  );
};

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
  beforeLoad: async ({ context, location }) => {
    if (location.pathname === '/login') return;
    try {
      await context.queryClient.fetchQuery({
        queryKey: ['me'],
        queryFn: getMe,
        staleTime: 30_000,
      });
    } catch {
      throw redirect({ to: '/login' });
    }
  },
});
