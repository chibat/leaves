import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { selectUserPostIds } from "~/server/db.ts";

export const loader = defineHandler(async (c) => {
  const userId = Number(c.req.param("userId"));
  const valid = Number.isSafeInteger(userId) && userId > 0;
  if (!valid) c.status(404);
  return { postIds: valid ? await selectUserPostIds(userId) : null };
});

export type Props = InferProps<typeof loader>;

export const head = defineHead<Props>((_c, props) => ({
  title: props.postIds ? "Sitemap Posts - Leaves" : "Not Found - Leaves",
  meta: [{ name: "robots", content: "noindex, follow" }],
}));
