import { staticFiles } from "remix/middleware/static";
import { createRouter } from "remix/router";

export const staticRouter = createRouter({
  middleware: [staticFiles("./static", { index: false })],
});
