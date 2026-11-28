# Leaves

Leaves is a Markdown microblog built with Remix 3. The web application runs on
Cloudflare Workers and uses Supabase for storage and Google OAuth for sign-in.

Source code for <https://leaves.chiba.dev/>.

Routes are declared in `app/routes.ts`, and their Remix controllers live in
`app/actions/`. Controllers use Web `Request` and `Response` APIs, render pages
with Remix components, and call the existing server-side data functions in
`src/server/`. Static browser files are served from `static/`; their API
requests use ordinary HTTP resources rather than a client/server RPC protocol.
Remix's browser runtime enhances same-origin page navigation without full document
reloads where the browser supports the Navigation API; normal links remain the
fallback.

## Development

1. Install Node.js 24.3 or later and run `npm install`.
2. Copy `.example.env` to `.env` and fill in the Google OAuth and Supabase
   settings.
3. Add `http://localhost:8000/callback` as an authorized redirect URI for the
   Google OAuth client, then run `npm run dev` to start the Remix development
   server at <http://localhost:8000>.
4. Run `npm test`, `npm run check`, and `npm run build` before deploying.

For browser-based regression checks, follow [MANUAL_TESTS.md](./MANUAL_TESTS.md).

## Cloudflare Workers

Set `LEAVES_AUTH_CLIENT_ID`, `LEAVES_AUTH_CLIENT_SECRET`, `SUPABASE_HOST`, and
`SUPABASE_SERVICE_ROLE_KEY` as Worker secrets or environment variables.
`worker.ts` passes each request directly to the Remix router and falls back to
the Cloudflare static-assets binding. Deploy with `npm run deploy`;
`npm run preview` runs the app locally in production mode.

## Leaves CLI

After the CLI package is published, run it with Node.js:

```sh
npx @chibat/leaves
```

Pass `dev` to connect to a local server at `http://localhost:8000`:

```sh
npx @chibat/leaves dev
```

The package can be built and published from `cli-package/`:

```sh
npm run build:cli
cd cli-package
npm publish --access public
```

## References

- <https://supabase.com/docs/guides/database>
- <https://getbootstrap.com/docs/5.2/getting-started/introduction/>
- <https://remix.run/>

-------
```
npx wrangler login --device # for Dev Containers
```
