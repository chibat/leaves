import { Link } from "@void/react";

export default function About() {
  const commitHash = import.meta.env.PUBLIC_COMMIT_HASH || "unknown";
  const commitHashShort = commitHash === "unknown"
    ? commitHash
    : commitHash.slice(0, 7);
  const buildTime = import.meta.env.PUBLIC_BUILD_TIME || "unknown";
  const buildTimeDisplay = buildTime === "unknown"
    ? buildTime
    : new Date(buildTime).toISOString()
      .replace("T", " ")
      .replace(/\.\d{3}Z$/, " UTC");

  return (
    <>
      <title>About - Leaves</title>
      <meta name="description" content="Learn about Leaves, a microblogging service for sharing Markdown posts." />
      <link rel="canonical" href="https://leaves.chiba.dev/about" />
      <meta property="og:url" content="https://leaves.chiba.dev/about" />
      <meta property="og:title" content="About - Leaves" />
      <meta property="og:description" content="Learn about Leaves, a microblogging service for sharing Markdown posts." />
      <meta name="twitter:card" content="summary" />
      <meta name="twitter:site" content="@tomofummy" />
      <meta name="twitter:creator" content="@tomofummy" />
      <meta
        name="twitter:image"
        content="https://leaves.chiba.dev/assets/img/icon-192x192.png"
      />
      <main className="container">
        <h1>About</h1>
        <ul>
          <li>
            This site is a portfolio by{" "}
            <a href="https://chiba.dev" target="_blank" className="doc">
              @chibat
            </a>.
          </li>
          <li>It is a microblog platform that allows you to post in Markdown.</li>
          <li>You can sign in using your Google account.</li>
          <li><a href="https://leaves.chiba.dev/posts/75">How to write Markdown</a></li>
          <li>
            <a href="https://leaves.chiba.dev/posts/177">
              The site previews YouTube URLs included in your posts.
            </a>
          </li>
          <li>
            Production Runtime (built using the following free plan)
            <ul>
              <li>
                <a href="https://workers.cloudflare.com/" target="_blank">
                  Cloudflare Workers
                </a>{" "}
                (TypeScript at the Edge)
              </li>
              <li><a href="https://supabase.com/" target="_blank">Supabase</a> (Postgres database)</li>
              <li>
                <a href="https://github.com/features/actions" target="_blank">
                  GitHub Actions
                </a>{" "}
                (
                <a href="https://void.cloud/" target="_blank">
                  Build and deploy with Void
                </a>{" "}
                and{" "}
                <a
                  href="https://supabase.com/docs/guides/cli/github-action/backups"
                  target="_blank"
                >
                  DB Backup
                </a>)
              </li>
              <li>Google OAuth</li>
            </ul>
          </li>
          <li>
            Modules used
            <ul>
              <li>See package.json dependencies</li>
              <li><a href="https://getbootstrap.com/" target="_blank">Bootstrap</a></li>
            </ul>
          </li>
          <li>
            <a href="https://github.com/chibat/leaves" target="_blank" className="doc">
              Source Code
            </a>
          </li>
          <li>
            <a href="https://zenn.dev/chiba/articles/md-sns-deno-fresh" target="_blank">
              Zenn article
            </a>
          </li>
          <li><Link href="/shortcuts">Keyboard Shortcuts</Link></li>
          <li><a href="https://leaves.chiba.dev/posts/227">Leaves CLI</a></li>
          <li>
            Build
            <ul>
              {commitHash !== "unknown" && (
                <li>
                  Commit:{" "}
                  <a
                    href={`https://github.com/chibat/leaves/commit/${commitHash}`}
                    target="_blank"
                    title={commitHash}
                  >
                    {commitHashShort}
                  </a>
                </li>
              )}
              {buildTime !== "unknown" && (
                <li title={buildTime}>Built: {buildTimeDisplay}</li>
              )}
            </ul>
          </li>
        </ul>
      </main>
    </>
  );
}
