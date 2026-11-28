import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { LikeUsersModal } from "~/components/LikeUsersModal.tsx";
import type { PagePost } from "~/common/types.ts";
import { cancelLike, createLike, deletePost } from "~/server/functions.ts";

export default function Post(props: { post: PagePost; userId?: number }) {
  const [post, setPost] = useState(props.post);
  const [modal, setModal] = useState(false);
  const [error, setError] = useState<string>();
  const navigate = useNavigate();
  const now = new Date();
  const createdDate = new Date(post.created_at);
  const updatedDate = new Date(post.updated_at);

  async function removePost() {
    if (!confirm("Delete the post?")) return;
    try {
      await deletePost({ data: { postId: post.id } });
      await navigate({ to: "/" });
    } catch (cause) {
      console.error("Could not delete post.", cause);
      setError("Could not delete post. Please try again.");
    }
  }

  async function like() {
    if (!props.userId) {
      location.href = "/auth";
      return;
    }
    try {
      await createLike({ data: { postId: post.id } });
      setPost((value) => ({
        ...value,
        liked: true,
        likes: String(Number(value.likes) + 1),
      }));
    } catch (cause) {
      console.error("Could not like post.", cause);
      setError("Could not update like. Please try again.");
    }
  }

  async function cancelLikePost() {
    try {
      await cancelLike({ data: { postId: post.id } });
      setPost((value) => ({
        ...value,
        liked: false,
        likes: String(Math.max(0, Number(value.likes) - 1)),
      }));
    } catch (cause) {
      console.error("Could not remove like.", cause);
      setError("Could not update like. Please try again.");
    }
  }

  return (
    <>
      <div className="card mb-3 postCard">
        <div className="card-header bg-transparent d-flex justify-content-between">
          <div>
            <img
              src={post.picture ?? ""}
              alt="mdo"
              width="32"
              height="32"
              className="rounded-circle"
              referrerPolicy="no-referrer"
            />
            <a
              href={`/users/${post.account ?? post.user_id}`}
              className="ms-2 noDecoration"
            >
              {post.name}
            </a>
          </div>
          <div>
            <Link
              to="/posts/$postId"
              params={{ postId: String(post.id) }}
              className="ms-2 noDecoration"
              title={`Created at: ${createdDate.toLocaleString()} , Updated at: ${updatedDate.toLocaleString()}`}
            >
              {formatDate(now, updatedDate)}
            </Link>
          </div>
        </div>
        <div className="card-body">
          {error && <div className="alert alert-danger" role="alert">{error}</div>}
          {post.draft && <span className="badge bg-danger mb-2">🔒 PRIVATE</span>}
          <div
            className="markdown-body"
            dangerouslySetInnerHTML={{ __html: post.source }}
          />
          <div className="d-flex justify-content-between">
            <div>
              <a
                className="btn btn-outline-secondary btn-sm"
                href={props.userId ? `/posts/${post.id}#comment` : "/auth"}
              >
                Comment
              </a>
              {BigInt(post.comments) > 0n && (
                <Link
                  className="ms-2 noDecoration"
                  to="/posts/$postId"
                  params={{ postId: String(post.id) }}
                >
                  {post.comments} Comment{String(post.comments) === "1" ? "" : "s"}
                </Link>
              )}
              {props.userId && post.liked && (
                <img
                  src="/assets/img/heart-fill.svg"
                  alt="Unlike"
                  width="20"
                  height="20"
                  onClick={cancelLikePost}
                  className="ms-3"
                  style={{ cursor: "pointer" }}
                />
              )}
              {!post.liked && (
                <img
                  src="/assets/img/heart.svg"
                  alt="Like"
                  width="20"
                  height="20"
                  onClick={like}
                  className="ms-3"
                  style={{ cursor: "pointer" }}
                />
              )}
              {BigInt(post.likes) > 0n && (
                <span
                  className="noDecoration ms-2"
                  onClick={() => setModal(true)}
                  style={{ cursor: "pointer" }}
                >
                  {post.likes} Like{String(post.likes) === "1" ? "" : "s"}
                </span>
              )}
            </div>
            {props.userId === post.user_id && (
              <div>
                <button
                  type="button"
                  className="btn btn-link p-0 me-2"
                  onClick={removePost}
                  aria-label="Delete post"
                >
                  <img src="/assets/img/trash-fill.svg" alt="" width="20" height="20" />
                </button>
                <Link
                  to="/posts/$postId/edit"
                  params={{ postId: String(post.id) }}
                >
                  <img src="/assets/img/pencil-fill.svg" alt="Edit" width="20" height="20" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
      {modal && <LikeUsersModal postId={post.id} setModal={setModal} />}
    </>
  );
}

function formatDate(now: Date, date: Date) {
  return now.getFullYear() === date.getFullYear() &&
      now.getMonth() === date.getMonth() &&
      now.getDate() === date.getDate()
    ? date.toLocaleTimeString()
    : date.toLocaleDateString();
}
