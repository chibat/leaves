import { createFileRoute } from "@tanstack/react-router";
import { getSitemapUsers } from "~/server/functions.ts";

export const Route = createFileRoute("/sitemap/")({
  loader: () => getSitemapUsers(),
  head: () => ({ meta: [{ title: "Sitemap Users - Leaves" }] }),
  component: SitemapUsersPage,
});

function SitemapUsersPage() {
  const users = Route.useLoaderData();
  return (
    <main className="container" style={{ wordBreak: "break-word" }}>
      <h1>Sitemap Users</h1>
      {users.map((user) => (
        <span key={user.user_id}>
          <a href={`/sitemap/${user.user_id}`}>{user.user_id}</a>&nbsp;
        </span>
      ))}
    </main>
  );
}
