"use client";

import {
  FormEvent,
  useCallback,
  useEffect,
  useState,
} from "react";

import SpeechRecognition, {
  useSpeechRecognition,
} from "react-speech-recognition";

import GestureCamera from "./components/GestureCamera";

type Message = {
  role: "user" | "assistant";
  content: string;
};

type Gesture =
  | "NONE"
  | "OPEN_HAND"
  | "TWO_FINGERS"
  | "THUMBS_UP";

export default function Home() {
  const [mounted, setMounted] =
    useState(false);

  const [input, setInput] =
    useState("");

  const [messages, setMessages] =
    useState<Message[]>([]);

  const [loading, setLoading] =
    useState(false);

  const [speaking, setSpeaking] =
    useState(false);

  const [language, setLanguage] =
    useState<"en-IN" | "hi-IN">("en-IN");

  const [gestureMode, setGestureMode] =
    useState(false);

  const [gestureStatus, setGestureStatus] =
    useState("GESTURE CONTROL OFF");

  const {
    transcript,
    listening,
    resetTranscript,
    browserSupportsSpeechRecognition,
  } = useSpeechRecognition();

  /* ---------------- MOUNT ---------------- */

  useEffect(() => {
    setMounted(true);
  }, []);

  /* ---------------- MEMORY ---------------- */

  useEffect(() => {
    if (!mounted) return;

    try {
      const saved =
        localStorage.getItem(
          "sarathi-memory"
        );

      if (saved) {
        const oldMessages =
          JSON.parse(saved);

        if (
          Array.isArray(oldMessages)
        ) {
          setMessages(oldMessages);
        }
      }
    } catch {
      console.log(
        "Memory could not be loaded."
      );
    }
  }, [mounted]);

  useEffect(() => {
    if (!mounted) return;

    localStorage.setItem(
      "sarathi-memory",
      JSON.stringify(messages)
    );
  }, [messages, mounted]);

  /* ---------------- SPEECH INPUT ---------------- */

  useEffect(() => {
    if (listening) {
      setInput(transcript);
    }
  }, [transcript, listening]);

  /* ---------------- SPEAK ---------------- */

  const speak = useCallback(
    (text: string) => {
      if (!text.trim()) return;

      window.speechSynthesis.cancel();

      const utterance =
        new SpeechSynthesisUtterance(
          text
        );

      const voices =
        window.speechSynthesis.getVoices();

      const selectedVoice =
        voices.find((voice) => {
          if (language === "hi-IN") {
            return voice.lang
              .toLowerCase()
              .startsWith("hi");
          }

          return voice.lang
            .toLowerCase()
            .startsWith("en-in");
        });

      if (selectedVoice) {
        utterance.voice =
          selectedVoice;
      }

      utterance.lang = language;
      utterance.rate = 0.95;
      utterance.pitch = 1.08;
      utterance.volume = 0.95;

      utterance.onstart = () => {
        setSpeaking(true);
      };

      utterance.onend = () => {
        setSpeaking(false);
      };

      utterance.onerror = () => {
        setSpeaking(false);
      };

      window.speechSynthesis.speak(
        utterance
      );
    },
    [language]
  );

  /* ---------------- SEND MESSAGE ---------------- */

  const sendMessage = useCallback(
    async (text: string) => {
      const cleanText =
        text.trim();

      if (!cleanText || loading)
        return;

      const previousMessages =
        messages;

      setMessages((current) => [
        ...current,
        {
          role: "user",
          content: cleanText,
        },
      ]);

      setInput("");
      resetTranscript();

      SpeechRecognition.stopListening();

      setLoading(true);

      try {
        const response =
          await fetch("/api/chat", {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify({
              message: cleanText,
              history:
                previousMessages,
            }),
          });

        const data =
          await response.json();

        if (
          !response.ok ||
          data.error
        ) {
          throw new Error(
            data.error ||
              "Something went wrong."
          );
        }

        const answer =
          typeof data.answer ===
          "string"
            ? data.answer
            : "Sorry, I could not understand that.";

        setMessages((current) => [
          ...current,
          {
            role: "assistant",
            content: answer,
          },
        ]);

        speak(answer);
      } catch (error) {
        console.error(error);

        setMessages((current) => [
          ...current,
          {
            role: "assistant",
            content:
              "Sorry, I could not connect right now. Please try again.",
          },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [
      loading,
      messages,
      resetTranscript,
      speak,
    ]
  );

  /* ---------------- LISTENING ---------------- */

  const startListening =
    useCallback(() => {
      if (loading || speaking)
        return;

      resetTranscript();

      SpeechRecognition.startListening(
        {
          continuous: true,
          language: language,
        }
      );
    }, [
      language,
      loading,
      resetTranscript,
      speaking,
    ]);

  const stopListening =
    useCallback(() => {
      SpeechRecognition.stopListening();
    }, []);

  /* ---------------- GESTURES ---------------- */

  const handleGesture =
    useCallback(
      (gesture: Gesture) => {
        if (
          gesture === "OPEN_HAND"
        ) {
          setGestureStatus(
            "✋ SARATHI ACTIVE"
          );
        }

        if (
          gesture === "TWO_FINGERS"
        ) {
          setGestureStatus(
            "✌️ LISTENING"
          );

          if (
            !loading &&
            !speaking &&
            !listening
          ) {
            startListening();
          }
        }

        if (
          gesture === "THUMBS_UP"
        ) {
          setGestureStatus(
            "👍 CONFIRMED"
          );

          if (listening) {
            stopListening();
          }
        }

        if (
          gesture === "NONE"
        ) {
          setGestureStatus(
            "GESTURE CONTROL ACTIVE"
          );
        }
      },
      [
        listening,
        loading,
        speaking,
        startListening,
        stopListening,
      ]
    );

  /* ---------------- SUBMIT ---------------- */

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (input.trim()) {
      await sendMessage(input);
    }
  };

  /* ---------------- CLEAR MEMORY ---------------- */

  const clearMemory = () => {
    localStorage.removeItem(
      "sarathi-memory"
    );

    setMessages([]);
  };

  /* ---------------- TEST VOICE ---------------- */

  const testVoice = () => {
    if (language === "hi-IN") {
      speak(
        "नमस्ते। मैं सारथी हूँ। मैं आपकी सहायता के लिए तैयार हूँ।"
      );
    } else {
      speak(
        "Hello. I am Sarathi. I am ready to assist you."
      );
    }
  };

  /* ---------------- LOADING ---------------- */

  if (!mounted) {
    return (
      <main className="min-h-screen bg-[#03040a]" />
    );
  }

  /* ---------------- SPEECH SUPPORT ---------------- */

  if (
    !browserSupportsSpeechRecognition
  ) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#03040a] text-white">
        <div className="text-center">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-cyan-300/20 bg-cyan-300/5 text-3xl">
            ◉
          </div>

          <h1 className="text-3xl font-bold tracking-[0.4em]">
            SARATHI
          </h1>

          <p className="mt-4 text-sm text-white/40">
            Please open SARATHI in Chrome or Edge.
          </p>
        </div>
      </main>
    );
  }

  /* ---------------- MAIN UI ---------------- */

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#03040a] text-white">

      {/* BACKGROUND */}

      <div className="pointer-events-none fixed inset-0">

        <div className="absolute left-[10%] top-[5%] h-[420px] w-[420px] rounded-full bg-cyan-500/10 blur-[140px]" />

        <div className="absolute right-[5%] top-[25%] h-[400px] w-[400px] rounded-full bg-violet-600/10 blur-[140px]" />

        <div className="absolute bottom-[-10%] left-[35%] h-[400px] w-[400px] rounded-full bg-fuchsia-500/5 blur-[140px]" />

        <div className="absolute inset-0 opacity-[0.035] [background-image:linear-gradient(rgba(255,255,255,.5)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.5)_1px,transparent_1px)] [background-size:60px_60px]" />

      </div>

      {/* HEADER */}

      <header className="relative z-30 flex items-center justify-between border-b border-white/5 px-6 py-5 backdrop-blur-xl md:px-10">

        <div className="flex items-center gap-4">

          <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-300/5">

            <div className="absolute h-3 w-3 animate-ping rounded-full bg-cyan-300/30" />

            <div className="h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_20px_#67e8f9]" />

          </div>

          <div>
            <h1 className="text-sm font-bold tracking-[0.5em]">
              SARATHI
            </h1>

            <p className="mt-1 text-[8px] tracking-[0.35em] text-white/30">
              PERSONAL INTELLIGENCE
            </p>
          </div>

        </div>

        <div className="flex items-center gap-3">

          <div className="hidden rounded-full border border-emerald-300/10 bg-emerald-300/5 px-4 py-2 md:block">
            <span className="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
            <span className="text-[8px] font-bold tracking-[0.25em] text-emerald-300/70">
              SYSTEM ONLINE
            </span>
          </div>

          <button
            type="button"
            onClick={() =>
              setGestureMode(
                (value) => !value
              )
            }
            className={`rounded-full border px-4 py-2 text-[9px] font-bold tracking-[0.2em] transition-all ${
              gestureMode
                ? "border-cyan-300/40 bg-cyan-300/10 text-cyan-200"
                : "border-white/10 bg-white/[0.03] text-white/40 hover:bg-white/[0.06]"
            }`}
          >
            {gestureMode
              ? "✋ GESTURES ON"
              : "✋ GESTURES"}
          </button>

        </div>

      </header>

      {/* MAIN */}

      <section className="relative z-10 mx-auto flex min-h-[calc(100vh-82px)] max-w-7xl flex-col px-5 py-8 md:px-8">

        <div className="grid flex-1 gap-6 lg:grid-cols-[1fr_380px]">

          {/* LEFT */}

          <div className="flex flex-col">

            {/* STATUS */}

            <div className="mb-6 flex items-center justify-center">

              <div className="rounded-full border border-white/10 bg-white/[0.03] px-5 py-2 backdrop-blur-xl">

                <span className="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_10px_#67e8f9]" />

                <span className="text-[9px] font-bold tracking-[0.3em] text-white/50">
                  {listening
                    ? "LISTENING"
                    : speaking
                    ? "SPEAKING"
                    : loading
                    ? "THINKING"
                    : gestureStatus}
                </span>

              </div>

            </div>

            {/* SARATHI CORE */}

            <div className="relative mx-auto flex h-64 w-64 items-center justify-center">

              <div
                className={`absolute h-56 w-56 rounded-full border transition-all duration-700 ${
                  listening ||
                  speaking ||
                  loading
                    ? "scale-110 border-cyan-300/30"
                    : "border-white/10"
                }`}
              />

              <div className="absolute h-48 w-48 rounded-full border border-dashed border-violet-300/20 animate-[spin_16s_linear_infinite]" />

              <div className="absolute h-40 w-24 rotate-45 rounded-full border border-cyan-300/10 animate-[spin_12s_linear_infinite_reverse]" />

              <div
                className={`absolute h-36 w-36 rounded-full blur-3xl transition-all duration-500 ${
                  listening
                    ? "bg-cyan-400/30 animate-pulse"
                    : speaking
                    ? "bg-fuchsia-400/30 animate-pulse"
                    : loading
                    ? "bg-violet-500/30 animate-pulse"
                    : "bg-violet-500/15"
                }`}
              />

              <div
                className={`relative flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-white via-cyan-200 to-violet-700 shadow-[0_0_70px_rgba(103,232,249,.25)] transition-all duration-500 ${
                  listening ||
                  speaking ||
                  loading
                    ? "scale-110"
                    : ""
                }`}
              >

                <div className="h-6 w-6 rounded-full bg-white shadow-[0_0_30px_white,0_0_70px_#67e8f9]" />

              </div>

            </div>

            <div className="mt-2 text-center">

              <p className="text-[9px] font-bold tracking-[0.6em] text-cyan-200/40">
                THE INNER GUIDE
              </p>

              <h2 className="mt-3 text-4xl font-light tracking-tight md:text-5xl">
                What is on
                <span className="ml-3 bg-gradient-to-r from-cyan-200 via-violet-200 to-fuchsia-200 bg-clip-text font-semibold text-transparent">
                  your mind?
                </span>
              </h2>

            </div>

            {/* CHAT */}

            <div className="mt-8 flex-1 space-y-3">

              {messages.length === 0 && (
                <div className="rounded-3xl border border-white/5 bg-white/[0.02] p-8 text-center">

                  <div className="mb-4 text-2xl opacity-40">
                    ◇
                  </div>

                  <p className="text-sm text-white/30">
                    Start a conversation with Sarathi.
                  </p>

                  <p className="mt-2 text-[10px] tracking-widest text-white/15">
                    TYPE • SPEAK • GESTURE
                  </p>

                </div>
              )}

              {messages.map(
                (message, index) => (
                  <div
                    key={index}
                    className={
                      message.role ===
                      "user"
                        ? "flex justify-end"
                        : "flex justify-start"
                    }
                  >

                    <div
                      className={
                        message.role ===
                        "user"
                          ? "max-w-[85%] rounded-3xl rounded-br-md border border-cyan-300/10 bg-cyan-300/5 px-5 py-4 text-sm leading-6 text-cyan-50"
                          : "max-w-[90%] rounded-3xl rounded-bl-md border border-white/10 bg-white/[0.035] px-5 py-4 text-sm leading-6 text-white/75 shadow-xl"
                      }
                    >

                      <div className="mb-2 text-[7px] font-bold tracking-[0.3em] text-white/25">
                        {message.role ===
                        "user"
                          ? "YOU"
                          : "SARATHI"}
                      </div>

                      {message.content}

                    </div>

                  </div>
                )
              )}

              {loading && (
                <div className="flex justify-start">

                  <div className="rounded-3xl rounded-bl-md border border-white/10 bg-white/[0.035] px-5 py-4">

                    <div className="flex gap-1">

                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-cyan-300" />

                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-cyan-300 [animation-delay:150ms]" />

                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-cyan-300 [animation-delay:300ms]" />

                    </div>

                  </div>

                </div>
              )}

            </div>

            {/* INPUT */}

            <form
              onSubmit={handleSubmit}
              className="mt-5 flex items-center gap-2 rounded-3xl border border-white/10 bg-white/[0.035] p-2 shadow-2xl backdrop-blur-xl"
            >

              <input
                value={input}
                onChange={(event) =>
                  setInput(
                    event.target.value
                  )
                }
                placeholder={
                  language ===
                  "hi-IN"
                    ? "सारथी से बात करें..."
                    : "Talk to Sarathi..."
                }
                className="min-w-0 flex-1 bg-transparent px-4 py-3 text-sm outline-none placeholder:text-white/20"
              />

              <button
                type="button"
                onClick={
                  listening
                    ? stopListening
                    : startListening
                }
                disabled={
                  loading ||
                  speaking
                }
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border text-lg transition-all ${
                  listening
                    ? "border-cyan-300/40 bg-cyan-300/10 text-cyan-200 shadow-[0_0_25px_rgba(103,232,249,.12)]"
                    : "border-white/10 bg-white/[0.03] text-white/50 hover:bg-white/[0.07]"
                }`}
              >
                🎙️
              </button>

              <button
                type="submit"
                disabled={
                  !input.trim() ||
                  loading
                }
                className="rounded-2xl bg-gradient-to-r from-cyan-400/20 to-violet-400/20 px-5 py-3 text-[10px] font-bold tracking-widest text-cyan-100 transition-all hover:from-cyan-400/30 hover:to-violet-400/30 disabled:opacity-20"
              >
                SEND
              </button>

            </form>

            {/* CONTROLS */}

            <div className="mt-4 flex flex-wrap justify-center gap-2">

              <button
                type="button"
                onClick={() =>
                  setLanguage(
                    "en-IN"
                  )
                }
                className={`rounded-full border px-4 py-2 text-[9px] ${
                  language ===
                  "en-IN"
                    ? "border-cyan-300/30 bg-cyan-300/10 text-cyan-200"
                    : "border-white/10 text-white/30"
                }`}
              >
                ENGLISH
              </button>

              <button
                type="button"
                onClick={() =>
                  setLanguage(
                    "hi-IN"
                  )
                }
                className={`rounded-full border px-4 py-2 text-[9px] ${
                  language ===
                  "hi-IN"
                    ? "border-amber-300/30 bg-amber-300/10 text-amber-200"
                    : "border-white/10 text-white/30"
                }`}
              >
                हिंदी
              </button>

              <button
                type="button"
                onClick={testVoice}
                className="rounded-full border border-white/10 px-4 py-2 text-[9px] text-white/35"
              >
                TEST VOICE
              </button>

              <button
                type="button"
                onClick={clearMemory}
                className="rounded-full border border-red-300/10 px-4 py-2 text-[9px] text-red-300/40"
              >
                CLEAR MEMORY
              </button>

            </div>

          </div>

          {/* RIGHT CONTROL PANEL */}

          <aside className="flex flex-col gap-4">

            {/* GESTURE */}

            {gestureMode ? (
              <div className="rounded-[30px] border border-cyan-300/10 bg-white/[0.025] p-4 shadow-2xl backdrop-blur-xl">

                <div className="mb-4 flex items-center justify-between px-2">

                  <div>
                    <p className="text-[8px] font-bold tracking-[0.3em] text-cyan-300/60">
                      VISION MODULE
                    </p>

                    <h3 className="mt-1 text-lg font-semibold">
                      Gesture Control
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setGestureMode(
                        false
                      )
                    }
                    className="rounded-full border border-white/10 px-3 py-1 text-[9px] text-white/30"
                  >
                    CLOSE
                  </button>

                </div>

                <GestureCamera
                  onGesture={
                    handleGesture
                  }
                />

              </div>
            ) : (
              <div className="rounded-[30px] border border-white/10 bg-white/[0.025] p-6 backdrop-blur-xl">

                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-300/10 bg-cyan-300/5 text-2xl">
                  ✋
                </div>

                <p className="mt-6 text-[9px] font-bold tracking-[0.3em] text-white/30">
                  OPTIONAL INTERFACE
                </p>

                <h3 className="mt-2 text-xl font-semibold">
                  Hands-free control
                </h3>

                <p className="mt-3 text-sm leading-6 text-white/35">
                  Use simple hand gestures to
                  wake Sarathi, start listening,
                  and confirm actions.
                </p>

                <button
                  type="button"
                  onClick={() =>
                    setGestureMode(
                      true
                    )
                  }
                  className="mt-6 w-full rounded-2xl border border-cyan-300/20 bg-cyan-300/5 px-4 py-3 text-[10px] font-bold tracking-[0.25em] text-cyan-200 transition hover:bg-cyan-300/10"
                >
                  ACTIVATE VISION
                </button>

              </div>
            )}

            {/* SYSTEM */}

            <div className="rounded-[30px] border border-white/10 bg-white/[0.025] p-6 backdrop-blur-xl">

              <p className="text-[9px] font-bold tracking-[0.3em] text-white/25">
                SARATHI CORE
              </p>

              <div className="mt-5 space-y-4">

                <Status
                  name="AI ENGINE"
                  value={
                    loading
                      ? "THINKING"
                      : "READY"
                  }
                  active
                />

                <Status
                  name="VOICE"
                  value={
                    speaking
                      ? "SPEAKING"
                      : listening
                      ? "LISTENING"
                      : "STANDBY"
                  }
                  active={
                    speaking ||
                    listening
                  }
                />

                <Status
                  name="VISION"
                  value={
                    gestureMode
                      ? "ACTIVE"
                      : "STANDBY"
                  }
                  active={
                    gestureMode
                  }
                />

                <Status
                  name="MEMORY"
                  value={`${messages.length} MSG`}
                  active
                />

              </div>

            </div>

            {/* GESTURE HELP */}

            <div className="rounded-[30px] border border-white/10 bg-gradient-to-br from-violet-500/[0.06] to-cyan-500/[0.03] p-6">

              <p className="text-[9px] font-bold tracking-[0.3em] text-white/25">
                QUICK GESTURES
              </p>

              <div className="mt-5 space-y-4">

                <GestureHint
                  icon="✋"
                  title="ACTIVE"
                  text="Wake Sarathi"
                />

                <GestureHint
                  icon="✌️"
                  title="LISTEN"
                  text="Start voice input"
                />

                <GestureHint
                  icon="👍"
                  title="CONFIRM"
                  text="Stop listening"
                />

              </div>

            </div>

          </aside>

        </div>

        <footer className="mt-8 text-center text-[8px] tracking-[0.3em] text-white/15">
          SARATHI • PERSONAL INTELLIGENCE • BUILT FOR ARSH
        </footer>

      </section>

      <style jsx>{`
        @keyframes spin {
          from {
            transform: rotate(0deg);
          }

          to {
            transform: rotate(360deg);
          }
        }
      `}</style>

    </main>
  );
}

/* ---------------- STATUS ---------------- */

function Status({
  name,
  value,
  active,
}: {
  name: string;
  value: string;
  active: boolean;
}) {
  return (
    <div className="flex items-center justify-between">

      <div className="flex items-center gap-3">

        <span
          className={`h-1.5 w-1.5 rounded-full ${
            active
              ? "bg-cyan-300 shadow-[0_0_10px_#67e8f9]"
              : "bg-white/20"
          }`}
        />

        <span className="text-[9px] tracking-widest text-white/35">
          {name}
        </span>

      </div>

      <span
        className={`text-[9px] font-bold tracking-widest ${
          active
            ? "text-cyan-200/70"
            : "text-white/20"
        }`}
      >
        {value}
      </span>

    </div>
  );
}

/* ---------------- GESTURE HINT ---------------- */

function GestureHint({
  icon,
  title,
  text,
}: {
  icon: string;
  title: string;
  text: string;
}) {
  return (
    <div className="flex items-center gap-4">

      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/5 bg-white/[0.03] text-lg">
        {icon}
      </div>

      <div>
        <p className="text-[9px] font-bold tracking-widest text-white/60">
          {title}
        </p>

        <p className="mt-1 text-[10px] text-white/25">
          {text}
        </p>
      </div>

    </div>
  );
}