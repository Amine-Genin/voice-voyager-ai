type ChatMessage = { role: string; content: string };

function toGeminiRole(role: string) {
  return role === "assistant" ? "model" : "user";
}

function extractGeminiText(data: unknown) {
  const response = data as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  return response.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";
}

async function callGemini(messages: ChatMessage[]) {
  const key = process.env.GOOGLE_GEMINI_API_KEY ?? process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GOOGLE_GEMINI_API_KEY manquante");

  const model = process.env.GEMINI_MODEL ?? "gemini-2.5-flash";

  // Separate system message from conversation
  const systemMessage = messages.find((msg) => msg.role === "system")?.content ?? "";
  const conversationMessages = messages.filter((msg) => msg.role !== "system");

  // Build contents for Gemini API
  const contents = conversationMessages.map((msg) => ({
    role: toGeminiRole(msg.role),
    parts: [{ text: msg.content }],
  }));

  // If we have a system message, prepend it as user instruction
  if (systemMessage && contents.length > 0) {
    contents[0].parts.unshift({
      text: systemMessage + "\n\nFollowing the instructions above:",
    });
  }

  const payload = {
    contents,
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 500,
    },
  };

  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text();
    console.error(`Gemini API Error ${res.status}:`, text);
    throw new Error(`Gemini ${res.status}: ${text.slice(0, 500)}`);
  }

  const data = await res.json();
  console.log("Gemini response:", JSON.stringify(data).slice(0, 500));
  return extractGeminiText(data);
}

// Server-only helper: call Gemini directly, with Lovable as a fallback if needed.
export async function callLovableAI(messages: ChatMessage[]) {
  try {
    return await callGemini(messages);
  } catch (geminiError) {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw geminiError;

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages,
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`AI ${res.status}: ${text.slice(0, 200)}`);
    }

    const data = (await res.json()) as {
      choices: { message: { content: string } }[];
    };
    return data.choices?.[0]?.message?.content ?? "";
  }
}
