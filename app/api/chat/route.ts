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

    const apiKey = process.env.OPENROUTER_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "OPENROUTER_API_KEY is missing. Check your .env.local file.",
        },
        {
          status: 500,
        }
      );
    }

    const messages = [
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

    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: "Bearer " + apiKey,
          "Content-Type": "application/json",
          "HTTP-Referer": "http://localhost:3000",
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
      console.error("OpenRouter error:", data);

      return NextResponse.json(
        {
          error:
            data?.error?.message ||
            "OpenRouter request failed.",
        },
        {
          status: response.status,
        }
      );
    }

    const answer =
      data?.choices?.[0]?.message?.content;

    if (!answer) {
      return NextResponse.json(
        {
          error: "The AI returned an empty answer.",
        },
        {
          status: 500,
        }
      );
    }

    return NextResponse.json({
      answer,
      owner: OWNER_NAME,
    });
  } catch (error) {
    console.error("SARATHI API error:", error);

    return NextResponse.json(
      {
        error: "Something went wrong while contacting SARATHI.",
      },
      {
        status: 500,
      }
    );
  }
}