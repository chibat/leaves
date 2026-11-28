import { useEffect, useState } from "react";
import type { PagePost } from "~/common/types.ts";
import FollowerUsersModal from "~/components/FollowerUsersModal.tsx";
import FollowingUsersModal from "~/components/FollowingUsersModal.tsx";
import PostFeed from "~/components/PostFeed.tsx";
import { createFollow, deleteFollow, getFollowInfo } from "~/server/functions.ts";

export default function UserPosts(props: {
  pageUserId: number;
  loginUserId?: number;
  initialPosts?: PagePost[];
}) {
  const [following, setFollowing] = useState("");
  const [followers, setFollowers] = useState("");
  const [isFollowing, setIsFollowing] = useState<boolean>();
  const [followLoading, setFollowLoading] = useState(false);
  const [followingModal, setFollowingModal] = useState(false);
  const [followerModal, setFollowerModal] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let active = true;
    void getFollowInfo({ data: { userId: props.pageUserId } }).then((result) => {
      if (!active) return;
      setFollowing(result.following);
      setFollowers(result.followers);
      setIsFollowing(result.isFollowing);
    }).catch((cause: unknown) => {
      console.error("Could not load follow information.", cause);
      if (active) setError("Could not load follow information.");
    });
    return () => {
      active = false;
    };
  }, [props.pageUserId]);

  async function toggleFollow() {
    setFollowLoading(true);
    setError(undefined);
    try {
      if (isFollowing) {
        await deleteFollow({ data: { followingUserId: props.pageUserId } });
        setFollowers((count) => String(Math.max(0, Number(count) - 1)));
        setIsFollowing(false);
      } else {
        await createFollow({ data: { followingUserId: props.pageUserId } });
        setFollowers((count) => String(Number(count) + 1));
        setIsFollowing(true);
      }
    } catch (cause) {
      console.error("Could not update follow status.", cause);
      setError("Could not update follow status. Please try again.");
    } finally {
      setFollowLoading(false);
    }
  }

  return (
    <div>
      {props.loginUserId && props.pageUserId !== props.loginUserId && isFollowing !== undefined && (
        <>
          {isFollowing && <span className="me-2">Following</span>}
          <button
            className={`btn ${isFollowing ? "btn-danger" : "btn-secondary"} me-2 mb-2`}
            onClick={toggleFollow}
            style={{ width: "150px" }}
            disabled={followLoading}
          >
            {followLoading && <span className="spinner-border spinner-border-sm me-2" role="status" />}
            {isFollowing ? "Unfollow" : "Follow"}
          </button>
        </>
      )}
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      <div className="mb-3">
        {following && (following === "0" ? <span className="me-3">0 Following</span> : (
          <button className="btn btn-link noDecoration me-3 p-0" onClick={() => setFollowingModal(true)}>
            {following} Following
          </button>
        ))}
        {followers && (followers === "0" ? <span className="me-3">0 Followers</span> : (
          <button className="btn btn-link noDecoration me-3 p-0" onClick={() => setFollowerModal(true)}>
            {followers} Follower{followers === "1" ? "" : "s"}
          </button>
        ))}
        {props.loginUserId === props.pageUserId && <a className="noDecoration" href="/likes">Likes</a>}
      </div>
      {followingModal && <FollowingUsersModal userId={props.pageUserId} setModal={setFollowingModal} />}
      {followerModal && <FollowerUsersModal userId={props.pageUserId} setModal={setFollowerModal} />}
      <PostFeed
        kind="user"
        targetUserId={props.pageUserId}
        userId={props.loginUserId}
        initialPosts={props.initialPosts}
      />
    </div>
  );
}
