"use client";

import { useEffect, useRef, useState } from "react";
import {
  FilesetResolver,
  HandLandmarker,
} from "@mediapipe/tasks-vision";

type Gesture =
  | "NONE"
  | "OPEN_HAND"
  | "TWO_FINGERS"
  | "THUMBS_UP";

type Props = {
  onGesture?: (gesture: Gesture) => void;
};

export default function GestureCamera({
  onGesture,
}: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef =
    useRef<HandLandmarker | null>(null);
  const animationRef =
    useRef<number | null>(null);

  const [status, setStatus] =
    useState("INITIALIZING");

  const [gesture, setGesture] =
    useState<Gesture>("NONE");

  const [error, setError] =
    useState("");

  const [fps, setFps] =
    useState(0);

  const frameCount =
    useRef(0);

  const lastFpsTime =
    useRef(performance.now());

  useEffect(() => {
    let stopped = false;

    async function start() {
      try {
        setStatus("REQUESTING CAMERA");

        const stream =
          await navigator.mediaDevices.getUserMedia({
            video: {
              width: 640,
              height: 480,
              facingMode: "user",
            },
            audio: false,
          });

        if (stopped) {
          stream.getTracks().forEach((track) =>
            track.stop()
          );
          return;
        }

        streamRef.current = stream;

        const video = videoRef.current;

        if (!video) {
          throw new Error(
            "Video element not found."
          );
        }

        video.srcObject = stream;
        video.muted = true;
        video.playsInline = true;
        video.autoplay = true;

        await new Promise<void>((resolve) => {
          if (video.readyState >= 2) {
            resolve();
            return;
          }

          video.onloadedmetadata = () =>
            resolve();
        });

        if (stopped) return;

        if (video.paused) {
          try {
            await video.play();
          } catch (err) {
            if (
              err instanceof DOMException &&
              err.name === "AbortError"
            ) {
              return;
            }

            throw err;
          }
        }

        setStatus("CAMERA ONLINE");

        const vision =
          await FilesetResolver.forVisionTasks(
            "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm"
          );

        if (stopped) return;

        setStatus(
          "LOADING NEURAL VISION"
        );

        const landmarker =
          await HandLandmarker.createFromOptions(
            vision,
            {
              baseOptions: {
                modelAssetPath:
                  "/models/hand_landmarker.task",
              },

              runningMode: "VIDEO",

              numHands: 1,

              minHandDetectionConfidence:
                0.5,

              minHandPresenceConfidence:
                0.5,

              minTrackingConfidence:
                0.5,
            }
          );

        if (stopped) {
          landmarker.close();
          return;
        }

        landmarkerRef.current =
          landmarker;

        setStatus("SYSTEM ONLINE");

        detectHands();
      } catch (err) {
        console.error(
          "SARATHI GESTURE ERROR:",
          err
        );

        if (err instanceof Error) {
          setError(
            `${err.name}: ${err.message}`
          );
        } else {
          setError(
            "Gesture system failed."
          );
        }

        setStatus("SYSTEM ERROR");
      }
    }

    function detectHands() {
      if (stopped) return;

      const video = videoRef.current;
      const landmarker =
        landmarkerRef.current;

      if (
        video &&
        landmarker &&
        video.readyState >= 2
      ) {
        try {
          const result =
            landmarker.detectForVideo(
              video,
              performance.now()
            );

          frameCount.current++;

          const now =
            performance.now();

          if (
            now -
              lastFpsTime.current >
            1000
          ) {
            setFps(
              frameCount.current
            );

            frameCount.current = 0;
            lastFpsTime.current = now;
          }

          if (
            result.landmarks.length === 0
          ) {
            updateGesture("NONE");
          } else {
            const detected =
              detectGesture(
                result.landmarks[0]
              );

            updateGesture(
              detected
            );
          }
        } catch (err) {
          console.error(
            "HAND DETECTION ERROR:",
            err
          );
        }
      }

      animationRef.current =
        requestAnimationFrame(
          detectHands
        );
    }

    function updateGesture(
      next: Gesture
    ) {
      setGesture(next);
      onGesture?.(next);
    }

    start();

    return () => {
      stopped = true;

      if (
        animationRef.current !== null
      ) {
        cancelAnimationFrame(
          animationRef.current
        );
      }

      if (streamRef.current) {
        streamRef.current
          .getTracks()
          .forEach((track) =>
            track.stop()
          );

        streamRef.current = null;
      }

      if (landmarkerRef.current) {
        try {
          landmarkerRef.current.close();
        } catch {}

        landmarkerRef.current =
          null;
      }
    };
  }, [onGesture]);

  return (
    <div className="relative overflow-hidden rounded-[32px] border border-white/10 bg-[#07090f] shadow-2xl shadow-cyan-500/5">

      {/* TOP BAR */}
      <div className="absolute left-0 right-0 top-0 z-20 flex items-center justify-between px-5 py-4">

        <div className="flex items-center gap-3">
          <div className="relative h-3 w-3">
            <div className="absolute inset-0 animate-ping rounded-full bg-cyan-400 opacity-50" />
            <div className="relative h-3 w-3 rounded-full bg-cyan-400" />
          </div>

          <div>
            <p className="text-[10px] font-bold tracking-[0.3em] text-cyan-300">
              SARATHI
            </p>

            <p className="text-[9px] tracking-[0.2em] text-white/40">
              VISION CORE
            </p>
          </div>
        </div>

        <div className="rounded-full border border-white/10 bg-black/40 px-3 py-1.5 backdrop-blur-xl">
          <span className="text-[10px] tracking-widest text-white/60">
            {fps} FPS
          </span>
        </div>
      </div>

      {/* CAMERA */}
      <div className="relative aspect-video overflow-hidden bg-black">

        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="h-full w-full object-cover scale-x-[-1]"
        />

        {/* futuristic grid */}
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,.12) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.12) 1px, transparent 1px)",
            backgroundSize:
              "40px 40px",
          }}
        />

        {/* scan line */}
        <div className="pointer-events-none absolute left-0 right-0 top-1/2 h-px animate-pulse bg-cyan-300/40" />

        {/* corners */}
        <div className="absolute left-5 top-20 h-8 w-8 border-l border-t border-cyan-300/60" />
        <div className="absolute right-5 top-20 h-8 w-8 border-r border-t border-cyan-300/60" />
        <div className="absolute bottom-5 left-5 h-8 w-8 border-b border-l border-cyan-300/60" />
        <div className="absolute bottom-5 right-5 h-8 w-8 border-b border-r border-cyan-300/60" />

        {/* DETECTION CORE */}
        <div className="absolute inset-0 flex items-center justify-center">

          <div
            className={`relative flex h-32 w-32 items-center justify-center rounded-full border transition-all duration-500 ${
              gesture !== "NONE"
                ? "scale-110 border-cyan-300/70 bg-cyan-300/10 shadow-[0_0_80px_rgba(34,211,238,0.25)]"
                : "border-white/10 bg-black/20"
            }`}
          >

            <div
              className={`absolute inset-3 rounded-full border border-dashed transition-all duration-700 ${
                gesture !== "NONE"
                  ? "animate-spin border-cyan-300/40"
                  : "border-white/10"
              }`}
            />

            <div className="text-center">
              <p className="text-2xl">
                {gestureIcon(gesture)}
              </p>

              <p className="mt-2 text-[9px] font-bold tracking-[0.25em] text-white/60">
                {gestureText(gesture)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* STATUS PANEL */}
      <div className="p-5">

        <div className="mb-5 flex items-center justify-between">

          <div>
            <p className="text-[9px] font-bold tracking-[0.3em] text-white/30">
              SYSTEM STATUS
            </p>

            <p className="mt-1 text-lg font-semibold tracking-tight text-white">
              {status}
            </p>
          </div>

          <div className="rounded-2xl border border-cyan-300/10 bg-cyan-300/5 px-4 py-3 text-center">
            <p className="text-[8px] tracking-widest text-white/30">
              SIGNAL
            </p>

            <p className="mt-1 text-xs font-bold text-cyan-300">
              {gesture === "NONE"
                ? "SEARCHING"
                : "LOCKED"}
            </p>
          </div>
        </div>

        {/* GESTURE CARDS */}
        <div className="grid grid-cols-3 gap-2">

          <GestureCard
            icon="✋"
            title="ACTIVE"
            active={
              gesture ===
              "OPEN_HAND"
            }
          />

          <GestureCard
            icon="✌️"
            title="LISTEN"
            active={
              gesture ===
              "TWO_FINGERS"
            }
          />

          <GestureCard
            icon="👍"
            title="CONFIRM"
            active={
              gesture ===
              "THUMBS_UP"
            }
          />

        </div>

        {error && (
          <div className="mt-4 rounded-2xl border border-red-400/20 bg-red-400/5 p-4 text-xs text-red-300">
            {error}
          </div>
        )}
      </div>
    </div>
  );
}

