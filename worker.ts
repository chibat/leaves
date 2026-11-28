import { router } from "./app/router.ts";
import { withEnvironment } from "./src/server/env.ts";

interface WorkerEnvironment {
  ASSETS: { fetch(request: Request): Promise<Response> };
  LEAVES_AUTH_CLIENT_ID: string;
  LEAVES_AUTH_CLIENT_SECRET: string;
  SUPABASE_HOST: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
}

export default {
  async fetch(request: Request, env: WorkerEnvironment): Promise<Response> {
    const values = {
      LEAVES_AUTH_CLIENT_ID: env.LEAVES_AUTH_CLIENT_ID,
      LEAVES_AUTH_CLIENT_SECRET: env.LEAVES_AUTH_CLIENT_SECRET,
      SUPABASE_HOST: env.SUPABASE_HOST,
      SUPABASE_SERVICE_ROLE_KEY: env.SUPABASE_SERVICE_ROLE_KEY,
    };
    return withEnvironment(values, async () => {
      const asset = await env.ASSETS.fetch(request);
      return asset.status === 404 ? router.fetch(request) : asset;
    });
  },
};
