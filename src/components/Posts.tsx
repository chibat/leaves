import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import hljs from "highlight.js";
import Mousetrap from "mousetrap";
import type { PagePost } from "~/common/types.ts";
import Post from "~/components/Post.tsx";

type Props = {
  posts: PagePost[];
  userId?: number;
};

export default function Posts({ posts, userId }: Props) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    const openSelected = () => {
      const post = posts[selectedIndex];
      if (post) {
        void navigate({ to: "/posts/$postId", params: { postId: String(post.id) } });
      }
    };
    const editSelected = () => {
      const post = posts[selectedIndex];
      if (post && userId === post.user_id) {
        void navigate({
          to: "/posts/$postId/edit",
          params: { postId: String(post.id) },
        });
      }
    };
    Mousetrap.bind("o", openSelected);
    Mousetrap.bind("e", editSelected);

    const scrollToSelection = (event: KeyboardEvent) => {
      if (event.key !== "j" && event.key !== "k" && event.key !== ".") return;
      const elements = document.getElementsByClassName("postCard");
      if (elements.length === 0) return;
      const nextIndex = event.key === "."
        ? 0
        : Math.min(
          elements.length - 1,
          Math.max(0, selectedIndex + (event.key === "j" ? 1 : -1)),
        );
      elements[nextIndex]?.scrollIntoView();
      setSelectedIndex(nextIndex);
    };
    document.addEventListener("keydown", scrollToSelection);
    return () => {
      Mousetrap.unbind("o");
      Mousetrap.unbind("e");
      document.removeEventListener("keydown", scrollToSelection);
    };
  }, [navigate, posts, selectedIndex, userId]);

  useEffect(() => {
    hljs.highlightAll();
  }, [posts]);

  return (
    <>
      {posts.map((post) => <Post key={post.id} post={post} userId={userId} />)}
    </>
  );
}
