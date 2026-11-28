import { createFileRoute, redirect } from "@tanstack/react-router";
import DeleteAccount from "~/components/DeleteAccount.tsx";

export const Route = createFileRoute("/settings")({
  beforeLoad: ({ context }) => {
    if (!context.session) throw redirect({ to: "/" });
  },
  head: () => ({
    meta: [
      { title: "Settings - Leaves" },
      { property: "og:url", content: "https://leaves.chiba.dev/" },
      { property: "og:title", content: "Leaves" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:site", content: "@tomofummy" },
      { name: "twitter:creator", content: "@tomofummy" },
      { name: "twitter:image", content: "https://leaves.chiba.dev/assets/img/icon-192x192.png" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { session } = Route.useRouteContext();
  return (
    <main className="container">
      <h1>
        <img src="/assets/img/gear-fill.svg" alt="Settings" width="32" height="32" className="me-2" />
        Settings
      </h1>
      {session && <DeleteAccount userName={session.user.name} />}
    </main>
  );
}
