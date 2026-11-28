import { createFileRoute, redirect } from "@tanstack/react-router";
import PostFeed from "~/components/PostFeed.tsx";
import { getInitialFeed } from "~/server/functions.ts";

export const Route = createFileRoute("/following")({
  beforeLoad: ({ context }) => {
    if (!context.session) throw redirect({ to: "/" });
  },
  loader: () => getInitialFeed({ data: { kind: "following" } }),
  head: () => ({ meta: [{ title: "Following - Leaves" }] }),
  component: FollowingPage,
});

function FollowingPage() {
  const { session } = Route.useRouteContext();
  return (
    <main className="container">
      <h1>Following</h1>
      <PostFeed kind="following" userId={session?.user.id} initialPosts={Route.useLoaderData()} />
    </main>
  );
}
