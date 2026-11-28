import { createFileRoute } from "@tanstack/react-router";
import PostFeed from "~/components/PostFeed.tsx";
import { getInitialFeed } from "~/server/functions.ts";

const title = "Leaves - Microblog with Markdown";

export const Route = createFileRoute("/")({
  loader: () => getInitialFeed({ data: { kind: "all" } }),
  head: () => ({
    meta: [
      { title },
      { name: "description", content: title },
      { property: "og:url", content: "https://leaves.chiba.dev/" },
      { property: "og:title", content: title },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:site", content: "@tomofummy" },
      { name: "twitter:creator", content: "@tomofummy" },
      { name: "twitter:image", content: "https://leaves.chiba.dev/assets/img/icon-192x192.png" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { session } = Route.useRouteContext();
  const posts = Route.useLoaderData();
  const authUrl = session ? undefined : "/auth";
  return (
    <main className="container">
      {!session && authUrl && (
        <div className="card mb-3">
          <div className="card-body">
            <div className="px-4 py-5 my-5 text-center">
              <img className="d-block mx-auto mb-4" src="/assets/img/icon-192x192.png" alt="Leaves" width="100" />
              <h1 className="display-5 fw-bold text-body-emphasis">Leaves</h1>
              <div className="col-lg-6 mx-auto">
                <p className="lead mb-4">
                  This website is a Microblog that allows you to post in <b>Markdown</b>.<br />
                  Sign in with your Google account and use it.
                </p>
                <div className="d-grid gap-2 d-sm-flex justify-content-sm-center">
                  <div style={{ textAlign: "center" }}>
                    <a href={authUrl}>
                      <input type="image" src="/btn_google_signin_dark_pressed_web.png" alt="Sign in with Google" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      <div className="card mb-3">
        <div className="card-body">
          {session?.user.picture && (
            <img src={session.user.picture} alt="mdo" width="32" height="32" referrerPolicy="no-referrer" className="rounded-circle me-2" />
          )}
          <a href="/posts/new">
            <input className="form-control" type="text" placeholder="Write with Markdown" aria-label="Post" readOnly style={{ cursor: "pointer", width: "90%", display: "inline" }} />
          </a>
        </div>
      </div>
      <PostFeed kind="all" userId={session?.user.id} initialPosts={posts} />
    </main>
  );
}
