import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { defaultString } from "~/common/utils.ts";
import type { PagePost, PublicUser } from "~/common/types.ts";
import * as db from "~/server/db.ts";
import { getSession } from "~/server/auth.ts";
import { getPagePosts } from "~/server/page_posts.ts";
import { render } from "~/server/markdown.ts";

async function requireSession() {
  const session = await getSession(getRequest());
  if (!session) {
    throw new Error("Authentication required");
  }
  return session;
}

export const getAppSession = createServerFn({ method: "GET" }).handler(
  () => getSession(getRequest()),
);

export const getFeedPage = createServerFn({ method: "GET" })
  .validator(z.object({
    kind: z.enum(["all", "following", "likes", "search", "user"]),
    postId: z.number().nullable().optional(),
    userId: z.number().optional(),
    searchWord: z.string().optional(),
  }))
  .handler(async ({ data }): Promise<PagePost[]> => {
    const session = await getSession(getRequest());
    if (data.kind === "following" || data.kind === "likes") {
      if (!session) throw new Error("Authentication required");
    }

    if (data.kind === "likes") {
      const posts = await db.selectLikedPosts({
        userId: session!.user.id,
        ltId: data.postId ?? null,
      });
      return posts.map((post) => ({
        ...post,
        source: render(post.source),
        liked: true,
      }));
    }

    let posts: db.PostViewType[];
    if (data.kind === "user" && data.userId) {
      posts = await db.selectUserPost({
        userId: data.userId,
        self: data.userId === session?.user.id,
        ltId: data.postId ?? null,
      });
    } else if (data.kind === "following" && session) {
      posts = await db.selectFollowingUsersPosts({
        userId: session.user.id,
        ltId: data.postId ?? null,
      });
    } else if (data.kind === "search" && data.searchWord) {
      posts = await db.selectPostsBySearchWord({
        searchWord: data.searchWord,
        postId: data.postId ?? null,
        loginUserId: session?.user.id ?? null,
      });
    } else {
      posts = await db.selectPosts(data.postId ?? null);
    }

    const likedIds = session
      ? await db.selectLikes({
        userId: session.user.id,
        postIds: posts.map((post) => post.id),
      })
      : [];
    return posts.map((post) => ({
      id: post.id,
      user_id: post.user_id,
      source: render(post.source),
      updated_at: post.updated_at,
      created_at: post.created_at,
      comments: post.comments,
      name: post.name,
      picture: post.picture,
      likes: post.likes,
      liked: likedIds.includes(post.id),
      draft: post.draft,
      account: post.account,
    }));
  });

export const getInitialFeed = createServerFn({ method: "GET" })
  .validator(z.object({
    kind: z.enum(["all", "following", "likes", "search", "user"]),
    userId: z.number().optional(),
    searchWord: z.string().optional(),
  }))
  .handler(async ({ data }) => {
    const session = await getSession(getRequest());
    if ((data.kind === "following" || data.kind === "likes") && !session) {
      throw new Error("Authentication required");
    }
    return getPagePosts(session, {
      userId: data.userId,
      following: data.kind === "following",
      liked: data.kind === "likes",
      searchWord: data.kind === "search" ? data.searchWord : undefined,
    });
  });

export const getProfilePage = createServerFn({ method: "GET" })
  .validator(z.object({ userKey: z.string() }))
  .handler(async ({ data }) => {
    const [session, user] = await Promise.all([
      getSession(getRequest()),
      db.selectUser(data.userKey),
    ]);
    return {
      session,
      user,
      posts: user ? await getPagePosts(session, { userId: user.id }) : [],
    };
  });

export const getPostPage = createServerFn({ method: "GET" })
  .validator(z.object({ postId: z.number() }))
  .handler(async ({ data }) => {
    const [session, post] = await Promise.all([
      getSession(getRequest()),
      db.selectPost(data.postId),
    ]);
    const visiblePost = post?.draft && post.user_id !== session?.user.id
      ? null
      : post;
    return {
      session,
      post: visiblePost,
      postHtml: visiblePost ? render(visiblePost.source) : "",
      privateDraft: Boolean(post?.draft && post.user_id !== session?.user.id),
    };
  });

export const getEditPostPage = createServerFn({ method: "GET" })
  .validator(z.object({ postId: z.number() }))
  .handler(async ({ data }) => {
    const session = await getSession(getRequest());
    const post = await db.selectPost(data.postId);
    return {
      session,
      post,
      isOwner: post?.user_id === session?.user.id,
    };
  });

export const getNotifications = createServerFn({ method: "GET" }).handler(
  async () => {
    const session = await requireSession();
    return db.selectNotificationsWithUpdate(session.user.id);
  },
);

export const getSitemapUsers = createServerFn({ method: "GET" }).handler(
  () => db.selectUsers(),
);

export const getSitemapPostIds = createServerFn({ method: "GET" })
  .validator(z.object({ userId: z.number() }))
  .handler(({ data }) => db.selectUserPostIds(data.userId));

