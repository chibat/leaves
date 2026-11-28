import { createController } from "remix/router";

import { apiRoutes } from "../routes.ts";
import { getSession } from "../../src/server/auth.ts";
import * as db from "../../src/server/db.ts";
import { render as renderMarkdown } from "../../src/server/markdown.ts";
import { getPagePosts } from "../../src/server/page_posts.ts";
import { getTitle } from "../../src/server/getTitle.ts";

const json = (value: unknown, init?: ResponseInit) =>
  Response.json(value, init);

function routeId(value: string): number | undefined {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : undefined;
}

async function body(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const value: unknown = await request.json();
    return value !== null && typeof value === "object" && !Array.isArray(value)
      ? value as Record<string, unknown>
      : null;
  } catch {
    return null;
  }
}

function unauthorized() {
  return json({ error: "Unauthorized" }, { status: 401 });
}

export default createController(apiRoutes, {
  actions: {
    async cliSearch(context) {
      const searchWord = context.url.searchParams.get("q");
      if (!searchWord) return json([]);
      const rows = await db.selectPostsBySearchWord({
        searchWord,
        postId: null,
        loginUserId: null,
      });
      return json(rows.map((row) => ({
        value: row.id,
        name: "* " + getTitle(row.source),
      })));
    },
    async cliPost(context) {
      const id = routeId(context.params.postId);
      const post = id ? await db.selectPost(id) : null;
      return !post || post.draft
        ? json({ error: "Not Found" }, { status: 404 })
        : json({ source: post.source });
    },
    async session(context) {
      return json((await getSession(context.request)) ?? null);
    },
    async posts(context) {
      const params = context.url.searchParams;
      const postIdText = params.get("postId");
      const userIdText = params.get("userId");
      const postId = postIdText ? routeId(postIdText) : null;
      const userId = userIdText ? routeId(userIdText) : undefined;
      if (postId === undefined) {
        return json({ error: "Invalid postId" }, { status: 400 });
      }
      if (userId === undefined && userIdText !== null) {
        return json({ error: "Invalid userId" }, { status: 400 });
      }
      const session = await getSession(context.request);
      const posts = postId === null
        ? await getPagePosts(session, {
          userId,
          following: params.get("following") === "true",
          liked: params.get("liked") === "true",
          searchWord: params.get("searchWord") ?? undefined,
        })
        : await getPostsAfter(session, {
          userId,
          following: params.get("following") === "true",
          liked: params.get("liked") === "true",
          searchWord: params.get("searchWord") ?? undefined,
          postId,
        });
      return json(posts);
    },
    async post(context) {
      const id = routeId(context.params.postId);
      const post = id ? await db.selectPost(id) : null;
      const session = await getSession(context.request);
      if (!post || (post.draft && post.user_id !== session?.user.id)) {
        return json({ error: "Not Found" }, { status: 404 });
      }
      return json({ source: post.source });
    },
    async createPost(context) {
      const session = await getSession(context.request);
      if (!session) return unauthorized();
      const value = await body(context.request);
      if (
        typeof value?.source !== "string" || value.source.length > 10000 ||
        typeof value.draft !== "boolean"
      ) {
        return json({ error: "Invalid post" }, { status: 400 });
      }
      return json({
        postId: await db.insertPost({
          userId: session.user.id,
          source: value.source,
          draft: value.draft,
        }),
      });
    },
    async updatePost(context) {
      const session = await getSession(context.request);
      if (!session) return unauthorized();
      const id = routeId(context.params.postId);
      const value = await body(context.request);
      if (
        !id || typeof value?.source !== "string" ||
        value.source.length > 10000 || typeof value.draft !== "boolean"
      ) {
        return json({ error: "Invalid post" }, { status: 400 });
      }
      await db.updatePost({
        postId: id,
        userId: session.user.id,
        source: value.source,
        draft: value.draft,
      });
      return json({});
    },
    async deletePost(context) {
      const session = await getSession(context.request);
      if (!session) return unauthorized();
      const id = routeId(context.params.postId);
      if (!id) return json({ error: "Invalid postId" }, { status: 400 });
      await db.deletePost({ id, userId: session.user.id });
      return json({ postId: id });
    },
    async comments(context) {
      const id = routeId(context.params.postId);
      if (!id) return json({ error: "Invalid postId" }, { status: 400 });
      const rows = await db.selectComments(id);
      return json(rows.map((row) => ({
        ...row,
        source: renderMarkdown(row.source),
      })));
    },
    async createComment(context) {
      const session = await getSession(context.request);
      if (!session) return unauthorized();
      const id = routeId(context.params.postId);
      const value = await body(context.request);
      if (!id || typeof value?.source !== "string" || value.source.length > 5000) {
        return json({ error: "Invalid comment" }, { status: 400 });
      }
      await db.insertComment({
        postId: id,
        userId: session.user.id,
        source: value.source,
      });
      return json({});
    },
    async deleteComment(context) {
      const session = await getSession(context.request);
      if (!session) return unauthorized();
      const id = routeId(context.params.commentId);
      if (!id) return json({ error: "Invalid commentId" }, { status: 400 });
      await db.deleteComment({ id, userId: session.user.id });
      return json({});
    },
    async like(context) {
      const session = await getSession(context.request);
      if (!session) return unauthorized();
      const postId = routeId(context.params.postId);
      if (!postId) return json({ error: "Invalid postId" }, { status: 400 });
      await db.insertLike({ userId: session.user.id, postId });
      return json({});
    },
    async unlike(context) {
      const session = await getSession(context.request);
      if (!session) return unauthorized();
      const postId = routeId(context.params.postId);
      if (!postId) return json({ error: "Invalid postId" }, { status: 400 });
      await db.deleteLike({ userId: session.user.id, postId });
      return json({});
    },
    async likeUsers(context) {
      const id = routeId(context.params.postId);
      if (!id) return json({ error: "Invalid postId" }, { status: 400 });
      return json(await db.selectLikeUsers(id));
    },
    async follow(context) {
      const session = await getSession(context.request);
      if (!session) return unauthorized();
      const userId = routeId(context.params.userId);
      if (!userId) return json({ error: "Invalid userId" }, { status: 400 });
      await db.insertFollow({ userId: session.user.id, followingUserId: userId });
      return json({});
    },
    async unfollow(context) {
      const session = await getSession(context.request);
      if (!session) return unauthorized();
      const userId = routeId(context.params.userId);
      if (!userId) return json({ error: "Invalid userId" }, { status: 400 });
      await db.deleteFollow({ userId: session.user.id, followingUserId: userId });
      return json({});
    },
    async followInfo(context) {
      const userId = routeId(context.params.userId);
      if (!userId) return json({ error: "Invalid userId" }, { status: 400 });
      const [following, followers, session] = await Promise.all([
        db.selectCountFollowing(userId),
        db.selectCountFollower(userId),
        getSession(context.request),
      ]);
      const isFollowing = session
        ? await db.judgeFollowing({ userId: session.user.id, followingUserId: userId })
        : false;
      return json({ following, followers, isFollowing });
    },
    async followingUsers(context) {
      const userId = routeId(context.params.userId);
      return userId
        ? json(await db.selectFollowingUsers(userId))
        : json({ error: "Invalid userId" }, { status: 400 });
    },
    async followerUsers(context) {
      const userId = routeId(context.params.userId);
      return userId
        ? json(await db.selectFollowerUsers(userId))
        : json({ error: "Invalid userId" }, { status: 400 });
    },
    async markdown(context) {
      const value = await body(context.request);
      if (typeof value?.source !== "string" || value.source.length > 10000) {
        return json({ error: "Invalid Markdown source" }, { status: 400 });
      }
      return json({ html: renderMarkdown(value.source, {}) });
    },
    async deleteAccount(context) {
      const session = await getSession(context.request);
      if (!session) return unauthorized();
      await db.deleteUser(session.user.id);
      await db.deleteSession(session);
      return json({}, {
        headers: {
          "Set-Cookie": "session=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax",
        },
      });
    },
  },
});

async function getPostsAfter(
  session: Awaited<ReturnType<typeof getSession>>,
  query: {
    userId?: number;
    following: boolean;
    liked: boolean;
    searchWord?: string;
    postId: number;
  },
) {
  let posts;
  if (query.userId) {
    posts = await db.selectUserPost({
      userId: query.userId,
      self: query.userId === session?.user.id,
      ltId: query.postId,
    });
  } else if (query.following && session) {
    posts = await db.selectFollowingUsersPosts({
      userId: session.user.id,
      ltId: query.postId,
    });
  } else if (query.liked && session) {
    posts = await db.selectLikedPosts({ userId: session.user.id, ltId: query.postId });
  } else if (query.searchWord) {
    posts = await db.selectPostsBySearchWord({
      searchWord: query.searchWord,
      postId: query.postId,
      loginUserId: session?.user.id ?? null,
    });
  } else {
    posts = await db.selectPosts(query.postId);
  }
  const likedIds = session
    ? await db.selectLikes({ userId: session.user.id, postIds: posts.map((post) => post.id) })
    : [];
  return posts.map((post) => ({
    ...post,
    source: renderMarkdown(post.source),
    liked: likedIds.includes(post.id),
  }));
}
