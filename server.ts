import * as http from "node:http";
import { createRequestListener } from "remix/node-fetch-server";

import { router } from "./app/router.ts";
import { staticRouter } from "./app/static-router.ts";
import { withEnvironment } from "./src/server/env.ts";

const port = Number.parseInt(process.env.PORT ?? "8000", 10);
const listener = createRequestListener((webRequest) =>
  withEnvironment(process.env as Record<string, string>, async () => {
    const staticResponse = await staticRouter.fetch(webRequest);
    return staticResponse.status === 404 ? router.fetch(webRequest) : staticResponse;
  })
);
const server = http.createServer(listener);

server.listen(port, "0.0.0.0", () => {
  console.log(`Server listening on http://localhost:${port}`);
});
