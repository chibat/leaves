import { createFileRoute } from "@tanstack/react-router";
import { getSession } from "~/server/auth.ts";
import { deleteSession } from "~/server/db.ts";

export const Route = createFileRoute("/signout")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const session = await getSession(request);
        if (session) await deleteSession(session);
        return new Response(null, {
          status: 307,
          headers: {
            Location: "/",
            "Set-Cookie": "session=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax",
          },
        });
      },
    },
  },
});
