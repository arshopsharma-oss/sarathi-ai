import { NextResponse } from "next/server";

const SYSTEM_INSTRUCTION =
  "You are SARATHI, a friendly and helpful AI assistant. " +
  "Answer naturally in Hindi, Hinglish, or English based on the user's language. " +
  "Be respectful, useful, and honest. " +
  "The owner's name is Arsh Sharma.";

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

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is missing." },
        { status: 500 }
      );
    }

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent?key=" +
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
                text: SYSTEM_INSTRUCTION,
              },
            ],
          },
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: message,
                },
              ],
            },
          ],
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini error:", data);

      return NextResponse.json(
        {
          error:
            data?.error?.message ||
            "Gemini request failed.",
        },
        {
          status: response.status,
        }
      );
    }

    const answer =
      data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!answer) {
      return NextResponse.json(
        {
          error: "Gemini returned an empty response.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      answer,
      provider: "Gemini",
      owner: "Arsh Sharma",
    });
  } catch (error) {
    console.error("SARATHI error:", error);

    return NextResponse.json(
      {
        error: "Could not connect to SARATHI.",
      },
      { status: 500 }
    );
  }
}