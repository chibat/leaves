import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { getPagePosts } from "~/server/page_posts.ts";
import { selectUser } from "~/server/db.ts";
import { SITE_URL } from "~/common/constants.ts";

export const loader = defineHandler(async (c) => {
  const session = c.get("leavesSession");
  const userId = c.req.param("userId") ?? "";
  const pageUser = await selectUser(userId);
  if (!pageUser) c.status(404);
  const posts = pageUser
    ? await getPagePosts(session, { userId: pageUser.id })
    : [];
  return {
    pageUser,
    posts,
    loginUserId: session?.user.id,
    title: pageUser ? `${pageUser.name} - Leaves` : "Not Found - Leaves",
    rssUrl: `${SITE_URL}/users/${userId}/rss`,
    canonicalUrl: pageUser
      ? `${SITE_URL}/users/${userId}`
      : `${SITE_URL}/`,
  };
});

export type Props = InferProps<typeof loader>;

export const head = defineHead<Props>((_c, props) => ({
  title: props.title,
  meta: props.pageUser
    ? [
      { name: "description", content: props.title },
      { property: "og:url", content: props.canonicalUrl },
      { property: "og:title", content: props.title },
      { property: "og:description", content: props.title },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:site", content: "@tomofummy" },
      { name: "twitter:image", content: props.pageUser.picture ?? `${SITE_URL}/assets/img/icon-192x192.png` },
    ]
    : [{ name: "robots", content: "noindex, follow" }],
  link: [
    ...(props.pageUser
      ? [{ rel: "canonical", href: props.canonicalUrl }]
      : []),
    ...(props.pageUser
      ? [{ rel: "alternate", type: "application/rss+xml", href: props.rssUrl }]
      : []),
  ],
}));
