import { createFileRoute, redirect } from "@tanstack/react-router";
import PostNew from "~/components/PostNew.tsx";

export const Route = createFileRoute("/posts/new")({
  beforeLoad: ({ context }) => {
    if (!context.session) throw redirect({ to: "/auth" });
  },
  head: () => ({ meta: [{ title: "New - Leaves" }] }),
  component: () => (
    <main className="container">
      <h1>New Post</h1>
      <PostNew />
    </main>
  ),
});
