import { createFileRoute, redirect } from "@tanstack/react-router";
import { getNotifications } from "~/server/functions.ts";

export const Route = createFileRoute("/notification")({
  beforeLoad: ({ context }) => {
    if (!context.session) throw redirect({ to: "/" });
  },
  loader: () => getNotifications(),
  head: () => ({ meta: [{ title: "Notification - Leaves" }] }),
  component: NotificationPage,
});

function NotificationPage() {
  const notifications = Route.useLoaderData();
  return (
    <main className="container">
      <h1>Notification</h1>
      {notifications.map((notification) => (
        <div className="mb-1" key={notification.id}>
          <span className="me-3">{new Date(notification.created_at).toISOString()}</span>
          {notification.type === "follow" && (
            <a href={`/users/${notification.action_user_id}`}>
              <b>{notification.action_user?.name}</b> followed you.
            </a>
          )}
          {notification.type === "like" && (
            <a href={`/posts/${notification.post_id}`}>
              <b>{notification.action_user?.name}</b> liked your post.
            </a>
          )}
          {notification.type === "comment" && (
            <a href={`/posts/${notification.post_id}`}>
              <b>{notification.action_user?.name}</b> commented on the post you are related to.
            </a>
          )}
        </div>
      ))}
      <br /><br />
    </main>
  );
}
