import { formData } from "remix/middleware/form-data";
import { render } from "remix/middleware/render";
import { createRouter, type RouterContext } from "remix/router";

import controller from "./actions/controller.tsx";
import apiController from "./actions/api-controller.ts";
import { apiRoutes, pageRoutes } from "./routes.ts";

export const router = createRouter({
  middleware: [
    formData(),
    render(),
  ],
});

export type AppContext = RouterContext<typeof router>;

declare module "remix" {
  interface RouterTypes {
    context: AppContext;
  }
}

router.map(pageRoutes, controller);
router.map(apiRoutes, apiController);
