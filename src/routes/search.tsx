import { createFileRoute, useLocation } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import PostFeed from "~/components/PostFeed.tsx";
import { getInitialFeed } from "~/server/functions.ts";

export const Route = createFileRoute("/search")({
  validateSearch: (search) => typeof search.value === "string" && search.value
    ? { value: search.value }
    : {},
  loaderDeps: ({ search }) => ({ value: search.value }),
  loader: async ({ deps }) => ({
    value: deps.value,
    posts: deps.value
      ? await getInitialFeed({ data: { kind: "search", searchWord: deps.value } })
      : [],
  }),
  head: ({ loaderData }) => {
    const title = `Search:${loaderData?.value ?? ""} - Leaves`;
    return {
      meta: [
        { title },
        { property: "og:title", content: title },
        { property: "og:description", content: title },
        { name: "twitter:card", content: "summary" },
        { name: "twitter:site", content: "@tomofummy" },
        { name: "twitter:image", content: "https://leaves.chiba.dev/assets/img/icon-192x192.png" },
      ],
    };
  },
  component: SearchPage,
});

function SearchPage() {
  const { session } = Route.useRouteContext();
  const { value, posts } = Route.useLoaderData();
  const location = useLocation();
  const searchInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!value && searchInput.current) {
      searchInput.current.value = "";
      searchInput.current.focus();
    }
  }, [location.href, value]);

  return (
    <main className="container">
      <h1>Search</h1>
      <form className="mb-3" method="GET" action="/search">
        <input
          ref={searchInput}
          className="form-control"
          type="text"
          name="value"
          defaultValue={value ?? ""}
          placeholder="Input search words"
          autoFocus={!value}
        />
      </form>
      {value && posts && (
        <PostFeed
          kind="search"
          searchWord={value}
          userId={session?.user.id}
          initialPosts={posts}
        />
      )}
    </main>
  );
}
