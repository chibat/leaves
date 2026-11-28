import "github-markdown-css/github-markdown-light.css";
import { createRootRouteWithContext, HeadContent, Link, Outlet, Scripts } from "@tanstack/react-router";
import { useEffect } from "react";
import Header from "~/components/Header.tsx";
import { getAppSession } from "~/server/functions.ts";
import { initCopyCode } from "~/client/copy-code.ts";

type RootContext = {
  session: Awaited<ReturnType<typeof getAppSession>>;
};

export const Route = createRootRouteWithContext<RootContext>()({
  beforeLoad: async () => ({ session: await getAppSession() }),
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "theme-color", content: "#1fbc92" },
      { property: "og:image", content: "https://leaves.chiba.dev/assets/img/og.png" },
    ],
  }),
  notFoundComponent: () => <main className="container"><h1>404 Not Found</h1></main>,
  component: RootDocument,
});

function RootDocument() {
  const { session } = Route.useRouteContext();

  useEffect(() => {
    initCopyCode();
    document.querySelector<HTMLElement>("[autofocus]")?.focus();
  }, []);

  return (
    <html lang="en">
      <head>
        <HeadContent />
        <link
          href="https://cdn.jsdelivr.net/npm/bootstrap@5.2.3/dist/css/bootstrap.min.css"
          rel="stylesheet"
          integrity="sha384-rbsA2VBKQhggwzxH7pPCaAqO46MgnOM80zW1RWuH61DGLwZJEdK2Kadq2F9CUG65"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="//cdn.jsdelivr.net/gh/highlightjs/cdn-release@11.7.0/build/styles/github.min.css"
        />
        <link rel="stylesheet" href="/app.css" />
        <link rel="manifest" href="/manifest.json" />
        <script async src="/register_sw.js" />
      </head>
      <body>
        <Header user={session?.user} authUrl={session ? undefined : "/auth"} />
        <Outlet />
        <footer className="container d-flex flex-wrap justify-content-between align-items-center py-3 my-4 border-top">
          <p className="col-md-4 mb-0 text-muted">
            &copy;<a href="https://chiba.dev" target="_blank" className="doc text-muted">chibat</a>
          </p>
          <ul className="nav col-md-4 justify-content-end">
            <li className="nav-item"><Link to="/" className="nav-link px-2 text-muted">Home</Link></li>
            <li className="nav-item"><Link to="/about" className="nav-link px-2 text-muted">About</Link></li>
            <li className="nav-item"><Link to="/terms" className="nav-link px-2 text-muted">Terms of Service</Link></li>
            <li className="nav-item"><Link to="/privacy" className="nav-link px-2 text-muted">Privacy Policy</Link></li>
            <li className="nav-item"><Link to="/sitemap" className="nav-link px-2 text-muted">Sitemap</Link></li>
          </ul>
        </footer>
        <script
          src="https://cdn.jsdelivr.net/npm/bootstrap@5.2.3/dist/js/bootstrap.bundle.min.js"
          integrity="sha384-kenU1KFdBIe4zVF0s0G1M5b4hcpxyD9F7jL+jjXkk+Q2h455rYXK/7HAuoJl+0I4"
          crossOrigin="anonymous"
        />
        <Scripts />
      </body>
    </html>
  );
}