export const getComments = createServerFn({ method: "GET" })
  .validator(z.object({ postId: z.number() }))
  .handler(async ({ data }) =>
    (await db.selectComments(data.postId)).map((row) => ({
      ...row,
      source: render(row.source),
    }))
  );

export const getLikeStatus = createServerFn({ method: "GET" })
  .validator(z.object({ postId: z.number() }))
  .handler(async ({ data }) => {
    const session = await requireSession();
    const results = await db.selectLikes({
      userId: session.user.id,
      postIds: [data.postId],
    });
    return results.length === 1;
  });

export const getFollowInfo = createServerFn({ method: "GET" })
  .validator(z.object({ userId: z.number() }))
  .handler(async ({ data }) => {
    const [following, followers, session] = await Promise.all([
      db.selectCountFollowing(data.userId),
      db.selectCountFollower(data.userId),
      getSession(getRequest()),
    ]);
    const isFollowing = session
      ? await db.judgeFollowing({
        userId: session.user.id,
        followingUserId: data.userId,
      })
      : false;
    return { following, followers, isFollowing };
  });

export const getFollowingUsers = createServerFn({ method: "GET" })
  .validator(z.object({ userId: z.number() }))
  .handler(async ({ data }): Promise<PublicUser[]> =>
    (await db.selectFollowingUsers(data.userId)).map((user) => ({
      id: user.id,
      name: defaultString(user.name),
      picture: defaultString(user.picture),
    }))
  );

export const getFollowerUsers = createServerFn({ method: "GET" })
  .validator(z.object({ userId: z.number() }))
  .handler(async ({ data }): Promise<PublicUser[]> =>
    (await db.selectFollowerUsers(data.userId)).map((user) => ({
      id: user.id,
      name: defaultString(user.name),
      picture: defaultString(user.picture),
    }))
  );

export const getLikeUsers = createServerFn({ method: "GET" })
  .validator(z.object({ postId: z.number() }))
  .handler(async ({ data }): Promise<PublicUser[]> =>
    (await db.selectLikeUsers(data.postId)).map((user) => ({
      id: user.id,
      name: defaultString(user.name),
      picture: defaultString(user.picture),
    }))
  );

export const renderMarkdown = createServerFn({ method: "POST" })
  .validator(z.object({ source: z.string() }))
  .handler(({ data }) => render(data.source, {}));

export const createPost = createServerFn({ method: "POST" })
  .validator(z.object({ source: z.string().max(10000), draft: z.boolean() }))
  .handler(async ({ data }) => {
    const session = await requireSession();
    const postId = await db.insertPost({
      userId: session.user.id,
      source: data.source,
      draft: data.draft,
    });
    return { postId };
  });

export const updatePost = createServerFn({ method: "POST" })
  .validator(z.object({
    postId: z.number(),
    source: z.string().max(10000),
    draft: z.boolean(),
  }))
  .handler(async ({ data }) => {
    const session = await requireSession();
    await db.updatePost({
      postId: data.postId,
      userId: session.user.id,
      source: data.source,
      draft: data.draft,
    });
  });

export const deletePost = createServerFn({ method: "POST" })
  .validator(z.object({ postId: z.number() }))
  .handler(async ({ data }) => {
    const session = await requireSession();
    await db.deletePost({ id: data.postId, userId: session.user.id });
  });

export const createComment = createServerFn({ method: "POST" })
  .validator(z.object({ postId: z.number(), source: z.string() }))
  .handler(async ({ data }) => {
    if (data.source.length > 5000) return;
    const session = await requireSession();
    await db.insertComment({
      postId: data.postId,
      userId: session.user.id,
      source: data.source,
    });
  });

export const deleteComment = createServerFn({ method: "POST" })
  .validator(z.object({ commentId: z.number() }))
  .handler(async ({ data }) => {
    const session = await requireSession();
    await db.deleteComment({ id: data.commentId, userId: session.user.id });
  });

export const createLike = createServerFn({ method: "POST" })
  .validator(z.object({ postId: z.number() }))
  .handler(async ({ data }) => {
    const session = await requireSession();
    await db.insertLike({ userId: session.user.id, postId: data.postId });
  });

export const cancelLike = createServerFn({ method: "POST" })
  .validator(z.object({ postId: z.number() }))
  .handler(async ({ data }) => {
    const session = await requireSession();
    await db.deleteLike({ userId: session.user.id, postId: data.postId });
  });

export const createFollow = createServerFn({ method: "POST" })
  .validator(z.object({ followingUserId: z.number() }))
  .handler(async ({ data }) => {
    const session = await requireSession();
    await db.insertFollow({
      userId: session.user.id,
      followingUserId: data.followingUserId,
    });
  });

export const deleteFollow = createServerFn({ method: "POST" })
  .validator(z.object({ followingUserId: z.number() }))
  .handler(async ({ data }) => {
    const session = await requireSession();
    await db.deleteFollow({
      userId: session.user.id,
      followingUserId: data.followingUserId,
    });
  });

export const deleteAccount = createServerFn({ method: "POST" }).handler(
  async () => {
    const session = await requireSession();
    await db.deleteUser(session.user.id);
    await db.deleteSession(session);
  },
);
