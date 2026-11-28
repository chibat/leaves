const pageRows = 5;
let paginationObserver;

function initializePage() {
  paginationObserver?.disconnect();
  const feed = document.querySelector("[data-feed]");
  const loading = document.querySelector("[data-loading]");
  if (!feed || !loading) return;

  let busy = false;
  let done = feed.querySelectorAll(".postCard").length < pageRows;
  paginationObserver = new IntersectionObserver(async (entries) => {
    if (busy || done || !entries.some((entry) => entry.isIntersecting)) return;
    busy = true;
    loading.hidden = false;
    try {
      const cards = feed.querySelectorAll(".postCard");
      const last = cards[cards.length - 1];
      const params = new URLSearchParams();
      if (last) params.set("postId", last.dataset.postId);
      if (feed.dataset.feed === "following") params.set("following", "true");
      if (feed.dataset.feed === "liked") params.set("liked", "true");
      if (feed.dataset.feed === "user") params.set("userId", feed.dataset.userId);
      if (feed.dataset.feed === "search") params.set("searchWord", feed.dataset.searchWord);
      const posts = await requestJson(`/api/posts?${params}`);
      if (posts.length) {
        feed.querySelector("[data-post-list]").insertAdjacentHTML("beforeend", posts.map(postMarkup).join(""));
        window.hljs?.highlightAll();
      }
      done = posts.length < pageRows;
    } catch (error) {
      showError(error);
      done = true;
    } finally {
      busy = false;
      loading.hidden = true;
    }
  });
  const bottom = document.getElementById("bottom");
  if (bottom) paginationObserver.observe(bottom);
}

