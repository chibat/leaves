import type { Handle, RemixNode } from "remix/component";
import type { AppUser } from "../../src/server/db.ts";

type PageFrameProps = {
  user?: Pick<AppUser, "id" | "name" | "picture" | "notification" | "account">;
  children?: RemixNode;
};

export function PageFrame(handle: Handle<PageFrameProps>) {
  return () => (
    <>
      <nav class="navbar navbar-expand-lg mb-3 bg-white border-bottom">
        <div class="container-fluid">
          <img src="/assets/img/icon-192x192.png" width="39" class="me-2" alt="Leaves" />
          <a class="navbar-brand" href="/">Leaves</a>
          <button
            class="navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#navbarSupportedContent"
            aria-controls="navbarSupportedContent"
            aria-expanded="false"
            aria-label="Toggle navigation"
          >
            <span class="navbar-toggler-icon"></span>
          </button>
          <div class="collapse navbar-collapse" id="navbarSupportedContent">
            <ul class="navbar-nav me-auto mb-2 mb-lg-0">
              <li class="nav-item"><a class="nav-link" href="/">Home</a></li>
              {handle.props.user && <li class="nav-item"><a class="nav-link" href="/following">Following</a></li>}
              <li class="nav-item"><a class="nav-link" href="/about">About</a></li>
            </ul>
            <ul class="navbar-nav mb-2 mb-lg-0">
              <li class="nav-item"><a class="nav-link" href="/search">Search</a></li>
              <li class="nav-item"><a class="nav-link" href="/shortcuts">Keyboard Shortcuts</a></li>
              <li class="nav-item"><a class="nav-link" href="/posts/new" data-rmx-document={handle.props.user ? undefined : ""}>New Post</a></li>
              {handle.props.user && (
                <>
                  <li class="nav-item">
                    <a class="nav-link" href="/notification" aria-label="Notification">
                      <img src={handle.props.user.notification ? "/assets/img/bell2.png" : "/assets/img/bell.png"} width="20" alt="" />
                    </a>
                  </li>
                  <li class="nav-item dropdown">
                    <a class="nav-link dropdown-toggle" href="#" data-bs-toggle="dropdown" aria-expanded="false" data-rmx-document="">
                      <img
                        src={handle.props.user.picture ?? "/assets/img/icon-192x192.png"}
                        alt="mdo"
                        width="32"
                        height="32"
                        class="rounded-circle"
                        referrerPolicy="no-referrer"
                      />
                    </a>
                    <ul class="dropdown-menu dropdown-menu-end">
                      <li><a class="dropdown-item" href={`/users/${handle.props.user.account ?? handle.props.user.id}`}>Profile</a></li>
                      <li><a class="dropdown-item" href="/likes">Likes</a></li>
                      <li><a class="dropdown-item" href="/settings">Settings</a></li>
                      <li><hr class="dropdown-divider" /></li>
                      <li><a class="dropdown-item" href="/signout">Sign out</a></li>
                    </ul>
                  </li>
                </>
              )}
              {!handle.props.user && <li class="nav-item"><a class="nav-link" href="/auth" data-rmx-document="">Sign in</a></li>}
            </ul>
          </div>
        </div>
      </nav>
      <div data-login-user-id={handle.props.user?.id}>
        {handle.props.children}
      </div>
    </>
  );
}
