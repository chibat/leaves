import { createController } from "remix/router";
import { unsafeHTML } from "remix/component";
import type { RemixNode } from "remix/component";

import { pageRoutes } from "../routes.ts";
import { Document } from "../ui/document.tsx";
import { PageFrame } from "../ui/page-frame.tsx";
import { PostList } from "../ui/post-list.tsx";
import { PAGE_ROWS } from "../../src/common/constants.ts";
import {
  clearOAuthStateCookie,
  createOAuthState,
  createSession,
  getCallbackUrl,
  getAuthUrl,
  getOAuthStateCookie,
  getSession,
  validateOAuthState,
} from "../../src/server/auth.ts";
import {
  deleteSession,
  insertPost,
  insertComment,
  judgeFollowing,
  selectCountFollower,
  selectCountFollowing,
  selectComments,
  selectLikes,
  selectNotificationsWithUpdate,
  selectPostIds,
  selectPost,
  selectUser,
  selectUserPost,
  selectUserPostIds,
  selectUsers,
  updatePost,
  upsertUser,
  selectUserByGoogleId,
} from "../../src/server/db.ts";
import type { AppUser, PostViewType } from "../../src/server/db.ts";
import { getTitle } from "../../src/server/getTitle.ts";
import { render as renderMarkdown } from "../../src/server/markdown.ts";
import { getPagePosts } from "../../src/server/page_posts.ts";

type PageUser = Pick<AppUser, "id" | "name" | "picture" | "notification" | "account">;

function renderPage(
  context: { render(node: RemixNode, init?: ResponseInit): Response },
  title: string,
  user: PageUser | undefined,
  content: RemixNode,
  init?: ResponseInit,
) {
  return context.render(
    <Document title={title}>
      <PageFrame user={user}>{content}</PageFrame>
    </Document>,
    init,
  );
}

function validId(value: string) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : undefined;
}

function notFound(context: { render(node: RemixNode, init?: ResponseInit): Response }, user?: PageUser) {
  return renderPage(context, "Not Found - Leaves", user, <main class="container"><h1>404 Not Found</h1></main>, { status: 404 });
}

