import {
  createRootRoute,
  createRoute,
  createRouter,
  notFound,
  Outlet,
  redirect,
} from "@tanstack/react-router";
import { StatPageView } from "./components/StatPageView/StatPageView";
import { NotFoundPage } from "./pages/NotFoundPage";
import { getFirstStatPage, getStatPageBySlug } from "./stats/statPages";

const rootRoute = createRootRoute({
  component: Outlet,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  beforeLoad: () => {
    throw redirect({
      to: "/$statSlug",
      params: { statSlug: getFirstStatPage().slug },
      replace: true,
    });
  },
});

export const statRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/$statSlug",
  loader: ({ params }) => {
    const page = getStatPageBySlug(params.statSlug);
    if (!page) {
      throw notFound();
    }
    return page;
  },
  component: StatPageView,
});

const routeTree = rootRoute.addChildren([indexRoute, statRoute]);

export const router = createRouter({
  routeTree,
  defaultNotFoundComponent: NotFoundPage,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