async function requestJson(url, method = "GET", data) {
  const response = await fetch(url, {
    method,
    headers: data === undefined ? {} : { "content-type": "application/json" },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error ?? `Request failed (${response.status})`);
  return result;
}

function showError(error) {
  console.error(error);
  let alert = document.querySelector("[data-request-error]");
  if (!alert) {
    alert = document.createElement("div");
    alert.className = "alert alert-danger container";
    alert.setAttribute("role", "alert");
    alert.dataset.requestError = "";
    document.body.prepend(alert);
  }
  alert.textContent = error instanceof Error ? error.message : String(error);
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function postMarkup(post) {
  const id = Number(post.id);
  const userId = Number(document.querySelector("[data-login-user-id]")?.dataset.loginUserId) || 0;
  const author = escapeHtml(post.name);
  const picture = escapeHtml(post.picture);
  const account = escapeHtml(post.account ?? post.user_id);
  const title = `Created at: ${new Date(post.created_at).toLocaleString()}, Updated at: ${new Date(post.updated_at).toLocaleString()}`;
  const likes = Number(post.likes);
  const comments = Number(post.comments);
  return `<article class="card mb-3 postCard" data-post-id="${id}" data-post-owner="${Number(post.user_id)}">
    <div class="card-header bg-transparent d-flex justify-content-between">
      <div><img src="${picture}" alt="" width="32" height="32" class="rounded-circle" referrerpolicy="no-referrer"><a class="ms-2 noDecoration" href="/users/${account}">${author}</a></div>
      <a class="noDecoration" href="/posts/${id}" title="${escapeHtml(title)}">${escapeHtml(new Date(post.updated_at).toLocaleString())}</a>
    </div>
    <div class="card-body">${post.draft ? '<span class="badge bg-danger mb-2">🔒 PRIVATE</span>' : ""}
      <div class="markdown-body">${post.source}</div>
      <div class="d-flex justify-content-between"><div>
        <a class="btn btn-outline-secondary btn-sm" href="/posts/${id}#comment">Comment</a>
        ${comments > 0 ? `<a class="ms-2 noDecoration" href="/posts/${id}">${comments} Comment${comments === 1 ? "" : "s"}</a>` : ""}
        <button class="btn btn-link p-0 ms-3" type="button" data-action="${post.liked ? "unlike" : "like"}" data-post-id="${id}" aria-label="${post.liked ? "Unlike" : "Like"}"><img src="/assets/img/${post.liked ? "heart-fill" : "heart"}.svg" alt="" width="20" height="20"></button>
        <button class="btn btn-link p-0 ms-2 noDecoration" type="button" data-action="like-users" data-post-id="${id}">${likes} Like${likes === 1 ? "" : "s"}</button>
      </div>${userId === Number(post.user_id) ? `<div><button class="btn btn-link p-0 me-2" type="button" data-action="delete-post" data-post-id="${id}" aria-label="Delete"><img src="/assets/img/trash-fill.svg" alt="" width="20" height="20"></button><a href="/posts/${id}/edit" aria-label="Edit"><img src="/assets/img/pencil-fill.svg" alt="" width="20" height="20"></a></div>` : ""}</div>
    </div>
  </article>`;
}

async function performAction(button) {
  const action = button.dataset.action;
  const postId = button.dataset.postId;
  if (action === "like" || action === "unlike") {
    if (!document.querySelector("[data-login-user-id]")?.dataset.loginUserId) {
      location.href = "/auth";
      return;
    }
    const liked = action === "like";
    await requestJson(`/api/posts/${postId}/like`, liked ? "POST" : "DELETE");
    button.dataset.action = liked ? "unlike" : "like";
    button.setAttribute("aria-label", liked ? "Unlike" : "Like");
    button.querySelector("img").src = `/assets/img/${liked ? "heart-fill" : "heart"}.svg`;
    const countButton = button.closest(".card-body").querySelector('[data-action="like-users"]');
    if (countButton) {
      const count = Number.parseInt(countButton.textContent, 10) || 0;
      const updated = Math.max(0, count + (liked ? 1 : -1));
      countButton.textContent = `${updated} Like${updated === 1 ? "" : "s"}`;
    }
    return;
  }
  if (action === "delete-post") {
    if (!confirm("Delete the post?")) return;
    await requestJson(`/api/posts/${postId}`, "DELETE");
    button.closest(".postCard").remove();
    return;
  }
  if (action === "delete-comment") {
    if (!confirm("Delete the comment?")) return;
    await requestJson(`/api/comments/${button.dataset.commentId}`, "DELETE");
    location.reload();
    return;
  }
  if (action === "follow" || action === "unfollow") {
    if (!document.querySelector("[data-login-user-id]")?.dataset.loginUserId) {
      location.href = "/auth";
      return;
    }
    const following = action === "follow";
    await requestJson(`/api/users/${button.dataset.userId}/follow`, following ? "POST" : "DELETE");
    button.dataset.action = following ? "unfollow" : "follow";
    button.textContent = following ? "Unfollow" : "Follow";
    button.className = following ? "btn btn-danger mb-2" : "btn btn-secondary mb-2";
    const followerCount = button.closest("main")?.querySelector("[data-follower-count]");
    if (followerCount) {
      const count = Number.parseInt(followerCount.textContent, 10) || 0;
      const updated = Math.max(0, count + (following ? 1 : -1));
      followerCount.textContent = `${updated} Follower${updated === 1 ? "" : "s"}`;
    }
    return;
  }
  if (action === "delete-account") {
    if (!confirm(`Delete the account for ${button.dataset.userName}? This cannot be undone.`)) return;
    await requestJson("/api/account", "DELETE");
    location.href = "/";
    return;
  }
  if (action === "like-users" || action === "following-users" || action === "follower-users") {
    const userId = button.dataset.userId;
    const url = action === "like-users"
      ? `/api/posts/${postId}/likes`
      : `/api/users/${userId}/${action === "following-users" ? "following" : "followers"}`;
    const users = await requestJson(url);
    showUsers(users, action === "like-users" ? "Likes" : action === "following-users" ? "Following" : "Followers");
  }
}

function showUsers(users, title) {
  document.querySelector("[data-users-modal]")?.remove();
  const modal = document.createElement("div");
  modal.dataset.usersModal = "";
  modal.className = "modal show d-block";
  modal.tabIndex = -1;
  modal.innerHTML = `<div class="modal-dialog"><div class="modal-content"><div class="modal-header"><h5 class="modal-title">${escapeHtml(title)}</h5><button type="button" class="btn-close" data-close-modal aria-label="Close"></button></div><div class="modal-body">${users.map((user) => `<div class="d-flex align-items-center mb-2"><img src="${escapeHtml(user.picture)}" alt="" width="32" height="32" class="rounded-circle me-2"><a href="/users/${Number(user.id)}">${escapeHtml(user.name)}</a></div>`).join("")}</div></div></div>`;
  document.body.append(modal);
}

document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const copyButton = event.target.closest(".copy-code-button");
  if (copyButton) void copyCode(copyButton).catch(showError);
  const button = event.target.closest("[data-action]");
  if (button) {
    button.disabled = true;
    void performAction(button).catch(showError).finally(() => {
      if (button.isConnected) button.disabled = false;
    });
  }
  if (event.target.closest("[data-close-modal]") || event.target.matches("[data-users-modal]")) {
    event.target.closest("[data-users-modal]")?.remove();
  }
  const tab = event.target.closest("[data-edit], [data-preview]");
  if (tab) void setPreview(tab).catch(showError);
});

