import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { SITE_URL } from "~/common/constants.ts";

export const loader = defineHandler(() => ({}));
export type Props = InferProps<typeof loader>;

export const head = defineHead<Props>(() => ({
  title: "About - Leaves",
  meta: [
    {
      name: "description",
      content: "About Leaves, a Markdown microblog built for sharing posts and discussions.",
    },
    { property: "og:url", content: `${SITE_URL}/about` },
    { property: "og:title", content: "About - Leaves" },
  ],
  link: [{ rel: "canonical", href: `${SITE_URL}/about` }],
}));
