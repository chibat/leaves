import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import PostView from "~/components/PostView.tsx";
import { getPostPage } from "~/server/functions.ts";
import { getTitle } from "~/server/getTitle.ts";

export const Route = createFileRoute("/posts/$postId")({
  loader: async ({ params }) => {
    const postId = Number(params.postId);
    if (!Number.isSafeInteger(postId) || postId <= 0) throw notFound();
    const data = await getPostPage({ data: { postId } });
    if (data.privateDraft) throw redirect({ to: "/" });
    if (!data.post) throw notFound();
    return { ...data, post: data.post };
  },
  head: ({ loaderData }) => {
    const post = loaderData?.post;
    const title = post ? `${getTitle(post.source)} | Leaves` : "Not Found - Leaves";
    return {
      meta: [
        { title },
        ...(post ? [
          { name: "description", content: title },
          { property: "og:url", content: "https://leaves.chiba.dev/" },
          { property: "og:title", content: title },
          { property: "og:description", content: post.source.replace(/^#+/, "").replaceAll("```", "").trim().substring(0, 1000).replaceAll("\n", " ") },
          { name: "twitter:card", content: "summary" },
          { name: "twitter:site", content: "@tomofummy" },
          { name: "twitter:image", content: post.picture ?? "" },
        ] : []),
      ],
    };
  },
  component: PostPage,
});

function PostPage() {
  const data = Route.useLoaderData();
  if (!data?.post) return <main className="container"><h1>404 Not Found</h1></main>;
  const { session, post, postHtml } = data;
  const title = `${getTitle(post.source)} | Leaves`;
  return (
    <main className="container">
      <PostView post={post} postHtml={postHtml} postTitle={title} userId={session?.user.id} />
    </main>
  );
}