function GestureCard({
  icon,
  title,
  active,
}: {
  icon: string;
  title: string;
  active: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-3 text-center transition-all duration-300 ${
        active
          ? "border-cyan-300/30 bg-cyan-300/10 shadow-lg shadow-cyan-400/5"
          : "border-white/5 bg-white/[0.025]"
      }`}
    >
      <div className="text-xl">
        {icon}
      </div>

      <p
        className={`mt-2 text-[9px] font-bold tracking-widest ${
          active
            ? "text-cyan-300"
            : "text-white/30"
        }`}
      >
        {title}
      </p>
    </div>
  );
}

function gestureIcon(
  gesture: Gesture
) {
  if (gesture === "OPEN_HAND")
    return "✋";

  if (gesture === "TWO_FINGERS")
    return "✌️";

  if (gesture === "THUMBS_UP")
    return "👍";

  return "◉";
}

function gestureText(
  gesture: Gesture
) {
  if (gesture === "OPEN_HAND")
    return "SARATHI ACTIVE";

  if (gesture === "TWO_FINGERS")
    return "LISTEN";

  if (gesture === "THUMBS_UP")
    return "CONFIRM";

  return "SCAN";
}

function distance(
  a: { x: number; y: number },
  b: { x: number; y: number }
) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;

  return Math.sqrt(
    dx * dx + dy * dy
  );
}

function detectGesture(
  hand: {
    x: number;
    y: number;
    z?: number;
  }[]
): Gesture {
  if (hand.length < 21) {
    return "NONE";
  }

  const wrist = hand[0];

  const thumbTip = hand[4];
  const thumbIP = hand[3];

  const indexTip = hand[8];
  const indexPIP = hand[6];

  const middleTip = hand[12];
  const middlePIP = hand[10];

  const ringTip = hand[16];
  const ringPIP = hand[14];

  const pinkyTip = hand[20];
  const pinkyPIP = hand[18];

  const indexUp =
    distance(indexTip, wrist) >
    distance(indexPIP, wrist) * 1.1;

  const middleUp =
    distance(middleTip, wrist) >
    distance(middlePIP, wrist) * 1.1;

  const ringUp =
    distance(ringTip, wrist) >
    distance(ringPIP, wrist) * 1.1;

  const pinkyUp =
    distance(pinkyTip, wrist) >
    distance(pinkyPIP, wrist) * 1.1;

  const thumbUp =
    distance(thumbTip, wrist) >
    distance(thumbIP, wrist) * 1.1;

  if (
    indexUp &&
    middleUp &&
    ringUp &&
    pinkyUp
  ) {
    return "OPEN_HAND";
  }

  if (
    indexUp &&
    middleUp &&
    !ringUp &&
    !pinkyUp
  ) {
    return "TWO_FINGERS";
  }

  if (
    thumbUp &&
    !indexUp &&
    !middleUp &&
    !ringUp &&
    !pinkyUp
  ) {
    return "THUMBS_UP";
  }

  return "NONE";
}