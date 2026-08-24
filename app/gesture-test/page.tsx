"use client";

import { useCallback, useState } from "react";
import GestureCamera from "../components/GestureCamera";

type Gesture =
  | "NONE"
  | "OPEN_HAND"
  | "TWO_FINGERS"
  | "THUMBS_UP";

export default function GestureTestPage() {
  const [activeGesture, setActiveGesture] =
    useState<Gesture>("NONE");

  const handleGesture =
    useCallback((gesture: Gesture) => {
      setActiveGesture(gesture);
    }, []);

  return (
    <main className="min-h-screen overflow-hidden bg-[#03050a] text-white">

      {/* background glow */}
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute left-[15%] top-[10%] h-72 w-72 rounded-full bg-cyan-500/10 blur-[120px]" />

        <div className="absolute bottom-[10%] right-[10%] h-72 w-72 rounded-full bg-violet-500/10 blur-[120px]" />
      </div>

      <div className="relative mx-auto max-w-5xl px-5 py-10 md:px-8">

        {/* HEADER */}
        <header className="mb-8 flex items-end justify-between">

          <div>
            <p className="mb-2 text-[10px] font-bold tracking-[0.4em] text-cyan-300/70">
              SARATHI / VISION
            </p>

            <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
              Gesture Control
            </h1>

            <p className="mt-3 max-w-lg text-sm leading-6 text-white/40">
              Control SARATHI naturally with
              your hand. No buttons. No touch.
            </p>
          </div>

          <div className="hidden rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-right md:block">
            <p className="text-[8px] tracking-[0.3em] text-white/30">
              CORE
            </p>

            <p className="mt-1 text-xs font-bold text-cyan-300">
              ONLINE
            </p>
          </div>

        </header>

        {/* CAMERA */}
        <GestureCamera
          onGesture={handleGesture}
        />

        {/* COMMAND CENTER */}
        <section className="mt-6 rounded-[28px] border border-white/10 bg-white/[0.025] p-5 backdrop-blur-xl">

          <div className="mb-5">
            <p className="text-[9px] font-bold tracking-[0.3em] text-white/30">
              AVAILABLE COMMANDS
            </p>

            <h2 className="mt-1 text-xl font-semibold">
              Hand interface
            </h2>
          </div>

          <div className="grid gap-3 md:grid-cols-3">

            <Command
              icon="✋"
              title="Activate"
              description="Wake SARATHI"
              active={
                activeGesture ===
                "OPEN_HAND"
              }
            />

            <Command
              icon="✌️"
              title="Listen"
              description="Start listening"
              active={
                activeGesture ===
                "TWO_FINGERS"
              }
            />

            <Command
              icon="👍"
              title="Confirm"
              description="Confirm action"
              active={
                activeGesture ===
                "THUMBS_UP"
              }
            />

          </div>

        </section>

      </div>
    </main>
  );
}

function Command({
  icon,
  title,
  description,
  active,
}: {
  icon: string;
  title: string;
  description: string;
  active: boolean;
}) {
  return (
    <div
      className={`group rounded-2xl border p-5 transition-all duration-300 ${
        active
          ? "border-cyan-300/30 bg-cyan-300/10"
          : "border-white/5 bg-white/[0.02]"
      }`}
    >
      <div className="flex items-center gap-4">

        <div
          className={`flex h-12 w-12 items-center justify-center rounded-2xl text-2xl transition-transform duration-300 ${
            active
              ? "scale-110 bg-cyan-300/10"
              : "bg-white/[0.04]"
          }`}
        >
          {icon}
        </div>

        <div>
          <p
            className={`font-semibold ${
              active
                ? "text-cyan-200"
                : "text-white"
            }`}
          >
            {title}
          </p>

          <p className="mt-1 text-xs text-white/30">
            {description}
          </p>
        </div>

      </div>
    </div>
  );
}