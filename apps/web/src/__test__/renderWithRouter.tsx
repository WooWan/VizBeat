import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider
} from '@tanstack/react-router';
import React from 'react';
import { render } from 'vitest-browser-react';

export function renderWithRouter(
  ui: React.ReactNode,
  wrapper?: React.JSXElementConstructor<{ children: React.ReactNode }>
) {
  const rootRoute = createRootRoute({ component: Outlet });
  const routeTree = rootRoute.addChildren([
    createRoute({ getParentRoute: () => rootRoute, path: '/', component: () => ui }),
    createRoute({ getParentRoute: () => rootRoute, path: '/stage/$slug' })
  ]);
  const router = createRouter({ routeTree, history: createMemoryHistory({ initialEntries: ['/'] }) });

  return render(<RouterProvider router={router} />, { wrapper });
}
