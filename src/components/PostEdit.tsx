import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import hljs from "highlight.js";
import Mousetrap from "mousetrap";
import type { PostViewType } from "~/server/db.ts";
import { renderMarkdown, updatePost } from "~/server/functions.ts";

export default function PostEdit(props: { post: PostViewType }) {
  const { post } = props;
  const [preview, setPreview] = useState(false);
  const [text, setText] = useState(post.source);
  const [draft, setDraft] = useState(post.draft);
  const [sanitizedHtml, setSanitizedHtml] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const textarea = useRef<HTMLTextAreaElement>(null);

  async function displayPreview() {
    setError(undefined);
    try {
      setSanitizedHtml(await renderMarkdown({ data: { source: text } }));
      setPreview(true);
    } catch (cause) {
      console.error("Could not render post preview.", cause);
      setError("Could not render preview. Please try again.");
    }
  }

  async function save() {
    setLoading(true);
    setError(undefined);
    try {
      await updatePost({
        data: { postId: post.id, source: text, draft },
      });
      location.href = `/posts/${post.id}?updated`;
    } catch (cause) {
      console.error("Could not save post.", cause);
      setError("Could not save post. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (preview) {
      Mousetrap.bind("mod+p", () => {
        setPreview(false);
        return false;
      });
      return () => Mousetrap.unbind("mod+p");
    }
    const trap = Mousetrap(textarea.current ?? undefined);
    trap.bind(["mod+enter", "mod+s"], () => {
      void save();
      return false;
    });
    trap.bind("mod+p", () => {
      void displayPreview();
      return false;
    });
    return () => {
      trap.reset();
    };
  }, [preview, text, draft]);

  useEffect(() => {
    hljs.highlightAll();
  }, [preview, sanitizedHtml]);

  return (
    <div className="card mb-3">
      <div className="card-body">
        <ul className="nav nav-tabs" style={{ marginBottom: "20px" }}>
          <li className="nav-item">
            <button type="button" className={!preview ? "nav-link active" : "nav-link"} onClick={() => setPreview(false)}>
              Edit
            </button>
          </li>
          <li className="nav-item">
            <button type="button" className={preview ? "nav-link active" : "nav-link"} onClick={() => void displayPreview()}>
              Preview
            </button>
          </li>
        </ul>
        {!preview ? (
          <textarea
            ref={textarea}
            className="form-control mt-3"
            style={{ height: "500px" }}
            maxLength={10000}
            value={text}
            autoFocus
            onChange={(event) => setText(event.currentTarget.value)}
          />
        ) : (
          <div className="markdown-body" dangerouslySetInnerHTML={{ __html: sanitizedHtml }} />
        )}
        {error && <div className="alert alert-danger mt-3" role="alert">{error}</div>}
      </div>
      <div className="card-footer text-end bg-transparent">
        <input
          className="form-check-input align-middle"
          style={{ marginRight: "5px", marginTop: "0px" }}
          type="checkbox"
          checked={draft}
          id="flexCheckDefault"
          onChange={(event) => setDraft(event.currentTarget.checked)}
        />
        <label className="form-check-label" htmlFor="flexCheckDefault" style={{ marginRight: "10px" }}>
          Private
        </label>
        <Link className="btn btn-light me-2" to="/posts/$postId" params={{ postId: String(post.id) }}>
          Cancel
        </Link>
        <button className="btn btn-primary" onClick={save} disabled={loading || !text.length}>
          {loading && <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />}
          Save
        </button>
      </div>
    </div>
  );
}
