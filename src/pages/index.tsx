import type { Props } from "./index.server.ts";
import { Link } from "@void/react";
import { useEffect, useRef, useState } from "react";
import Posts from "~/components/Posts.tsx";
import { PAGE_ROWS } from "~/common/constants.ts";
import { api } from "~/client/api.ts";
import type { GetPostsOutput } from "~/common/types.ts";


export default function Home({ session, posts, title }: Props) {
  return (
    <>
      <title>{title}</title>
      <meta
        name="description"
        content="Leaves is a microblog for sharing Markdown posts, following writers, and joining conversations."
      />
      <meta property="og:url" content="https://leaves.chiba.dev/" />
      <meta property="og:title" content="Leaves" />
      <meta
        property="og:description"
        content="A microblog for sharing Markdown posts, following writers, and joining conversations."
      />
      <meta name="twitter:card" content="summary" />
      <meta name="twitter:site" content="@tomofummy" />
      <meta name="twitter:creator" content="@tomofummy" />
      <meta
        name="twitter:image"
        content="https://leaves.chiba.dev/assets/img/icon-192x192.png"
      />
      <main className="container">
        {!session?.user && (
          <div className="card mb-3">
            <div className="card-body">
              <div className="px-4 py-5 my-5 text-center">
                <img
                  className="d-block mx-auto mb-4"
                  src="/assets/img/icon-192x192.png"
                  alt="Leaves"
                  width="100"
                  height="100"
                />
                <h1 className="display-5 fw-bold text-body-emphasis">
                  Leaves
                </h1>
                <div className="col-lg-6 mx-auto">
                  <p className="lead mb-4">
                    This website is a Microblog that allows you to post in{" "}
                    <b>Markdown</b>.<br />
                    Sign in with your Google account and use it.
                  </p>
                  <div className="d-grid gap-2 d-sm-flex justify-content-sm-center">
                    <div style={{ textAlign: "center" }}>
                      <a href="/auth">
                        <input
                          type="image"
                          src="/btn_google_signin_dark_pressed_web.png"
                          alt="Sign in with Google"
                        />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        <div className="card mb-3">
          <div className="card-body">
            {session?.user?.picture && (
              <img
                src={session.user.picture}
                alt="mdo"
                width="32"
                height="32"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="rounded-circle me-2"
              />
            )}
            <Link href="/posts/new">
              <input
                className="form-control"
                type="text"
                placeholder="Write with Markdown"
                aria-label="Post"
                readOnly
                style={{ cursor: "pointer", width: "90%", display: "inline" }}
              />
            </Link>
          </div>
        </div>
        <AllPosts loginUserId={session?.user.id} initialPosts={posts} />
      </main>
    </>
  );
}

function AllPosts(
  props: { loginUserId?: number; initialPosts?: GetPostsOutput[] },
) {
  const [posts, setPosts] = useState<GetPostsOutput[]>(
    props.initialPosts ?? [],
  );
  const [spinning, setSpinning] = useState(props.initialPosts === undefined);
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
          const results = await api.getPosts({
            postId: lastPost?.id ?? null,
          });
          if (results.length > 0) {
            const nextPosts = postsRef.current.concat(results);
            postsRef.current = nextPosts;
            setPosts(nextPosts);
          }
          if (results.length < PAGE_ROWS) {
            allLoaded.current = true;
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
  }, []);

  return (
    <div>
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
