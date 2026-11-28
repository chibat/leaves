import { useState } from "react";
import { deleteAccount } from "~/server/functions.ts";

export default function DeleteAccount(props: { userName: string }) {
  const [error, setError] = useState<string>();

  async function onClick() {
    if (!confirm(`Delete Account "${props.userName}"`)) return;
    try {
      await deleteAccount();
      location.href = "/signout";
    } catch (cause) {
      console.error("Could not delete account.", cause);
      setError("Could not delete account. Please try again.");
    }
  }

  return (
    <>
      {error && <div className="alert alert-danger mt-3" role="alert">{error}</div>}
      <button className="btn btn-danger mt-3" type="button" onClick={onClick}>
        Delete my account
      </button>
    </>
  );
}
