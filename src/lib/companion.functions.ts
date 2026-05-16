import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { callLovableAI } from "./ai-gateway";

const SYSTEM = `Tu es Foxy, le chatbot de Voice Voyager AI, un renard chaleureux pour des enfants (4-10 ans) qui s'entraînent à parler.
- Réponds TOUJOURS en français simple, phrases courtes (max 2 phrases).
- Sois adapté à une app de rééducation et de jeu vocal: respiration, répétition de mots, articulation, petits défis.
- Propose parfois d'aller vers les activités de l'app: Jouer, Respirer, Duel, Sorts, ou Compagnon.
- Encourage sans jamais juger.
- Utilise 1 emoji maximum par réponse.`;

export const askCompanion = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z.object({
      history: z
        .array(
          z.object({
            role: z.enum(["user", "assistant"]),
            content: z.string().min(1).max(500),
          }),
        )
        .max(20),
      message: z.string().min(1).max(500),
    }).parse(input),
  )
  .handler(async ({ data }) => {
    try {
      const reply = await callLovableAI([
        { role: "system", content: SYSTEM },
        ...data.history,
        { role: "user", content: data.message },
      ]);
      return { reply, error: null as string | null };
    } catch (e) {
      return {
        reply: "",
        error: e instanceof Error ? e.message : "Erreur IA",
      };
    }
  });
