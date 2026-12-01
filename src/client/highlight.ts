export async function highlightCodeBlocks() {
  if (!document.querySelector("pre code")) return;

  const { default: hljs } = await import("highlight.js/lib/common");
  hljs.highlightAll();
}
