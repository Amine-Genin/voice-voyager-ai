import { createFileRoute } from "@tanstack/react-router";
import { Lobby } from "./duel";

export const Route = createFileRoute("/sortileges")({
  head: () => ({ meta: [{ title: "Parlami — Duel de sortilèges" }] }),
  component: () => (
    <Lobby gameType="spell_duel" backTo="/enfant"
      title="Duel de sortilèges"
      subtitle="Lance des sorts en les prononçant clairement pour blesser ton adversaire !" />
  ),
});
