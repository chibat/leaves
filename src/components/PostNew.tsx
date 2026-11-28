import { useEffect, useRef, useState } from "react";
import hljs from "highlight.js";
import Mousetrap from "mousetrap";
import { createPost, renderMarkdown } from "~/server/functions.ts";

export default function PostNew() {
  const [preview, setPreview] = useState(false);
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState(false);
  const [text, setText] = useState("");
  const [sanitizedHtml, setSanitizedHtml] = useState("");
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

  async function submitPost() {
    setLoading(true);
    setError(undefined);
    try {
      const result = await createPost({ data: { source: text, draft } });
      location.href = `/posts/${result.postId}?posted`;
    } catch (cause) {
      console.error("Could not create post.", cause);
      setError("Could not create post. Please try again.");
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
      void submitPost();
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
            <button
              type="button"
              className={!preview ? "nav-link active" : "nav-link"}
              onClick={() => setPreview(false)}
            >
              Edit
            </button>
          </li>
          <li className="nav-item">
            <button
              type="button"
              className={preview ? "nav-link active" : "nav-link"}
              onClick={() => void displayPreview()}
            >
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
            placeholder="Write with Markdown"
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
        <button className="btn btn-primary" onClick={submitPost} disabled={loading || !text.length}>
          {loading && <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />}
          Post
        </button>
      </div>
    </div>
  );
}
