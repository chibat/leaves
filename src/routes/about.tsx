import { createFileRoute } from "@tanstack/react-router";

const commitHash = import.meta.env.PUBLIC_COMMIT_HASH || "unknown";
const buildTime = import.meta.env.PUBLIC_BUILD_TIME || "unknown";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About - Leaves" },
      { property: "og:url", content: "https://leaves.chiba.dev/" },
      { property: "og:title", content: "Leaves" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:site", content: "@tomofummy" },
      { name: "twitter:creator", content: "@tomofummy" },
      { name: "twitter:image", content: "https://leaves.chiba.dev/assets/img/icon-192x192.png" },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  const buildTimeDisplay = buildTime === "unknown"
    ? buildTime
    : new Date(buildTime).toISOString().replace("T", " ").replace(/\.\d{3}Z$/, " UTC");
  return (
    <main className="container">
      <h1>About</h1>
      <ul>
        <li>This site is a portfolio by <a href="https://chiba.dev" target="_blank" className="doc">@chibat</a>.</li>
        <li>It is a microblog platform that allows you to post in Markdown.</li>
        <li>You can sign in using your Google account.</li>
        <li><a href="https://leaves.chiba.dev/posts/75">How to write Markdown</a></li>
        <li><a href="https://leaves.chiba.dev/posts/177">The site previews YouTube URLs included in your posts.</a></li>
        <li>Production Runtime (built using the following free plan)
          <ul>
            <li><a href="https://workers.cloudflare.com/" target="_blank">Cloudflare Workers</a> (TypeScript at the Edge)</li>
            <li><a href="https://supabase.com/" target="_blank">Supabase</a> (Postgres database)</li>
            <li><a href="https://github.com/features/actions" target="_blank">GitHub Actions</a> (Build, Deploy and DB Backup)</li>
            <li>Google OAuth</li>
          </ul>
        </li>
        <li>Modules used
          <ul>
            <li>See package.json dependencies</li>
            <li><a href="https://tanstack.com/start" target="_blank">TanStack Start</a></li>
            <li><a href="https://react.dev/" target="_blank">React</a></li>
            <li><a href="https://getbootstrap.com/" target="_blank">Bootstrap</a></li>
          </ul>
        </li>
        <li><a href="https://github.com/chibat/leaves" target="_blank" className="doc">Source Code</a></li>
        <li><a href="https://zenn.dev/chiba/articles/md-sns-deno-fresh" target="_blank">Zenn article</a></li>
        <li><a href="/shortcuts">Keyboard Shortcuts</a></li>
        <li><a href="https://leaves.chiba.dev/posts/227">Leaves CLI</a></li>
        <li>Build
          <ul>
            {commitHash !== "unknown" && (
              <li>Commit: <a href={`https://github.com/chibat/leaves/commit/${commitHash}`} target="_blank" title={commitHash}>{commitHash.slice(0, 7)}</a></li>
            )}
            {buildTime !== "unknown" && <li title={buildTime}>Built: {buildTimeDisplay}</li>}
          </ul>
        </li>
      </ul>
    </main>
  );
}
