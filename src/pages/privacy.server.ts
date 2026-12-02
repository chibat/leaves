import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { SITE_URL } from "~/common/constants.ts";

export const loader = defineHandler(() => ({}));
export type Props = InferProps<typeof loader>;

export const head = defineHead<Props>(() => ({
  title: "Privacy Policy - Leaves",
  meta: [{
    name: "description",
    content: "Privacy policy and data handling information for Leaves.",
  }],
  link: [{ rel: "canonical", href: `${SITE_URL}/privacy` }],
}));
