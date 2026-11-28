import type { Handle } from "remix/component";
import { unsafeHTML } from "remix/component";
import type { GetPostsOutput } from "../../src/server/page_posts.ts";

type PostListProps = {
  posts: GetPostsOutput[];
  userId?: number;
};

export function PostList(handle: Handle<PostListProps>) {
  return () => (
    <div data-post-list>
      {handle.props.posts.map((post) => (
        <article class="card mb-3 postCard" key={post.id} data-post-id={post.id} data-post-owner={post.user_id}>
          <div class="card-header bg-transparent d-flex justify-content-between">
            <div>
              <img src={post.picture ?? ""} alt="" width="32" height="32" class="rounded-circle" referrerPolicy="no-referrer" />
              <a class="ms-2 noDecoration" href={`/users/${post.account ?? post.user_id}`}>{post.name}</a>
            </div>
            <a class="noDecoration" href={`/posts/${post.id}`} title={`Created at: ${new Date(post.created_at).toLocaleString()}, Updated at: ${new Date(post.updated_at).toLocaleString()}`}>
              {new Date(post.updated_at).toLocaleString()}
            </a>
          </div>
          <div class="card-body">
            {post.draft && <span class="badge bg-danger mb-2">🔒 PRIVATE</span>}
            <div class="markdown-body" innerHTML={unsafeHTML(post.source)} />
            <div class="d-flex justify-content-between">
              <div>
                <a class="btn btn-outline-secondary btn-sm" href={`/posts/${post.id}#comment`}>Comment</a>
                {post.comments > 0 && <a class="ms-2 noDecoration" href={`/posts/${post.id}`}>{post.comments} Comments</a>}
                <button class="btn btn-link p-0 ms-3" type="button" data-action={post.liked ? "unlike" : "like"} data-post-id={post.id} aria-label={post.liked ? "Unlike" : "Like"}>
                  <img src={post.liked ? "/assets/img/heart-fill.svg" : "/assets/img/heart.svg"} alt="" width="20" height="20" />
                </button>
                <button class="btn btn-link p-0 ms-2 noDecoration" type="button" data-action="like-users" data-post-id={post.id}>{post.likes} Like{post.likes === 1 ? "" : "s"}</button>
              </div>
              {handle.props.userId === post.user_id && (
                <div>
                  <button class="btn btn-link p-0 me-2" type="button" data-action="delete-post" data-post-id={post.id} aria-label="Delete">
                    <img src="/assets/img/trash-fill.svg" alt="" width="20" height="20" />
                  </button>
                  <a href={`/posts/${post.id}/edit`} aria-label="Edit"><img src="/assets/img/pencil-fill.svg" alt="" width="20" height="20" /></a>
                </div>
              )}
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
