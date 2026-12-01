import type { Props } from "./search.server.ts";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "@void/react";
import Posts from "~/components/Posts.tsx";
import { PAGE_ROWS } from "~/common/constants.ts";
import { api } from "~/client/api.ts";
import type { GetPostsOutput } from "~/common/types.ts";


export default function Search({
  searchWord,
  posts,
  loginUserId,
  title,
}: Props) {
  const [value, setValue] = useState(searchWord);
  const searchInput = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    setValue(searchWord);
    if (searchWord) searchInput.current?.blur();
    else searchInput.current?.focus();
  }, [searchWord]);

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = new URLSearchParams({ value });
    void router.visit(`/search?${query}`);
  }

  return (
    <>
      <title>{title}</title>
      <meta
        name="description"
        content="Search public Markdown posts on Leaves, a microblogging community."
      />
      <meta property="og:title" content={title} />
      <meta
        property="og:description"
        content="Search public Markdown posts on Leaves, a microblogging community."
      />
      <meta name="twitter:card" content="summary" />
      <meta name="twitter:site" content="@tomofummy" />
      <meta
        name="twitter:image"
        content="https://leaves.chiba.dev/assets/img/icon-192x192.png"
      />
      <main className="container">
        <h1>Search</h1>
        <form className="mb-3" onSubmit={search}>
          <input
            className="form-control"
            ref={searchInput}
            type="text"
            name="value"
            value={value}
            onChange={(event) => setValue(event.currentTarget.value)}
            placeholder="Input search words"
            autoFocus={!searchWord}
          />
        </form>
        {searchWord && posts && (
          <SearchedPosts
            searchWord={searchWord}
            loginUserId={loginUserId}
            initialPosts={posts}
          />
        )}
      </main>
    </>
  );
}

function SearchedPosts(
  props: {
    searchWord: string;
    loginUserId?: number;
    initialPosts?: GetPostsOutput[];
  },
) {
  const [posts, setPosts] = useState<GetPostsOutput[]>(
    props.initialPosts ?? [],
  );
  const [spinning, setSpinning] = useState(props.initialPosts === undefined);
  const [notFound, setNotFound] = useState(
    props.initialPosts?.length === 0,
  );
  const postsRef = useRef(posts);
  const requesting = useRef(false);
  const allLoaded = useRef(
    props.initialPosts !== undefined && props.initialPosts.length < PAGE_ROWS,
  );

  function removePost(postId: number) {
    const nextPosts = postsRef.current.filter((post) => post.id !== postId);
    postsRef.current = nextPosts;
    setPosts(nextPosts);
  }

  useEffect(() => {
    const initialPosts = props.initialPosts ?? [];
    postsRef.current = initialPosts;
    setPosts(initialPosts);
    setSpinning(props.initialPosts === undefined);
    allLoaded.current = props.initialPosts !== undefined &&
      props.initialPosts.length < PAGE_ROWS;
    setNotFound(props.initialPosts?.length === 0);
    requesting.current = false;
  }, [props.initialPosts, props.searchWord]);

  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      if (
        requesting.current || allLoaded.current ||
        entries[0].intersectionRatio === 0
      ) {
        return;
      }
      requesting.current = true;
      setSpinning(true);
      void (async () => {
        try {
          const lastPost = postsRef.current.at(-1);
        const postId = lastPost?.id ?? null;
          const results = await api.getPosts({
          postId,
            searchWord: props.searchWord,
          });
          if (results.length > 0) {
            const nextPosts = postsRef.current.concat(results);
            postsRef.current = nextPosts;
            setPosts(nextPosts);
          }
          if (results.length < PAGE_ROWS) {
            allLoaded.current = true;
          }
          if (!postId && results.length === 0) {
            setNotFound(true);
          }
        } finally {
          requesting.current = false;
          setSpinning(false);
        }
      })();
    });
    const bottom = document.getElementById("bottom");
    if (bottom) {
      io.observe(bottom);
    }
    return () => {
      if (bottom) {
        io.unobserve(bottom)
      }
    };
  }, [props.searchWord]);

  return (
    <div>
      {notFound && <span>Not Found</span>}
      <Posts
        posts={posts}
        userId={props.loginUserId}
        onPostDeleted={removePost}
      />
      <br />
      <br />
      {spinning &&
        <div className="d-flex justify-content-center">
          <div className="spinner-border" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      }
      <div id="bottom">&nbsp;</div>
    </div>
  );
}