export default createController(pageRoutes, {
  actions: {
    async home(context) {
      const session = await getSession(context.request);
      const posts = await getPagePosts(session);
      return renderPage(
        context,
        "Leaves - Microblog with Markdown",
        session?.user,
        <main class="container">
          {!session?.user && (
            <section class="card mb-3">
              <div class="card-body text-center py-5">
                <img src="/assets/img/icon-192x192.png" alt="Leaves" width="100" />
                <h1 class="display-5 fw-bold">Leaves</h1>
                <p class="lead">This website is a Microblog that allows you to post in <b>Markdown</b>.<br />Sign in with your Google account and use it.</p>
                <a href="/auth" data-rmx-document=""><img src="/btn_google_signin_dark_pressed_web.png" alt="Sign in with Google" /></a>
              </div>
            </section>
          )}
          {session?.user && (
            <div class="card mb-3"><div class="card-body">
              {session.user.picture && <img src={session.user.picture} alt="" width="32" height="32" class="rounded-circle me-2" referrerPolicy="no-referrer" />}
              <a href="/posts/new"><input class="form-control d-inline" type="text" placeholder="Write with Markdown" aria-label="Post" readOnly style={{ width: "90%", cursor: "pointer" }} /></a>
            </div></div>
          )}
          <div data-feed="all"><PostList posts={posts} userId={session?.user.id} /></div>
          <div id="bottom">&nbsp;</div>
          <div class="d-flex justify-content-center" data-loading hidden><div class="spinner-border" role="status"><span class="visually-hidden">Loading...</span></div></div>
        </main>,
      );
    },
    async following(context) {
      const session = await getSession(context.request);
      if (!session) return Response.redirect(new URL("/", context.request.url), 307);
      const posts = await getPagePosts(session, { following: true });
      return renderPage(context, "Following - Leaves", session.user, <main class="container"><div data-feed="following"><PostList posts={posts} userId={session.user.id} /></div><div id="bottom">&nbsp;</div><div data-loading hidden class="d-flex justify-content-center"><div class="spinner-border" role="status" /></div></main>);
    },
    async likes(context) {
      const session = await getSession(context.request);
      if (!session) return Response.redirect(new URL("/", context.request.url), 307);
      const posts = await getPagePosts(session, { liked: true });
      return renderPage(context, "Likes - Leaves", session.user, <main class="container"><div data-feed="liked"><PostList posts={posts} userId={session.user.id} /></div><div id="bottom">&nbsp;</div><div data-loading hidden class="d-flex justify-content-center"><div class="spinner-border" role="status" /></div></main>);
    },
    async search(context) {
      const session = await getSession(context.request);
      const searchWord = context.url.searchParams.get("value") ?? "";
      const posts = searchWord ? await getPagePosts(session, { searchWord }) : [];
      const title = `Search:${searchWord} - Leaves`;
      return renderPage(context, title, session?.user, <main class="container">
        <h1>Search</h1>
        <form class="mb-3" method="get" action="/search"><input class="form-control" type="text" name="value" value={searchWord} placeholder="Input search words" autoFocus={!searchWord} /></form>
        {searchWord && <div data-feed="search" data-search-word={searchWord}><PostList posts={posts} userId={session?.user.id} /></div>}
        <div id="bottom">&nbsp;</div><div data-loading hidden class="d-flex justify-content-center"><div class="spinner-border" role="status" /></div>
      </main>);
    },
    async postNew(context) {
      const session = await getSession(context.request);
      if (!session) return Response.redirect(new URL("/auth", context.request.url), 302);
      return renderPage(context, "New - Leaves", session.user, <main class="container">
        <h1>New Post</h1>
        <form method="post" action="/posts/new" data-post-form data-rmx-document="">
          <div class="card mb-3"><div class="card-body">
            <ul class="nav nav-tabs mb-3">
              <li class="nav-item"><button type="button" class="nav-link active" data-edit> Edit </button></li>
              <li class="nav-item"><button type="button" class="nav-link" data-preview>Preview</button></li>
            </ul>
            <textarea name="source" class="form-control mt-3" style={{ height: "500px" }} maxLength={10000} autoFocus placeholder="Write with Markdown" required />
            <div class="markdown-body mt-3" data-preview-content hidden />
          </div><div class="card-footer text-end bg-transparent">
            <input class="form-check-input align-middle me-1" type="checkbox" name="draft" value="true" id="private" />
            <label class="form-check-label me-2" htmlFor="private">Private</label>
            <button class="btn btn-primary" type="submit">Post</button>
          </div></div>
        </form>
      </main>);
    },
    async postCreate(context) {
      const session = await getSession(context.request);
      if (!session) return Response.redirect(new URL("/auth", context.request.url), 302);
      const form = await context.formData;
      const source = form.get("source");
      if (typeof source !== "string" || source.length > 10000) {
        return new Response("Invalid post", { status: 400 });
      }
      const postId = await insertPost({
        userId: session.user.id,
        source,
        draft: form.get("draft") === "true",
      });
      return Response.redirect(new URL(`/posts/${postId}?posted`, context.request.url), 303);
    },
    async postShow(context) {
      const id = validId(context.params.postId);
      const post = id ? await selectPost(id) : null;
      const session = await getSession(context.request);
      if (!post || (post.draft && post.user_id !== session?.user.id)) return notFound(context, session?.user);
      const title = `${getTitle(post.source)} | Leaves`;
      const postComments = await selectComments(post.id);
      const likedIds: number[] = session
        ? await selectLikes({ userId: session.user.id, postIds: [post.id] })
        : [];
      const liked = likedIds.includes(post.id);
      return renderPage(context, title, session?.user, <main class="container">
        {context.url.searchParams.has("posted") && <div class="alert alert-success" role="alert">Posted.</div>}
        {context.url.searchParams.has("updated") && <div class="alert alert-success" role="alert">Updated.</div>}
        <PostDetail post={post} userId={session?.user.id} liked={liked} comments={postComments} title={title} />
      </main>);
    },
    async postEdit(context) {
      const session = await getSession(context.request);
      if (!session) return Response.redirect(new URL("/", context.request.url), 307);
      const id = validId(context.params.postId);
      const post = id ? await selectPost(id) : null;
      if (!post) return notFound(context, session.user);
      if (post.user_id !== session.user.id) return Response.redirect(new URL("/", context.request.url), 307);
      return renderPage(context, "Edit - Leaves", session.user, <main class="container">
        <h1>Edit Post</h1>
        <form method="post" action={`/posts/${post.id}/edit`} data-post-form data-rmx-document="">
          <div class="card mb-3"><div class="card-body">
            <ul class="nav nav-tabs mb-3">
              <li class="nav-item"><button type="button" class="nav-link active" data-edit>Edit</button></li>
              <li class="nav-item"><button type="button" class="nav-link" data-preview>Preview</button></li>
            </ul>
            <textarea name="source" class="form-control mt-3" style={{ height: "500px" }} maxLength={10000} autoFocus required defaultValue={post.source} />
            <div class="markdown-body mt-3" data-preview-content hidden />
          </div><div class="card-footer text-end bg-transparent">
            <input class="form-check-input align-middle me-1" type="checkbox" name="draft" value="true" id="private" checked={post.draft} />
            <label class="form-check-label me-2" htmlFor="private">Private</label>
            <a class="btn btn-light me-2" href={`/posts/${post.id}`}>Cancel</a>
            <button class="btn btn-primary" type="submit">Save</button>
          </div></div>
        </form>
      </main>);
    },
    async postUpdate(context) {
      const session = await getSession(context.request);
      if (!session) return Response.redirect(new URL("/auth", context.request.url), 302);
      const id = validId(context.params.postId);
      const source = context.formData.get("source");
      if (!id || typeof source !== "string" || source.length > 10000) return new Response("Invalid post", { status: 400 });
      await updatePost({
        postId: id,
        userId: session.user.id,
        source,
        draft: context.formData.get("draft") === "true",
      });
      return Response.redirect(new URL(`/posts/${id}?updated`, context.request.url), 303);
    },
    async commentCreate(context) {
      const session = await getSession(context.request);
      if (!session) return Response.redirect(new URL("/auth", context.request.url), 302);
      const postId = validId(context.params.postId);
      const source = context.formData.get("source");
      if (!postId || typeof source !== "string" || source.length > 5000) {
        return new Response("Invalid comment", { status: 400 });
      }
      await insertComment({ postId, userId: session.user.id, source });
      return Response.redirect(new URL(`/posts/${postId}#comment`, context.request.url), 303);
    },
    async about(context) {
      const session = await getSession(context.request);
      return renderPage(context, "About - Leaves", session?.user, <main class="container">
        <h1>About</h1>
        <ul>
          <li>This site is a portfolio by <a href="https://chiba.dev" target="_blank" class="doc">@chibat</a>.</li>
          <li>It is a microblog platform that allows you to post in Markdown.</li>
          <li>You can sign in using your Google account.</li>
          <li><a href="https://leaves.chiba.dev/posts/75">How to write Markdown</a></li>
          <li><a href="https://leaves.chiba.dev/posts/177">The site previews YouTube URLs included in your posts.</a></li>
          <li>Production Runtime (built using the following free plan)
            <ul>
              <li><a href="https://workers.cloudflare.com/" target="_blank">Cloudflare Workers</a> (TypeScript at the Edge)</li>
              <li><a href="https://supabase.com/" target="_blank">Supabase</a> (Postgres database)</li>
              <li><a href="https://github.com/features/actions" target="_blank">GitHub Actions</a> (build, deploy, and database backup)</li>
              <li>Google OAuth</li>
            </ul>
          </li>
          <li>Modules used
            <ul><li>See package.json dependencies</li><li><a href="https://getbootstrap.com/" target="_blank">Bootstrap</a></li></ul>
          </li>
          <li><a href="https://github.com/chibat/leaves" target="_blank" class="doc">Source Code</a></li>
          <li><a href="https://zenn.dev/chiba/articles/md-sns-deno-fresh" target="_blank">Zenn article</a></li>
          <li><a href="/shortcuts">Keyboard Shortcuts</a></li>
          <li><a href="https://leaves.chiba.dev/posts/227">Leaves CLI</a></li>
        </ul>
      </main>);
    },
    async privacy(context) {
      const session = await getSession(context.request);
      return renderPage(context, "Privacy Policy - Leaves", session?.user, <main class="container">
        <h1>Privacy Policy</h1>
        <p>chibat (the "Operator") handles information relating to users of Leaves (the "Service") as described in this Privacy Policy.</p>
        <h2>1. Information We Collect</h2><ul><li>Your Google account identifier, display name, and profile picture received from Google when you sign in</li><li>Posts, comments, and profile information such as your account name that you provide</li><li>Information recorded through your use of the Service, such as follows, likes, and notifications</li><li>Cookies, including session information used to keep you signed in</li></ul>
        <p>When you sign in with Google, the Service collects your Google profile information. It does not collect your Google account email address.</p>
        <h2>2. How We Use Information</h2><p>We use the information collected to authenticate users, provide, maintain, and improve the Service, prevent misuse, and respond to inquiries.</p>
        <h2>3. Visibility of Content</h2><p>Public posts, comments, and profile information are visible to other users and third parties through the Service. Drafts are visible only to their authors. Third parties may copy or save information you make public.</p>
        <h2>4. Cookies</h2><p>The session cookie is HttpOnly and Secure and expires approximately one month after it is issued.</p>
        <h2>5. Third-Party Services</h2><p>The Service uses Google for sign-in, Supabase for data storage, and Cloudflare for website delivery. Information necessary for authentication and providing the Service may be processed through these services. Please refer to each provider's privacy policy for details about its handling of information.</p>
        <p>If third-party content such as YouTube is displayed in a post, information about your access may be sent to that content provider.</p>
        <h2>6. Retention and Deletion</h2><p>You can delete your account from the Settings page. Information may remain temporarily in backups after deletion.</p>
        <h2>7. Changes to This Policy</h2><p>This Policy may be revised in response to changes in applicable laws or the Service. Revisions take effect when posted on this page.</p>
        <h2>8. Operator and Contact</h2><p>Operator: chibat (<a href="https://chiba.dev" target="_blank" rel="noreferrer">profile</a>)</p><p>For inquiries about this Policy, please use the contact information listed on the Operator's profile.</p>
        <p class="text-muted">Effective date: November 14, 2026</p>
      </main>);
    },
    async terms(context) {
      const session = await getSession(context.request);
      return renderPage(context, "Terms of Service - Leaves", session?.user, <main class="container">
        <h1>Terms of Service</h1>
        <p>These Terms of Service (the "Terms") govern your use of Leaves (the "Service"), provided by chibat (the "Operator"). Please use the Service only after agreeing to these Terms.</p>
        <h2>1. The Service</h2><p>The Service is a microblogging platform that allows users to sign in with a Google account and create Markdown posts, comment, follow other users, and like posts. The Operator may change the Service without prior notice.</p>
        <h2>2. Accounts</h2><ul><li>You must use a Google account that you control to access the Service.</li><li>You are responsible for managing your account.</li><li>You may delete your account at any time from the Settings page.</li></ul>
        <h2>3. User Content</h2><ul>
          <li>You are responsible for the posts, comments, and other content you create.</li>
          <li>Posts set to public may be viewed by other users and third parties on the internet. Drafts are not public, but may be viewed by others if you change their visibility to public.</li>
          <li>You grant the Operator permission to use your content to the extent necessary to display and distribute it through the Service.</li>
          <li>The Operator does not guarantee that your content will be backed up. Please keep your own copies of any content you need.</li>
          <li>The Operator does not guarantee complete confidentiality or security for private content, including drafts. The Operator is not responsible if such content is disclosed or accessed as a result of unauthorized access by a third party or other circumstances not attributable to the Operator.</li>
        </ul>
        <h2>4. Prohibited Conduct</h2><p>You must not:</p><ul><li>violate any law or public policy;</li><li>infringe on another person's rights, privacy, or reputation;</li><li>gain unauthorized access to, interfere with, or place excessive load on the Service; or</li><li>impersonate others, send spam, or engage in any other conduct the Operator considers inappropriate.</li></ul>
        <h2>5. Content Removal and Account Restrictions</h2><p>If you violate these Terms, or if the Operator considers it necessary to operate the Service, the Operator may remove content, restrict account access, or take other necessary measures.</p>
        <h2>6. Disclaimer</h2><p>The Operator does not warrant the accuracy, completeness, availability, or fitness for a particular purpose of the Service. The Operator is not liable for any damages you incur as a result of using or being unable to use the Service.</p>
        <h2>7. Changes to These Terms</h2><p>The Operator may revise these Terms as necessary. Revised Terms take effect when posted on this page.</p>
        <h2>8. Governing Law and Jurisdiction</h2><p>These Terms are governed by the laws of Japan. Any dispute between you and the Operator concerning the Service will be subject to the exclusive jurisdiction, as the court of first instance, of the court with jurisdiction over the Operator's location.</p>
        <p class="text-muted">Effective date: November 14, 2026</p>
      </main>);
    },
    async shortcuts(context) {
      const session = await getSession(context.request);
      return renderPage(context, "Shortcuts - Leaves", session?.user, <main class="container">
        <h1>Keyboard Shortcuts</h1>
        <h2>Navigation</h2><ul><li><kbd>/</kbd> Search</li><li><kbd>n</kbd> New post</li><li><kbd>?</kbd> Show shortcuts</li><li><kbd>g</kbd> then <kbd>h</kbd> Home</li><li><kbd>g</kbd> then <kbd>f</kbd> Following</li><li><kbd>g</kbd> then <kbd>l</kbd> Likes</li><li><kbd>g</kbd> then <kbd>p</kbd> Profile</li></ul>
        <h2>Posts</h2><ul><li><kbd>j</kbd> / <kbd>k</kbd> Next / previous post</li><li><kbd>o</kbd> Open post</li><li><kbd>.</kbd> Scroll to top</li><li><kbd>e</kbd> Edit your post</li></ul>
      </main>);
    },
    async settings(context) {
      const session = await getSession(context.request);
      if (!session) return Response.redirect(new URL("/", context.request.url), 307);
      return renderPage(context, "Settings - Leaves", session.user, <main class="container">
        <h1><img src="/assets/img/gear-fill.svg" alt="" width="32" height="32" class="me-2" />Settings</h1>
        <p>Delete your account and its content.</p>
        <button class="btn btn-danger" type="button" data-action="delete-account" data-user-name={session.user.name}>Delete account</button>
      </main>);
    },
    async notification(context) {
      const session = await getSession(context.request);
      if (!session) return Response.redirect(new URL("/", context.request.url), 307);
      const notifications = await selectNotificationsWithUpdate(session.user.id);
      return renderPage(context, "Notification - Leaves", session.user, <main class="container">
        <h1>Notification</h1>
        {notifications.map((item) => <div class="mb-1" key={item.id}>
          <span class="me-3">{new Date(item.created_at).toISOString()}</span>
          {item.type === "follow" && <a href={`/users/${item.action_user_id}`}><b>{item.action_user?.name}</b> followed you.</a>}
          {item.type === "like" && <a href={`/posts/${item.post_id}`}><b>{item.action_user?.name}</b> liked your post.</a>}
          {item.type === "comment" && <a href={`/posts/${item.post_id}`}><b>{item.action_user?.name}</b> commented on the post you are related to.</a>}
        </div>)}
      </main>);
    },
    async user(context) {
      const session = await getSession(context.request);
      const user = await selectUser(context.params.userId);
      if (!user) return notFound(context, session?.user);
      const posts = await getPagePosts(session, { userId: user.id });
      const [following, followers, isFollowing] = await Promise.all([
        selectCountFollowing(user.id),
        selectCountFollower(user.id),
        session && session.user.id !== user.id
          ? judgeFollowing({ userId: session.user.id, followingUserId: user.id })
          : Promise.resolve(false),
      ]);
      return renderPage(context, `${user.name} - Leaves`, session?.user, <main class="container">
        <h1><img src={user.picture ?? ""} class="img-thumbnail" alt="" referrerPolicy="no-referrer" /> {user.name}</h1>
        {session && session.user.id !== user.id && <button class={isFollowing ? "btn btn-danger mb-2" : "btn btn-secondary mb-2"} type="button" data-action={isFollowing ? "unfollow" : "follow"} data-user-id={user.id}>{isFollowing ? "Unfollow" : "Follow"}</button>}
        <div class="mb-3">
          <button class="btn btn-link noDecoration me-3" type="button" data-action="following-users" data-user-id={user.id}>{following} Following</button>
          <button class="btn btn-link noDecoration me-3" type="button" data-action="follower-users" data-user-id={user.id} data-follower-count>{followers} Follower{followers === "1" ? "" : "s"}</button>
          {session?.user.id === user.id && <a class="noDecoration" href="/likes">Likes</a>}
        </div>
        <div data-feed="user" data-user-id={user.id}><PostList posts={posts} userId={session?.user.id} /></div>
        <div id="bottom">&nbsp;</div><div data-loading hidden class="d-flex justify-content-center"><div class="spinner-border" role="status" /></div>
      </main>);
    },
    async userRss(context) {
      const userId = context.params.userId;
      const user = await selectUser(userId);
      if (!user) return new Response("Not Found", { status: 404 });
      const title = `${user.name} - Leaves`;
      const posts = await selectUserPost({ userId: user.id, self: false, ltId: null });
      const xml = `<?xml version="1.0" encoding="UTF-8" ?><rss version="2.0"><channel><title>${escapeXml(title)}</title><link>https://leaves.chiba.dev/users/${escapeXml(userId)}</link><description>${escapeXml(title)}</description><image><url>https://leaves.chiba.dev/favicon.ico</url></image>${posts.map((post) => `<item><title>${escapeXml(`${getTitle(post.source)} | ${title}`)}</title><link>https://leaves.chiba.dev/posts/${post.id}</link><pubDate>${new Date(post.created_at).toUTCString()}</pubDate><guid>${post.id}</guid><description>${escapeXml(post.source)}</description></item>`).join("")}</channel></rss>`;
      return new Response(xml, { headers: { "content-type": "application/xml; charset=UTF-8" } });
    },
    async sitemap(context) {
      const session = await getSession(context.request);
      const users = await selectUsers();
      return renderPage(context, "Sitemap - Leaves", session?.user, <main class="container">
        <h1>Sitemap</h1><ul>{users.map((user) => <li key={user.user_id}><a href={`/users/${user.account ?? user.user_id}`}>User {user.account ?? user.user_id}</a></li>)}</ul>
        <p><a href="/sitemap.xml" data-rmx-document="">XML sitemap</a></p>
      </main>);
    },
    async sitemapUser(context) {
      const session = await getSession(context.request);
      const user = await selectUser(context.params.userId);
      if (!user) return notFound(context, session?.user);
      const ids = await selectUserPostIds(user.id);
      return renderPage(context, "Sitemap - Leaves", session?.user, <main class="container"><h1>{user.name}</h1><ul>{ids.map((id) => <li key={id}><a href={`/posts/${id}`}>Post {id}</a></li>)}</ul></main>);
    },
    async sitemapXml(context) {
      const url = context.url;
      const [users, posts] = await Promise.all([selectUsers(), selectPostIds()]);
      const base = `${url.protocol}//${url.hostname}${url.hostname === "localhost" ? `:${url.port}` : ""}`;
      const items = [
        ...users.map((user) => `<url><loc>${base}/users/${escapeXml(user.account ?? String(user.user_id))}</loc><lastmod>${new Date(user.updated_at).toISOString()}</lastmod></url>`),
        ...posts.map((post) => `<url><loc>${base}/posts/${post.id}</loc><lastmod>${new Date(post.updated_at).toISOString()}</lastmod></url>`),
      ];
      return new Response(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${items.join("")}</urlset>`, { headers: { "content-type": "application/xml; charset=UTF-8" } });
    },
    async auth(context) {
      if (await getSession(context.request)) return Response.redirect(new URL("/", context.request.url), 307);
      const state = createOAuthState();
      return new Response(null, {
        status: 302,
        headers: {
          Location: getAuthUrl(context.request.url, state),
          "Set-Cookie": getOAuthStateCookie(state),
        },
      });
    },
    async callback(context) {
      if (!validateOAuthState(context.request)) {
        return new Response("Invalid OAuth state", { status: 400, headers: { "Set-Cookie": clearOAuthStateCookie() } });
      }
      const code = context.url.searchParams.get("code");
      if (!code) {
        return new Response(null, {
          status: 302,
          headers: {
            Location: "/",
            "Set-Cookie": clearOAuthStateCookie(),
          },
        });
      }
      const tokenResponse = await fetch("https://accounts.google.com/o/oauth2/token", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams([
          ["client_id", (await import("../../src/server/env.ts")).env.clientId],
          ["client_secret", (await import("../../src/server/env.ts")).env.clientSecret],
          ["redirect_uri", getCallbackUrl(context.request.url)],
          ["grant_type", "authorization_code"],
          ["code", code],
        ]),
      });
      if (!tokenResponse.ok) throw new Error(`Google token exchange failed: ${tokenResponse.status}`);
      const token = await tokenResponse.json() as { access_token: string };
      const userResponse = await fetch(`https://www.googleapis.com/oauth2/v1/userinfo?${new URLSearchParams([["access_token", token.access_token]])}`);
      const googleUser = await userResponse.json() as { id: string; name: string; picture: string };
      if (!userResponse.ok) throw new Error(`Google user lookup failed: ${JSON.stringify(googleUser)}`);
      await fetch(`https://accounts.google.com/o/oauth2/revoke?${new URLSearchParams([["token", token.access_token]])}`);
      const current = await selectUserByGoogleId(googleUser.id);
      const user = current && current.name === googleUser.name && current.picture === googleUser.picture
        ? current
        : await upsertUser({ googleId: googleUser.id, name: googleUser.name, picture: googleUser.picture });
      const response = new Response(null, { status: 302, headers: { Location: "/" } });
      await createSession(response, user.id);
      response.headers.append("Set-Cookie", clearOAuthStateCookie());
      return response;
    },
    async signout(context) {
      const session = await getSession(context.request);
      if (session) await deleteSession(session);
      return new Response(null, {
        status: 307,
        headers: { Location: "/", "Set-Cookie": "session=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax" },
      });
    },
    async debugAuth(context) {
      if (process.env.NODE_ENV !== "development" || !process.env.HOSTNAME?.startsWith("codespaces-")) {
        return new Response("Not Found", { status: 404 });
      }
      const response = Response.redirect(new URL("/", context.request.url), 302);
      await createSession(response, 1);
      return response;
    },
    async notFound(context) {
      const session = await getSession(context.request);
      return notFound(context, session?.user);
    },
  },
});

function escapeXml(value: string) {
  return value.replace(/[<>&'"]/g, (character) => {
    switch (character) {
      case "<": return "&lt;";
      case ">": return "&gt;";
      case "&": return "&amp;";
      case "'": return "&apos;";
      case '"': return "&quot;";
      default: return character;
    }
  });
}

function PostDetail(handle: { props: { post: PostViewType; userId?: number; liked: boolean; comments: Awaited<ReturnType<typeof import("../../src/server/db.ts").selectComments>>; title: string } }) {
  return () => {
    const { post, userId, liked, comments, title } = handle.props;
    return <article class="card mb-3 postCard" data-post-id={post.id} data-post-owner={post.user_id}>
      <div class="card-header bg-transparent d-flex justify-content-between">
        <a href={`/users/${post.account ?? post.user_id}`} class="noDecoration">{post.name}</a>
        <span title={`Created at: ${new Date(post.created_at).toLocaleString()}, Updated at: ${new Date(post.updated_at).toLocaleString()}`}>{new Date(post.updated_at).toLocaleString()}</span>
      </div>
      <div class="card-body">
        {post.draft && <span class="badge bg-danger mb-2">🔒 PRIVATE</span>}
        <section class="markdown-body" innerHTML={unsafeHTML(renderMarkdown(post.source))} />
        <div class="d-flex justify-content-between mt-3">
          <div>
            <a href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`${title}\n${new URL(`/posts/${post.id}`, "https://leaves.chiba.dev").href}`)}`} target="_blank"><img src="/assets/img/twitter.svg" alt="Tweet" width="20" /></a>
            <a class="ms-3" href={`https://bsky.app/intent/compose?text=${encodeURIComponent(`${title}\n${new URL(`/posts/${post.id}`, "https://leaves.chiba.dev").href}`)}`} target="_blank"><img src="/assets/img/bluesky.svg" alt="Bluesky" width="20" /></a>
            <button class="btn btn-link p-0 ms-3" type="button" data-action={liked ? "unlike" : "like"} data-post-id={post.id}>
              <img src={liked ? "/assets/img/heart-fill.svg" : "/assets/img/heart.svg"} alt={liked ? "Unlike" : "Like"} width="20" />
            </button>
            <button class="btn btn-link p-0 ms-2 noDecoration" type="button" data-action="like-users" data-post-id={post.id}>{post.likes} Like{post.likes === 1 ? "" : "s"}</button>
          </div>
          {userId === post.user_id && <div><button class="btn btn-link p-0 me-2" type="button" data-action="delete-post" data-post-id={post.id}><img src="/assets/img/trash-fill.svg" alt="Delete" width="20" /></button><a href={`/posts/${post.id}/edit`}><img src="/assets/img/pencil-fill.svg" alt="Edit" width="20" /></a></div>}
        </div>
      </div>
      <div class="card-footer bg-transparent">
        <div data-comments>
          {comments.map((comment) => <div class="border-bottom ms-4" key={comment.id}>
            <div class="d-flex justify-content-between">
              <div><a href={`/users/${comment.user_id}`} class="noDecoration">{comment.app_user?.name}</a> <span>{new Date(comment.updated_at).toLocaleString()}</span></div>
              {userId === comment.user_id && <button class="btn btn-link p-0" type="button" data-action="delete-comment" data-comment-id={comment.id}><img src="/assets/img/trash-fill.svg" alt="Delete" width="20" /></button>}
            </div>
            <div class="markdown-body" innerHTML={unsafeHTML(renderMarkdown(comment.source))} />
          </div>)}
        </div>
        {userId ? <form class="ms-4 mt-2" method="post" action={`/posts/${post.id}/comments`} data-comment-form data-post-id={post.id}>
          <ul class="nav nav-tabs"><li class="nav-item"><button type="button" class="nav-link active" data-edit>Edit</button></li><li class="nav-item"><button type="button" class="nav-link" data-preview>Preview</button></li></ul>
          <textarea id="comment" class="form-control mt-3" name="source" maxLength={5000} style={{ height: "250px" }} placeholder="Write a comment with markdown" />
          <div class="markdown-body mt-2" data-preview-content hidden />
          <button class="btn btn-primary mt-2" type="submit">Reply</button>
        </form> : <a class="btn btn-outline-secondary btn-sm ms-4" href="/auth" data-rmx-document="">Comment</a>}
      </div>
    </article>;
  };
}