document.addEventListener("submit", (event) => {
  const form = event.target.closest("[data-comment-form]");
  if (!form) return;
  event.preventDefault();
  const source = new FormData(form).get("source");
  if (typeof source !== "string" || source.length === 0) return;
  void requestJson(`/api/posts/${form.dataset.postId}/comments`, "POST", { source })
    .then(() => location.reload())
    .catch(showError);
});

async function setPreview(tab) {
  const form = tab.closest("form");
  const edit = form.querySelector("[data-edit]");
  const preview = form.querySelector("[data-preview]");
  const textarea = form.querySelector("textarea");
  const content = form.querySelector("[data-preview-content]");
  const showPreview = tab.hasAttribute("data-preview");
  edit.classList.toggle("active", !showPreview);
  preview.classList.toggle("active", showPreview);
  textarea.hidden = showPreview;
  content.hidden = !showPreview;
  if (showPreview) {
    const result = await requestJson("/api/markdown", "POST", { source: textarea.value });
    content.innerHTML = result.html;
    function refreshPage() {
      initializePage();
      window.hljs?.highlightAll();
    }

    refreshPage();
    window.navigation?.addEventListener("navigatesuccess", refreshPage);
  }
}

const copyResetTimers = new WeakMap();
async function copyCode(button) {
  const code = button.closest(".code-block")?.querySelector("pre > code");
  if (!code) throw new Error("Could not find code block for copy button.");
  let state;
  try {
    await navigator.clipboard.writeText(code.textContent ?? "");
    state = "copied";
    button.title = "Copied!";
    button.setAttribute("aria-label", "Copied");
  } catch (error) {
    console.error("Could not copy code to the clipboard.", error);
    state = "failed";
    button.title = "Copy failed";
    button.setAttribute("aria-label", "Copy failed");
  }
  button.dataset.copyState = state;
  clearTimeout(copyResetTimers.get(button));
  copyResetTimers.set(button, setTimeout(() => {
    delete button.dataset.copyState;
    button.title = "Copy code";
    button.setAttribute("aria-label", "Copy code");
    copyResetTimers.delete(button);
  }, 1500));
}
window.hljs?.highlightAll();

let waitingForG = false;
let gTimer;
document.addEventListener("keydown", (event) => {
  const isEditor = event.target instanceof HTMLTextAreaElement;
  const shortcutModifier = event.ctrlKey || event.metaKey;
  if (isEditor && shortcutModifier) {
    if (event.key.toLowerCase() === "p") {
      event.preventDefault();
      const preview = event.target.form?.querySelector("[data-preview]");
      if (preview) void setPreview(preview).catch(showError);
    } else if (event.key === "Enter") {
      event.preventDefault();
      event.target.form?.requestSubmit();
    } else if (event.key.toLowerCase() === "s" && event.target.form?.matches("[data-post-form]")) {
      event.preventDefault();
      event.target.form.requestSubmit();
    }
    return;
  }
  if (event.altKey || shortcutModifier || event.target instanceof Element && event.target.matches("input, textarea, select, [contenteditable=true]")) return;
  const key = event.key.toLowerCase();
  if (waitingForG) {
    waitingForG = false;
    clearTimeout(gTimer);
    const destinations = { a: "/about", h: "/", n: "/notification", l: "/likes", f: "/following" };
    if (key === "p") {
      const id = document.querySelector("[data-login-user-id]")?.dataset.loginUserId;
      if (id) location.href = `/users/${id}`;
    } else if (destinations[key]) location.href = destinations[key];
    return;
  }
  if (key === "g") {
    waitingForG = true;
    gTimer = setTimeout(() => waitingForG = false, 1000);
  } else if (key === "/") location.href = "/search";
  else if (key === "n") location.href = "/posts/new";
  else if (key === "?") location.href = "/shortcuts";
  else if (key === ".") window.scrollTo({ top: 0, behavior: "smooth" });
  else if (key === "j" || key === "k") {
    const cards = [...document.querySelectorAll(".postCard")];
    const current = cards.findIndex((card) => card.getBoundingClientRect().bottom > 0);
    const target = cards[Math.max(0, Math.min(cards.length - 1, current + (key === "j" ? 1 : -1)))];
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  } else if (key === "o") {
    const card = [...document.querySelectorAll(".postCard")].find((item) => item.getBoundingClientRect().bottom > 0);
    if (card) location.href = `/posts/${card.dataset.postId}`;
  } else if (key === "e") {
    const id = document.querySelector(".postCard")?.dataset.postId;
    const userId = document.querySelector("[data-login-user-id]")?.dataset.loginUserId;
    const ownerId = document.querySelector(".postCard")?.dataset.postOwner;
    if (id && userId && userId === ownerId) location.href = `/posts/${id}/edit`;
  }
});
