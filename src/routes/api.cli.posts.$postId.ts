import { createFileRoute } from "@tanstack/react-router";
import { selectPost } from "~/server/db.ts";

export const Route = createFileRoute("/api/cli/posts/$postId")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const postId = Number(params.postId);
        const post = Number.isSafeInteger(postId) && postId > 0
          ? await selectPost(postId)
          : null;
        if (!post || post.draft) {
          return Response.json({ error: "Not Found" }, { status: 404 });
        }
        return Response.json({ source: post.source });
      },
    },
  },
});
