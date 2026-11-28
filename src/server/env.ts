import { env as bindings } from "cloudflare:workers";

export function get(name: string): string {
  const value = bindings[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  get clientId() {
    return get("LEAVES_AUTH_CLIENT_ID");
  },
  get clientSecret() {
    return get("LEAVES_AUTH_CLIENT_SECRET");
  },
};
