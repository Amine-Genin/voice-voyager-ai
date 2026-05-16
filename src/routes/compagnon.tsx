import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Send, Mic } from "lucide-react";
import { AppNav } from "@/components/AppNav";
import { askCompanion } from "@/lib/companion.functions";
import { isSpeechSupported, listenOnce, speak } from "@/lib/speech";
import { recordSession } from "@/lib/sessions.functions";
import mascot from "@/assets/mascot.png";

export const Route = createFileRoute("/compagnon")({
  component: CompagnonPage,
});

type Msg = { role: "user" | "assistant"; content: string };

function CompagnonPage() {
  const ask = useServerFn(askCompanion);
  const record = useServerFn(recordSession);
  const sessionStart = useRef<number>(Date.now());
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      content: "Coucou ! Moi c'est Foxy 🦊 Tu veux jouer avec les mots ?",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [micOn, setMicOn] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, loading]);

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    const newHistory: Msg[] = [...messages, { role: "user", content: trimmed }];
    setMessages(newHistory);
    setInput("");
    setLoading(true);
    const res = await ask({
      data: {
        history: messages.slice(-10),
        message: trimmed,
      },
    });
    setLoading(false);
    if (res.error) {
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: "Oups, j'ai un petit souci 🦊 Réessaye dans un instant.",
        },
      ]);
      return;
    }
    setMessages((m) => [...m, { role: "assistant", content: res.reply }]);
    speak(res.reply);
    const dur = Math.round((Date.now() - sessionStart.current) / 1000);
    record({ data: {
      type: "compagnon",
      score: 80,
      duration_sec: Math.max(1, dur),
      detail: trimmed.slice(0, 60),
    }}).catch(() => {});
    sessionStart.current = Date.now();
  };

  const handleMic = async () => {
    if (!isSpeechSupported()) return;
    setMicOn(true);
    try {
      const r = await listenOnce("fr-FR");
      await send(r.transcript);
    } catch {
      // ignore
    } finally {
      setMicOn(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <AppNav />
      <main className="flex-1 mx-auto w-full max-w-2xl px-4 py-6 flex flex-col">
        <div className="flex items-center gap-3">
          <img src={mascot} alt="Foxy" className="h-14 w-14 animate-float" />
          <div>
            <h1 className="text-2xl font-bold">Foxychat, ton compagnon</h1>
            <p className="text-sm text-muted-foreground">
              Parle-lui ou écris-lui, il t'écoute toujours.
            </p>
          </div>
        </div>

        <div
          ref={scrollRef}
          className="flex-1 mt-6 space-y-3 overflow-y-auto rounded-3xl bg-card p-4 shadow-soft min-h-[400px] max-h-[60vh]"
        >
          {messages.map((m, i) => (
            <div
              key={i}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                  m.role === "user"
                    ? "bg-primary text-primary-foreground rounded-br-sm"
                    : "bg-muted text-foreground rounded-bl-sm"
                }`}
              >
                {m.content}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="rounded-2xl rounded-bl-sm bg-muted px-4 py-3 text-sm flex gap-1">
                <span className="h-2 w-2 rounded-full bg-foreground/40 animate-bounce" />
                <span
                  className="h-2 w-2 rounded-full bg-foreground/40 animate-bounce"
                  style={{ animationDelay: "0.15s" }}
                />
                <span
                  className="h-2 w-2 rounded-full bg-foreground/40 animate-bounce"
                  style={{ animationDelay: "0.3s" }}
                />
              </div>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="mt-4 flex gap-2"
        >
          <button
            type="button"
            onClick={handleMic}
            disabled={micOn}
            className={`rounded-2xl px-4 bg-accent text-accent-foreground shadow-soft hover:scale-105 transition disabled:opacity-60 ${micOn ? "animate-pulse" : ""}`}
            aria-label="Parler"
          >
            <Mic className="h-5 w-5" />
          </button>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Écris à Foxy…"
            className="flex-1 rounded-2xl border border-border bg-background px-4 py-3 outline-none focus:ring-2 focus:ring-ring"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="rounded-2xl bg-primary text-primary-foreground px-4 font-semibold shadow-soft disabled:opacity-50"
          >
            <Send className="h-5 w-5" />
          </button>
        </form>
      </main>
    </div>
  );
}
