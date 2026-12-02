import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { SITE_URL } from "~/common/constants.ts";

export const loader = defineHandler(() => ({}));
export type Props = InferProps<typeof loader>;

export const head = defineHead<Props>(() => ({
  title: "Keyboard Shortcuts - Leaves",
  meta: [
    {
      name: "description",
      content: "Keyboard shortcuts for navigating and using Leaves.",
    },
    { property: "og:url", content: `${SITE_URL}/shortcuts` },
  ],
  link: [{ rel: "canonical", href: `${SITE_URL}/shortcuts` }],
}));
