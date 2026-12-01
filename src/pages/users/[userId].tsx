import type { Props } from "./[userId].server.ts";
import Posts from "~/components/Posts.tsx";
import { PAGE_ROWS } from "~/common/constants.ts";
import { useEffect, useRef, useState } from "react";
import { api } from "~/client/api.ts";
import type { GetPostsOutput, User } from "~/common/types.ts";
import { Link } from "@void/react";
import Users from "~/components/Users.tsx";


export default function UserPage({
  pageUser,
  posts,
  loginUserId,
  title,
  canonicalUrl,
  rssUrl,
}: Props) {
  const picture = pageUser?.picture ?? "";
  const description = pageUser
    ? `Read posts by ${pageUser.name} on Leaves, a microblog for sharing Markdown.`
    : title;
  return (
    <>
      <title>{title}</title>
      {pageUser && (
        <>
          <meta name="description" content={description} />
          <link rel="canonical" href={canonicalUrl} />
          <meta property="og:url" content={canonicalUrl} />
          <meta property="og:title" content={title} />
          <meta property="og:description" content={description} />
          <meta name="twitter:card" content="summary" />
          <meta name="twitter:site" content="@tomofummy" />
          <meta name="twitter:image" content={picture} />
          <link
            rel="alternate"
            type="application/rss+xml"
            href={rssUrl}
          />
        </>
      )}
      <main className="container">
        {pageUser
          ? (
            <>
              <h1>
                <img
                  src={picture}
                  className="img-thumbnail"
                  alt=""
                  referrerPolicy="no-referrer"
                />{" "}
                {pageUser.name}
              </h1>
              <UserPosts
                pageUserId={pageUser.id}
                loginUserId={loginUserId}
                initialPosts={posts}
              />
            </>
          )
          : <h1>404 Not Found</h1>}
      </main>
    </>
  );
}

function UserPosts(
  props: {
    pageUserId: number;
    loginUserId?: number;
    initialPosts?: GetPostsOutput[];
  },
) {
  const loginUserId = props.loginUserId;
  const userId = props.pageUserId;
  const [posts, setPosts] = useState<GetPostsOutput[]>(
    props.initialPosts ?? [],
  );
  const [spinning, setSpinning] = useState(props.initialPosts === undefined);
  const postsRef = useRef(posts);
  const allLoaded = useRef(
    props.initialPosts !== undefined && props.initialPosts.length < PAGE_ROWS,
  );

  const requesting = useRef(false);
  const [followLoading, setFollowLoading] = useState<boolean>(false);
  const [following, setFollowing] = useState<string>("");
  const [followers, setFollowers] = useState<string>("");
  const [isFollowing, setIsFollowing] = useState<boolean>();
  const [followingModal, setFollowingModal] = useState<boolean>(false);
  const [followerModal, setFollowerModal] = useState<boolean>(false);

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
    requesting.current = false;
    setFollowing("");
    setFollowers("");
    setIsFollowing(undefined);

    api.getFollowInfo({ userId }).then((result) => {
      setFollowing(result.following);
      setFollowers(result.followers);
      setIsFollowing(result.isFollowing);
    });
  }, [props.initialPosts, userId]);

  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      if (
        !allLoaded.current && !requesting.current &&
        entries[0].intersectionRatio !== 0
      ) {
        const postId = postsRef.current.at(-1)?.id ?? null;
        requesting.current = true;
        setSpinning(true);
        api.getPosts({ postId, userId }).then((results) => {
          if (results.length > 0) {
            const nextPosts = postsRef.current.concat(results);
            postsRef.current = nextPosts;
            setPosts(nextPosts);
          }
          if (results.length < PAGE_ROWS) {
            allLoaded.current = true;
          }
        }).finally(() => {
          requesting.current = false;
          setSpinning(false);
        });
      }
    });
    const bottom = document.getElementById("bottom");
    if (bottom) {
      io.observe(bottom);
    }
    return () => {
      if (bottom) {
        io.unobserve(bottom);
      }
    };
  }, [userId]);

  async function follow() {
    setFollowLoading(true);
    await api.createFollow({ followingUserId: props.pageUserId });
    setFollowers((Number(followers) + 1).toString());
    setIsFollowing(!isFollowing);
    setFollowLoading(false);
  }

  async function unfollow() {
    setFollowLoading(true);
    await api.deleteFollow({ followingUserId: props.pageUserId });
    const _followers = Number(followers) - 1;
    setFollowers((_followers < 0 ? 0 : _followers).toString());
    setIsFollowing(!isFollowing);
    setFollowLoading(false);
  }

  function displayFollowingUsers() {
    setFollowingModal(true);
  }

  function displayFollowerUsers() {
    setFollowerModal(true);
  }

  return (
    <div>
      {(loginUserId && props.pageUserId !== loginUserId) &&
        (
          <>
            {isFollowing === false &&
              (
                <button
                  className="btn btn-secondary me-2 mb-2"
                  onClick={follow}
                  style={{ width: "150px" }}
                  disabled={followLoading}
                >
                  {followLoading &&
                    (
                      <div
                        className="spinner-border spinner-border-sm me-2"
                        role="status"
                      >
                        <span className="visually-hidden">Loading...</span>
                      </div>
                    )}
                  Follow
                </button>
              )}
            {isFollowing === true &&
              (
                <>
                  Following
                  <button
                    className="btn btn-danger ms-2 me-2 mb-2"
                    onClick={unfollow}
                    style={{ width: "150px" }}
                    disabled={followLoading}
                  >
                    {followLoading &&
                      (
                        <div
                          className="spinner-border spinner-border-sm me-2"
                          role="status"
                        >
                          <span className="visually-hidden">Loading...</span>
                        </div>
                      )}
                    Unfollow
                  </button>
                </>
              )}
          </>
        )}
      <div className="mb-3">
        {following &&
          (following === "0" ? <span className="me-3">0 Following</span> : (
            <button
              type="button"
              className="btn btn-link noDecoration me-3 p-0"
              onClick={displayFollowingUsers}
              style={{ cursor: "pointer", color: "inherit" }}
            >
              {following} Following
            </button>
          ))}
        {followers &&
          (followers === "0" ? <span className="me-3">0 Followers</span> : (
            <button
              type="button"
              className="btn btn-link noDecoration me-3 p-0"
              onClick={displayFollowerUsers}
              style={{ cursor: "pointer", color: "inherit" }}
            >
              {followers} Follower{followers === "1" ? "" : "s"}
            </button>
          ))}
        {(loginUserId && props.pageUserId === loginUserId) &&
          <Link className="noDecoration" href="/likes">Likes</Link>}
      </div>
      {followingModal &&
        <FollowingUsersModal userId={userId} setModal={setFollowingModal} />}
      {followerModal &&
        <FollowerUsersModal userId={userId} setModal={setFollowerModal} />}
      <Posts
        posts={posts}
        userId={loginUserId}
        onPostDeleted={removePost}
      />
      <br />
      <br />
      {spinning &&
        (
          <div className="d-flex justify-content-center">
            <div className="spinner-border" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
        )}
      <div id="bottom">&nbsp;</div>
    </div>
  );
}

