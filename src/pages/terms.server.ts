import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { SITE_URL } from "~/common/constants.ts";

export const loader = defineHandler(() => ({}));
export type Props = InferProps<typeof loader>;

export const head = defineHead<Props>(() => ({
  title: "Terms of Service - Leaves",
  meta: [{
    name: "description",
    content: "Terms of Service for using the Leaves microblog.",
  }],
  link: [{ rel: "canonical", href: `${SITE_URL}/terms` }],
}));
