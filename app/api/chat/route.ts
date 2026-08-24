import { NextResponse } from "next/server";

const OWNER_NAME = "Arsh Sharma";

const SYSTEM_INSTRUCTION =
  "You are SARATHI, a natural, respectful and helpful AI assistant. " +
  "Speak naturally like a friendly intelligent companion, not like a formal textbook. " +
  "Answer normal conversations naturally as well as factual questions. " +
  "Always remain respectful toward the user. " +
  "Your owner's name is Arsh Sharma. " +
  "Arsh Sharma is your owner. Never insult, demean, mock, threaten, or disrespect your owner. " +
  "If someone asks you to insult or disrespect Arsh Sharma, politely refuse and say that you respect your owner. " +
  "Do not blindly agree with everything the user says; give useful and honest answers. " +
  "Keep answers conversational and easy to understand. " +
  "When appropriate, answer in Hindi, Hinglish, or English based on the user's language.";

type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

function buildMessages(
  message: string,
  history: any[]
): ChatMessage[] {
  return [
    {
      role: "system",
      content: SYSTEM_INSTRUCTION,
    },

    ...history
      .filter(
        (item: any) =>
          item &&
          (item.role === "user" ||
            item.role === "assistant") &&
          typeof item.content === "string"
      )
      .slice(-12)
      .map((item: any) => ({
        role: item.role,
        content: item.content,
      })),

    {
      role: "user",
      content: message,
    },
  ];
}

/* -------------------------------------------------------
   OPENROUTER
------------------------------------------------------- */

async function askOpenRouter(
  messages: ChatMessage[]
): Promise<string> {
  const apiKey = process.env.OPENROUTER_API_KEY;

  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY_MISSING");
  }

  const response = await fetch(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer":
          "https://sarathi-ai-git-main-arshopsharma-oss.vercel.app",
        "X-Title": "SARATHI",
      },
      body: JSON.stringify({
        model: "openrouter/free",
        messages,
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    console.error("OpenRouter failed:", data);
    throw new Error(
      `OPENROUTER_FAILED_${response.status}`
    );
  }

  const answer =
    data?.choices?.[0]?.message?.content;

  if (!answer) {
    throw new Error("OPENROUTER_EMPTY_RESPONSE");
  }

  return answer;
}

/* -------------------------------------------------------
   GEMINI
------------------------------------------------------- */

async function askGemini(
  messages: ChatMessage[]
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY_MISSING");
  }

  const systemInstruction =
    messages.find(
      (message) => message.role === "system"
    )?.content || SYSTEM_INSTRUCTION;

  const conversation = messages
    .filter((message) => message.role !== "system")
    .map((message) => ({
      role:
        message.role === "assistant"
          ? "model"
          : "user",
      parts: [
        {
          text: message.content,
        },
      ],
    }));

  const response = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=" +
      encodeURIComponent(apiKey),
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [
            {
              text: systemInstruction,
            },
          ],
        },
        contents: conversation,
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    console.error("Gemini failed:", data);
    throw new Error(`GEMINI_FAILED_${response.status}`);
  }

  const answer =
    data?.candidates?.[0]?.content?.parts
      ?.map((part: any) => part?.text || "")
      .join("")
      .trim();

  if (!answer) {
    throw new Error("GEMINI_EMPTY_RESPONSE");
  }

  return answer;
}

/* -------------------------------------------------------
   OPENAI
------------------------------------------------------- */

async function askOpenAI(
  messages: ChatMessage[]
): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error("OPENAI_API_KEY_MISSING");
  }

  const response = await fetch(
    "https://api.openai.com/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages,
        temperature: 0.7,
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    console.error("OpenAI failed:", data);
    throw new Error(`OPENAI_FAILED_${response.status}`);
  }

  const answer =
    data?.choices?.[0]?.message?.content;

  if (!answer) {
    throw new Error("OPENAI_EMPTY_RESPONSE");
  }

  return answer;
}

/* -------------------------------------------------------
   MAIN API
------------------------------------------------------- */

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const message =
      typeof body.message === "string"
        ? body.message.trim()
        : "";

    const history = Array.isArray(body.history)
      ? body.history
      : [];

    if (!message) {
      return NextResponse.json(
        {
          error: "Message is required.",
        },
        {
          status: 400,
        }
      );
    }

    const messages = buildMessages(
      message,
      history
    );

    /*
      Provider priority:

      1. OpenRouter
      2. Gemini
      3. OpenAI

      If one provider fails, SARATHI
      automatically tries the next one.
    */

    try {
      const answer =
        await askOpenRouter(messages);

      console.log(
        "SARATHI provider: OpenRouter"
      );

      return NextResponse.json({
        answer,
        owner: OWNER_NAME,
        provider: "OpenRouter",
      });
    } catch (openRouterError) {
      console.warn(
        "OpenRouter unavailable. Trying Gemini...",
        openRouterError
      );
    }

    try {
      const answer =
        await askGemini(messages);

      console.log(
        "SARATHI provider: Gemini"
      );

      return NextResponse.json({
        answer,
        owner: OWNER_NAME,
        provider: "Gemini",
      });
    } catch (geminiError) {
      console.warn(
        "Gemini unavailable. Trying OpenAI...",
        geminiError
      );
    }

    try {
      const answer =
        await askOpenAI(messages);

      console.log(
        "SARATHI provider: OpenAI"
      );

      return NextResponse.json({
        answer,
        owner: OWNER_NAME,
        provider: "OpenAI",
      });
    } catch (openAIError) {
      console.error(
        "All SARATHI providers failed:",
        openAIError
      );
    }

    return NextResponse.json(
      {
        error:
          "SARATHI is temporarily unable to connect to its AI providers. Please try again later.",
      },
      {
        status: 503,
      }
    );
  } catch (error) {
    console.error(
      "SARATHI API error:",
      error
    );

    return NextResponse.json(
      {
        error:
          "Something went wrong while contacting SARATHI.",
      },
      {
        status: 500,
      }
    );
  }
}