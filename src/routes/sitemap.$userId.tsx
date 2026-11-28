import { createFileRoute, notFound } from "@tanstack/react-router";
import { getSitemapPostIds } from "~/server/functions.ts";

export const Route = createFileRoute("/sitemap/$userId")({
  loader: ({ params }) => {
    const userId = Number(params.userId);
    if (!Number.isSafeInteger(userId) || userId <= 0) throw notFound();
    return getSitemapPostIds({ data: { userId } });
  },
  head: () => ({ meta: [{ title: "Sitemap Posts - Leaves" }] }),
  component: SitemapPostsPage,
});

function SitemapPostsPage() {
  const postIds = Route.useLoaderData();
  return (
    <main className="container" style={{ wordBreak: "break-word" }}>
      <h1>Sitemap Posts</h1>
      {postIds.map((postId) => (
        <span key={postId}>
          <a href={`/posts/${postId}`}>{postId}</a>&nbsp;
        </span>
      ))}
    </main>
  );
}
