import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import hljs from "highlight.js";
import Mousetrap from "mousetrap";
import type { PostViewType } from "~/server/db.ts";
import { LikeUsersModal } from "~/components/LikeUsersModal.tsx";
import {
  cancelLike,
  createComment,
  createLike,
  deleteComment,
  deletePost,
  getComments,
  getLikeStatus,
  renderMarkdown,
} from "~/server/functions.ts";

type Comments = Awaited<ReturnType<typeof getComments>>;

export default function PostView(props: {
  post: PostViewType;
  postHtml: string;
  postTitle: string;
  userId?: number;
}) {
  const { post, userId } = props;
  const [preview, setPreview] = useState(false);
  const [text, setText] = useState("");
  const [sanitizedCommentHtml, setSanitizedCommentHtml] = useState("");
  const [likes, setLikes] = useState(post.likes);
  const [liked, setLiked] = useState<boolean>();
  const [comments, setComments] = useState<Comments>();
  const [loading, setLoading] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [modal, setModal] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string>();
  const textarea = useRef<HTMLTextAreaElement>(null);
  const navigate = useNavigate();

  async function displayPreview() {
    setError(undefined);
    try {
      setSanitizedCommentHtml(
        await renderMarkdown({ data: { source: text } }),
      );
      setPreview(true);
    } catch (cause) {
      console.error("Could not render comment preview.", cause);
      setError("Could not render preview. Please try again.");
    }
  }

  async function readComments() {
    setComments(await getComments({ data: { postId: post.id } }));
  }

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

  async function removeComment(commentId: number) {
    if (!confirm("Delete the comment?")) return;
    try {
      await deleteComment({ data: { commentId } });
      await readComments();
    } catch (cause) {
      console.error("Could not delete comment.", cause);
      setError("Could not delete comment. Please try again.");
    }
  }

  async function reply() {
    setLoading(true);
    setError(undefined);
    try {
      await createComment({ data: { postId: post.id, source: text } });
      await readComments();
      setText("");
      setSanitizedCommentHtml("");
      setPreview(false);
    } catch (cause) {
      console.error("Could not create comment.", cause);
      setError("Could not create comment. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function like() {
    if (!userId) {
      location.href = "/auth";
      return;
    }
    setRequesting(true);
    setError(undefined);
    try {
      await createLike({ data: { postId: post.id } });
      setLiked(true);
      setLikes((count) => count + 1);
    } catch (cause) {
      console.error("Could not like post.", cause);
      setError("Could not update like. Please try again.");
    } finally {
      setRequesting(false);
    }
  }

  async function unlike() {
    setRequesting(true);
    setError(undefined);
    try {
      await cancelLike({ data: { postId: post.id } });
      setLiked(false);
      setLikes((count) => Math.max(0, count - 1));
    } catch (cause) {
      console.error("Could not remove like.", cause);
      setError("Could not update like. Please try again.");
    } finally {
      setRequesting(false);
    }
  }

  useEffect(() => {
    let active = true;
    void Promise.all([
      userId ? getLikeStatus({ data: { postId: post.id } }) : Promise.resolve(false),
      getComments({ data: { postId: post.id } }),
    ]).then(([likeStatus, postComments]) => {
      if (!active) return;
      setLiked(likeStatus);
      setComments(postComments);
    }).catch((cause: unknown) => {
      console.error("Could not load post details.", cause);
      if (active) setError("Could not load post details.");
    });

    const searchParams = new URLSearchParams(location.search);
    if (searchParams.has("posted")) {
      setMessage("Posted.");
      history.replaceState(null, "", location.pathname);
    } else if (searchParams.has("updated")) {
      setMessage("Updated.");
      history.replaceState(null, "", location.pathname);
    }
    return () => {
      active = false;
    };
  }, [post.id, userId]);

  useEffect(() => {
    if (textarea.current && location.hash === "#comment") {
      textarea.current.focus();
    }
  }, []);

  useEffect(() => {
    Mousetrap.bind("e", () => {
      if (userId === post.user_id) {
        void navigate({ to: "/posts/$postId/edit", params: { postId: String(post.id) } });
      }
    });
    return () => {
      Mousetrap.unbind("e");
    };
  }, [navigate, post.id, post.user_id, userId]);

  useEffect(() => {
    if (preview) {
      Mousetrap.bind("mod+p", () => {
        setPreview(false);
        return false;
      });
      return () => Mousetrap.unbind("mod+p");
    }
    if (!textarea.current) return;
    const trap = Mousetrap(textarea.current);
    trap.bind("mod+enter", () => {
      void reply();
      return false;
    });
    trap.bind("mod+p", () => {
      void displayPreview();
      return false;
    });
    return () => {
      trap.reset();
    };
  }, [preview, text]);

  useEffect(() => {
    hljs.highlightAll();
  }, [comments]);

  function share(service: "twitter" | "bluesky") {
    const base = service === "twitter"
      ? "https://twitter.com/intent/tweet?text="
      : "https://bsky.app/intent/compose?text=";
    globalThis.open(base + encodeURIComponent(`${props.postTitle}\n${location.href}`));
  }

  const updatedAt = new Date(post.updated_at).toLocaleString();
  const createdAt = new Date(post.created_at).toLocaleString();

  return (
    <div>
      {message && (
        <div className="alert alert-success alert-dismissible fade show" role="alert">
          {message}
          <button type="button" className="btn-close" data-bs-dismiss="alert" aria-label="Close" />
        </div>
      )}
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      <div className="card mb-3">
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
            <a href={`/users/${post.account ?? post.user_id}`} className="ms-2 me-2 noDecoration">
              {post.name}
            </a>
          </div>
          <div title={`Created at: ${createdAt} , Updated at: ${updatedAt}`}>{updatedAt}</div>
        </div>
        <article className="card-body">
          {post.draft && <span className="badge bg-danger mb-2">🔒 PRIVATE</span>}
          <section>
            <div className="markdown-body" dangerouslySetInnerHTML={{ __html: props.postHtml }} />
            <div className="d-flex justify-content-between">
              <div>
                <img
                  src="/assets/img/twitter.svg"
                  title="Tweet"
                  alt="Tweet"
                  width={20}
                  onClick={() => share("twitter")}
                  style={{ cursor: "pointer" }}
                />
                <img
                  className="ms-3"
                  src="/assets/img/bluesky.svg"
                  title="Bluesky"
                  alt="Bluesky"
                  width={20}
                  onClick={() => share("bluesky")}
                  style={{ cursor: "pointer" }}
                />
                {requesting && <span className="spinner-grow spinner-grow-sm ms-3" role="status" />}
                {userId && !requesting && liked && (
                  <img
                    src="/assets/img/heart-fill.svg"
                    title="Unlike"
                    alt="Unlike"
                    width="20"
                    height="20"
                    onClick={unlike}
                    className="ms-3"
                    style={{ cursor: "pointer" }}
                  />
                )}
                {!requesting && !liked && (
                  <img
                    src="/assets/img/heart.svg"
                    title="Like"
                    alt="Like"
                    width="20"
                    height="20"
                    onClick={like}
                    className="ms-3"
                    style={{ cursor: "pointer" }}
                  />
                )}
                {likes > 0 && (
                  <button className="btn btn-link noDecoration ms-2 p-0" onClick={() => setModal(true)}>
                    {likes} Like{likes === 1 ? "" : "s"}
                  </button>
                )}
              </div>
              {userId === post.user_id && (
                <div>
                  <button type="button" className="btn btn-link me-2 p-0" onClick={removePost} aria-label="Delete post">
                    <img src="/assets/img/trash-fill.svg" alt="" width="20" height="20" />
                  </button>
                  <a className="me-2" href={`/posts/${post.id}/edit`}>
                    <img src="/assets/img/pencil-fill.svg" alt="Edit" width="20" height="20" />
                  </a>
                </div>
              )}
            </div>
          </section>
        </article>
        <div className="card-footer bg-transparent">
          {comments?.map((comment) => (
            <div className="border-bottom ms-4" key={comment.id}>
              <div className="d-flex justify-content-between">
                <div>
                  <img
                    src={comment.app_user?.picture ?? ""}
                    alt="mdo"
                    width="32"
                    height="32"
                    className="rounded-circle"
                    referrerPolicy="no-referrer"
                  />
                  <a href={`/users/${comment.user_id}`} className="ms-2 me-2 noDecoration">
                    {comment.app_user?.name}
                  </a>
                  {new Date(comment.updated_at).toLocaleString()}
                </div>
                {userId === comment.user_id && (
                  <button type="button" className="btn btn-link ms-2 p-0" onClick={() => void removeComment(comment.id)} aria-label="Delete comment">
                    <img src="/assets/img/trash-fill.svg" alt="" width="20" height="20" />
                  </button>
                )}
              </div>
              <div className="markdown-body" dangerouslySetInnerHTML={{ __html: comment.source }} />
            </div>
          ))}
          <div className="ms-4 mt-2">
            {userId ? (
              <>
                <ul className="nav nav-tabs">
                  <li className="nav-item">
                    <button className={preview ? "nav-link" : "nav-link active"} onClick={() => setPreview(false)}>Edit</button>
                  </li>
                  <li className="nav-item">
                    <button className={preview ? "nav-link active" : "nav-link"} onClick={() => void displayPreview()}>Preview</button>
                  </li>
                </ul>
                {!preview ? (
                  <textarea
                    ref={textarea}
                    className="form-control mt-3"
                    style={{ height: "250px" }}
                    maxLength={5000}
                    value={text}
                    onChange={(event) => setText(event.currentTarget.value)}
                    placeholder="Write a comment with markdown"
                  />
                ) : (
                  <div className="markdown-body" dangerouslySetInnerHTML={{ __html: sanitizedCommentHtml }} />
                )}
                <div className="mt-2">
                  <button className="btn btn-primary" onClick={reply} disabled={loading || text.length === 0}>
                    {loading && <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />}
                    Reply
                  </button>
                </div>
              </>
            ) : (
              <a className="btn btn-outline-secondary btn-sm" href="/auth">Comment</a>
            )}
          </div>
        </div>
        {modal && <LikeUsersModal postId={post.id} setModal={setModal} />}
      </div>
    </div>
  );
}