function FollowingUsersModal(props: { userId: number, setModal: (modal: boolean) => void }) {

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  function closeModal() {
    props.setModal(false);
  }

  useEffect(() => {
    setLoading(true);
    api.getFollowingUsers({ userId: props.userId }).then(results => {
      setLoading(false);
      setUsers(results);
    });
  }, []);

  return (
    <div className="d-block modal" tabIndex={-1}>
      <div className="modal-dialog" style={{ boxShadow: "0 0.5rem 1rem rgb(0 0 0 / 15%)" }}>
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">Following</h5>
            <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close" onClick={closeModal}></button>
          </div>
          <div className="modal-body">
            {loading &&
              <div className="d-flex justify-content-center">
                <div className="spinner-border" role="status">
                  <span className="visually-hidden">Loading...</span>
                </div>
              </div>
            }
            <Users users={users} />
          </div>
          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={closeModal}>Close</button>
          </div>
        </div>
      </div></div>
  );
}

function FollowerUsersModal(props: { userId: number, setModal: (modal: boolean) => void }) {

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  function closeModal() {
    props.setModal(false);
  }

  useEffect(() => {
    setLoading(true);
    api.getFollowerUsers({ userId: props.userId }).then(results => {
      setLoading(false);
      setUsers(results);
    });
  }, []);

  return (
    <div className="d-block modal" tabIndex={-1}>
      <div className="modal-dialog" style={{ boxShadow: "0 0.5rem 1rem rgb(0 0 0 / 15%)" }}>
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">Follower</h5>
            <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close" onClick={closeModal}></button>
          </div>
          <div className="modal-body">
            {loading &&
              <div className="d-flex justify-content-center">
                <div className="spinner-border" role="status">
                  <span className="visually-hidden">Loading...</span>
                </div>
              </div>
            }
            <Users users={users} />
          </div>
          <div className="modal-footer">
            <button className="btn btn-secondary" onClick={closeModal}>Close</button>
          </div>
        </div>
      </div>
    </div>);
}
