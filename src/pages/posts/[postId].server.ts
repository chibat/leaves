import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { getDescription, getTitle } from "~/server/getTitle.ts";
import { getSession } from "~/server/auth.ts";
import { selectPost } from "~/server/db.ts";
import { SITE_URL } from "~/common/constants.ts";

export const loader = defineHandler(async (c) => {
  const postId = Number(c.req.param("postId"));
  const post = Number.isSafeInteger(postId) && postId > 0
    ? await selectPost(postId)
    : null;
  if (!post) c.status(404);
  const session = await getSession(c.req.raw);
  if (post?.draft && post.user_id !== session?.user.id) {
    return c.redirect("/", 307);
  }
  const title = post ? `${getTitle(post.source)} | Leaves` : "Not Found - Leaves";
  const description = post ? getDescription(post.source) : "";
  return {
    post,
    postTitle: title,
    postDescription: description,
    userId: session?.user.id,
    canonicalUrl: post
      ? `${SITE_URL}/posts/${post.id}`
      : `${SITE_URL}/`,
  };
});

export type Props = InferProps<typeof loader>;

export const head = defineHead<Props>((_c, props) => ({
  title: props.postTitle,
  meta: props.post
    ? [
      { name: "description", content: props.postDescription },
      { property: "og:url", content: props.canonicalUrl },
      { property: "og:title", content: props.postTitle },
      { property: "og:description", content: props.postDescription },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:site", content: "@tomofummy" },
      { name: "twitter:image", content: props.post.picture ?? `${SITE_URL}/assets/img/icon-192x192.png` },
    ]
    : [{ name: "robots", content: "noindex, follow" }],
  link: props.post
    ? [{ rel: "canonical", href: props.canonicalUrl }]
    : undefined,
}));
