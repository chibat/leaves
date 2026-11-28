import { createFileRoute } from "@tanstack/react-router";

const shortcuts = [
  ["Keyboard Shortcuts", "?"], ["Search", "/"], ["New Post", "n"],
  ["Scroll to top", "."], ["Next Post", "j"], ["Previous Post", "k"],
  ["Open Post", "o"], ["Edit Post", "e"], ["About", "ga"], ["Home", "gh"],
  ["Notification", "gn"], ["Liked", "gl"], ["Following", "gf"], ["Profile", "gp"],
  ["Send/Save Post", "(CTRL|⌘)+Enter, (CTRL|⌘)+s"],
  ["Switch between Preview and Edit", "(CTRL|⌘)+p"],
];

export const Route = createFileRoute("/shortcuts")({
  head: () => ({
    meta: [
      { title: "Keyboard Shortcuts - Leaves" },
      { property: "og:url", content: "https://leaves.chiba.dev/" },
      { property: "og:title", content: "Leaves" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:site", content: "@tomofummy" },
      { name: "twitter:creator", content: "@tomofummy" },
      { name: "twitter:image", content: "https://leaves.chiba.dev/assets/img/icon-192x192.png" },
    ],
  }),
  component: () => (
    <main className="container shortcuts-page">
      <h1>
        <img src="/assets/img/question-circle-fill.svg" alt="" width="32" height="32" className="me-2" />
        Keyboard Shortcuts
      </h1>
      <div className="markdown-body">
        <table>
          <thead><tr><th>Action</th><th>Mappings</th></tr></thead>
          <tbody>
            {shortcuts.map(([action, mapping]) => <tr key={action}><td>{action}</td><td>{mapping}</td></tr>)}
          </tbody>
        </table>
      </div>
    </main>
  ),
});
