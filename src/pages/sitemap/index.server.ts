import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { selectUsers } from "~/server/db.ts";

export const loader = defineHandler(async () => ({
  users: await selectUsers(),
}));

export type Props = InferProps<typeof loader>;

export const head = defineHead<Props>(() => ({
  title: "Sitemap Users - Leaves",
  meta: [{ name: "robots", content: "noindex, follow" }],
}));
