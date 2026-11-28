import { bind, unbind } from "mousetrap";
import { getAppSession } from "~/server/functions.ts";

type ShortcutPath =
  | "/search"
  | "/posts/new"
  | "/shortcuts"
  | "/about"
  | "/"
  | "/notification"
  | "/likes"
  | "/following";

const shortcuts = [
  "/", "n", "?", ".", "g a", "g h", "g n", "g l", "g f", "g p",
];

export function shortcut(
  navigate: (path: ShortcutPath) => void,
  navigateProfile: (path: string) => void,
) {
  bind("/", () => {
    navigate("/search");
  });
  bind("n", () => {
    navigate("/posts/new");
  });
  bind("?", () => {
    navigate("/shortcuts");
  });
  bind(".", () => {
    window.scroll({ top: 0, behavior: "smooth" });
  });
  bind("g a", () => {
    navigate("/about");
  });
  bind("g h", () => {
    navigate("/");
  });
  bind("g n", () => {
    navigate("/notification");
  });
  bind("g l", () => {
    navigate("/likes");
  });
  bind("g f", () => {
    navigate("/following");
  });
  bind("g p", () => {
    void getAppSession().then((session) => {
      if (session?.user.id) {
        navigateProfile(`/users/${session.user.account ?? session.user.id}`);
      }
    }).catch((error: unknown) => {
      console.error("Could not load the current user profile.", error);
    });
  });

  return () => shortcuts.forEach((key) => unbind(key));
}
