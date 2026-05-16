import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/foxychat")({
  beforeLoad: () => {
    throw redirect({ to: "/compagnon" });
  },
});