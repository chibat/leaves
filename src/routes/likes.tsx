import { createFileRoute, redirect } from "@tanstack/react-router";
import PostFeed from "~/components/PostFeed.tsx";
import { getInitialFeed } from "~/server/functions.ts";

export const Route = createFileRoute("/likes")({
  beforeLoad: ({ context }) => {
    if (!context.session) throw redirect({ to: "/" });
  },
  loader: () => getInitialFeed({ data: { kind: "likes" } }),
  head: () => ({ meta: [{ title: "Likes - Leaves" }] }),
  component: LikesPage,
});

function LikesPage() {
  const { session } = Route.useRouteContext();
  return (
    <main className="container">
      <h1>
        <img src="/assets/img/heart-fill.svg" alt="Likes" width="32" height="32" className="me-2" />
        Likes
      </h1>
      <PostFeed kind="likes" userId={session?.user.id} initialPosts={Route.useLoaderData()} />
    </main>
  );
}
