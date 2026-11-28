import { useEffect, useRef, useState } from "react";
import { PAGE_ROWS } from "~/common/constants.ts";
import type { PagePost } from "~/common/types.ts";
import { getFeedPage } from "~/server/functions.ts";
import Posts from "~/components/Posts.tsx";

type Props = {
  kind: "all" | "following" | "likes" | "search" | "user";
  initialPosts?: PagePost[];
  userId?: number;
  targetUserId?: number;
  searchWord?: string;
};

export default function PostFeed({
  kind,
  initialPosts,
  userId,
  targetUserId,
  searchWord,
}: Props) {
  const [posts, setPosts] = useState(initialPosts ?? []);
  const [spinning, setSpinning] = useState(initialPosts === undefined);
  const [error, setError] = useState<string>();
  const [notFound, setNotFound] = useState(
    kind === "search" && initialPosts !== undefined && initialPosts.length === 0,
  );
  const requesting = useRef(false);
  const allLoaded = useRef(
    initialPosts !== undefined && initialPosts.length < PAGE_ROWS,
  );
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (kind === "search" && !searchWord) return;
    const target = bottom.current;
    if (!target) return;
    const observer = new IntersectionObserver((entries) => {
      if (
        !entries[0]?.isIntersecting ||
        requesting.current ||
        allLoaded.current
      ) return;

      requesting.current = true;
      setSpinning(true);
      setError(undefined);
      const postId = posts.at(-1)?.id ?? null;
      void getFeedPage({
        data: {
          kind,
          postId,
          userId: kind === "user" ? targetUserId : undefined,
          searchWord,
        },
      }).then((results) => {
        setPosts((current) => current.concat(results));
        if (results.length < PAGE_ROWS) allLoaded.current = true;
        if (postId === null && results.length === 0) setNotFound(true);
      }).catch((cause: unknown) => {
        console.error("Could not load posts.", cause);
        setError("Could not load posts. Please try again.");
      }).finally(() => {
        requesting.current = false;
        setSpinning(false);
      });
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [kind, posts, searchWord, targetUserId]);

  return (
    <div>
      {notFound && <span>Not Found</span>}
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      <Posts posts={posts} userId={userId} />
      <br />
      <br />
      {spinning && (
        <div className="d-flex justify-content-center">
          <div className="spinner-border" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      )}
      <div id="bottom" ref={bottom}>&nbsp;</div>
    </div>
  );
}
