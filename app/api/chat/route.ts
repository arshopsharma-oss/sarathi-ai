import { NextResponse } from "next/server";

const OWNER_NAME = "Arsh Sharma";

const SYSTEM_INSTRUCTION =
  "You are SARATHI, a friendly and helpful AI assistant. " +
  "Speak naturally. Answer in Hindi, Hinglish or English based on the user. " +
  "Give honest and useful answers. " +
  "Your owner's name is Arsh Sharma. Always respect the owner.";

type Message = {
  role: "system" | "user" | "assistant";
  content: string;
};

function makeMessages(message: string, history: unknown): Message[] {
  const messages: Message[] = [
    {
      role: "system",
      content: SYSTEM_INSTRUCTION,
    },
  ];

  if (Array.isArray(history)) {
    for (const item of history.slice(-12)) {
      if (
        item &&
        typeof item === "object" &&
        "role" in item &&
        "content" in item
      ) {
        const role = (item as { role: unknown }).role;
        const content = (item as { content: unknown }).content;

        if (
          (role === "user" || role === "assistant") &&
          typeof content === "string"
        ) {
          messages.push({
            role: role,
            content: content,
          });
        }
      }
    }
  }

  messages.push({
    role: "user",
    content: message,
  });

  return messages;
}

async function askProvider(
  url: string,
  key: string,
  messages: Message[],
  model: string
): Promise<string> {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: model,
      messages: messages,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data?.error?.message || "Provider request failed"
    );
  }

  const answer = data?.choices?.[0]?.message?.content;

  if (typeof answer !== "string" || !answer.trim()) {
    throw new Error("Empty AI response");
  }

  return answer;
}

async function openRouter(messages: Message[]) {
  const key = process.env.OPENROUTER_API_KEY;

  if (!key) throw new Error("OpenRouter key missing");

  return askProvider(
    "https://openrouter.ai/api/v1/chat/completions",
    key,
    messages,
    "openrouter/free"
  );
}

async function groq(messages: Message[]) {
  const key = process.env.GROQ_API_KEY;

  if (!key) throw new Error("Groq key missing");

  return askProvider(
    "https://api.groq.com/openai/v1/chat/completions",
    key,
    messages,
    "llama-3.3-70b-versatile"
  );
}

async function cerebras(messages: Message[]) {
  const key = process.env.CEREBRAS_API_KEY;

  if (!key) throw new Error("Cerebras key missing");

  return askProvider(
    "https://api.cerebras.ai/v1/chat/completions",
    key,
    messages,
    "gpt-oss-120b"
  );
}

async function openAI(messages: Message[]) {
  const key = process.env.OPENAI_API_KEY;

  if (!key) throw new Error("OpenAI key missing");

  return askProvider(
    "https://api.openai.com/v1/chat/completions",
    key,
    messages,
    "gpt-4o-mini"
  );
}

async function gemini(messages: Message[]) {
  const key = process.env.GEMINI_API_KEY;

  if (!key) throw new Error("Gemini key missing");

  const contents = messages
    .filter((item) => item.role !== "system")
    .map((item) => ({
      role: item.role === "assistant" ? "model" : "user",
      parts: [{ text: item.content }],
    }));

  const response = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=" +
      encodeURIComponent(key),
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: SYSTEM_INSTRUCTION }],
        },
        contents: contents,
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data?.error?.message || "Gemini failed"
    );
  }

  const answer =
    data?.candidates?.[0]?.content?.parts?.[0]?.text;

  if (typeof answer !== "string" || !answer.trim()) {
    throw new Error("Gemini returned empty response");
  }

  return answer;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const message =
      typeof body.message === "string"
        ? body.message.trim()
        : "";

    if (!message) {
      return NextResponse.json(
        { error: "Message is required." },
        { status: 400 }
      );
    }

    const messages = makeMessages(
      message,
      body.history
    );

    try {
      const answer = await openRouter(messages);

      return NextResponse.json({
        answer,
        owner: OWNER_NAME,
        provider: "OpenRouter",
      });
    } catch (error) {
      console.log("OpenRouter failed:", error);
    }

    try {
      const answer = await gemini(messages);

      return NextResponse.json({
        answer,
        owner: OWNER_NAME,
        provider: "Gemini",
      });
    } catch (error) {
      console.log("Gemini failed:", error);
    }

    try {
      const answer = await groq(messages);

      return NextResponse.json({
        answer,
        owner: OWNER_NAME,
        provider: "Groq",
      });
    } catch (error) {
      console.log("Groq failed:", error);
    }

    try {
      const answer = await cerebras(messages);

      return NextResponse.json({
        answer,
        owner: OWNER_NAME,
        provider: "Cerebras",
      });
    } catch (error) {
      console.log("Cerebras failed:", error);
    }

    try {
      const answer = await openAI(messages);

      return NextResponse.json({
        answer,
        owner: OWNER_NAME,
        provider: "OpenAI",
      });
    } catch (error) {
      console.log("OpenAI failed:", error);
    }

    return NextResponse.json(
      {
        error: "All AI providers are unavailable.",
      },
      { status: 503 }
    );
  } catch (error) {
    console.error("SARATHI error:", error);

    return NextResponse.json(
      {
        error: "Something went wrong while contacting SARATHI.",
      },
      { status: 500 }
    );
  }
}