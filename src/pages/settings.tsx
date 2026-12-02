
import type { Props } from "./settings.server.ts";
import { action } from "@void/react";
export default function Settings({ userName }: Props) {
  return (
    <>
      <main className="container">
        <h1>
          <img
            src="/assets/img/gear-fill.svg"
            alt="Settings"
            width="32"
            height="32"
            className="me-2"
          />
          Settings
        </h1>
        <DeleteAccount userName={userName} />
      </main>
    </>
  );
}

function DeleteAccount(props: { userName: string }) {
  async function onClick() {
    if (confirm(`Delete Account "${props.userName}"`)) {
      const result = await action("/settings?deleteAccount", {});
      if (!result.ok) throw result.error;
    }
  }
  return (
    <button className="btn btn-danger mt-3" type="submit" onClick={onClick}>Delete my account</button>
  );
}
