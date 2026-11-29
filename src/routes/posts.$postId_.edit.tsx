import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import PostEdit from "~/components/PostEdit.tsx";
import { getEditPostPage } from "~/server/functions.ts";

export const Route = createFileRoute("/posts/$postId_/edit")({
  loader: async ({ context, params }) => {
    if (!context.session) throw redirect({ to: "/" });
    const postId = Number(params.postId);
    if (!Number.isSafeInteger(postId) || postId <= 0) throw notFound();
    const result = await getEditPostPage({ data: { postId } });
    if (!result.post) throw notFound();
    if (!result.isOwner) throw redirect({ to: "/" });
    return { ...result, post: result.post };
  },
  head: ({ loaderData }) => ({
    meta: [{ title: loaderData?.post ? "Edit - Leaves" : "Not Found - Leaves" }],
  }),
  component: EditPostPage,
});

function EditPostPage() {
  const data = Route.useLoaderData();
  if (!data?.post) return <main className="container"><h1>404 Not Found</h1></main>;
  const { session, post } = data;
  return (
    <main className="container">
      {session ? (
        <>
          <h1>Edit Post</h1>
          <PostEdit post={post} />
        </>
      ) : <h1>404 Not Found</h1>}
    </main>
  );
}
