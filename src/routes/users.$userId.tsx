import { createFileRoute, notFound } from "@tanstack/react-router";
import UserPosts from "~/components/UserPosts.tsx";
import { getProfilePage } from "~/server/functions.ts";

export const Route = createFileRoute("/users/$userId")({
  loader: async ({ params }) => {
    const data = await getProfilePage({ data: { userKey: params.userId } });
    if (!data.user) throw notFound();
    return { ...data, user: data.user };
  },
  head: ({ loaderData, params }) => {
    const user = loaderData?.user;
    const title = user ? `${user.name} - Leaves` : "Not Found - Leaves";
    return {
      meta: user ? [
        { title },
        { name: "description", content: title },
        { property: "og:url", content: "https://leaves.chiba.dev/" },
        { property: "og:title", content: title },
        { property: "og:description", content: title },
        { name: "twitter:card", content: "summary" },
        { name: "twitter:site", content: "@tomofummy" },
        { name: "twitter:image", content: user.picture ?? "" },
      ] : [{ title }],
      links: user ? [{
          rel: "alternate",
          type: "application/rss+xml",
          href: `https://leaves.chiba.dev/users/${params.userId}/rss`,
        }] : [],
    };
  },
  component: ProfilePage,
});

function ProfilePage() {
  const data = Route.useLoaderData();
  if (!data?.user) return <main className="container"><h1>404 Not Found</h1></main>;
  const { session, user, posts } = data;
  return (
    <main className="container">
      <h1>
        <img src={user.picture ?? ""} className="img-thumbnail" alt="" referrerPolicy="no-referrer" />
        {" "}{user.name}
      </h1>
      <UserPosts pageUserId={user.id} loginUserId={session?.user.id} initialPosts={posts} />
    </main>
  );
}
