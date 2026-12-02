import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { getPagePosts } from "~/server/page_posts.ts";
import { SITE_URL } from "~/common/constants.ts";

export const loader = defineHandler(async (c) => {
  const session = c.get("leavesSession");
  return {
    session,
    posts: await getPagePosts(session),
    title: "Leaves - Microblog with Markdown",
  };
});

export type Props = InferProps<typeof loader>;

export const head = defineHead<Props>(() => ({
  title: "Leaves - Microblog with Markdown",
  meta: [
    { name: "description", content: "Leaves - Microblog with Markdown" },
    { property: "og:url", content: `${SITE_URL}/` },
    { property: "og:title", content: "Leaves - Microblog with Markdown" },
    { name: "twitter:card", content: "summary" },
    { name: "twitter:site", content: "@tomofummy" },
    { name: "twitter:creator", content: "@tomofummy" },
    { name: "twitter:image", content: `${SITE_URL}/assets/img/icon-192x192.png` },
  ],
  link: [{ rel: "canonical", href: `${SITE_URL}/` }],
}));
