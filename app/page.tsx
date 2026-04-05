"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  clearState,
  defaultState,
  deadlineAt,
  feed,
  isAllowedDesignUrl,
  isDead,
  loadState,
  saveState,
  vitality,
  type PersistedState,
} from "@/lib/pet-logic";

function formatRemaining(ms: number): string {
  if (ms <= 0) return "0m";
  const m = Math.floor(ms / 60000);
  const h = Math.floor(m / 60);
  const d = Math.floor(h / 24);
  const rh = h % 24;
  const rm = m % 60;
  if (d > 0) return `${d}d ${rh}h`;
  if (h > 0) return `${h}h ${rm}m`;
  return `${rm}m`;
}

export default function Home() {
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<PersistedState | null>(null);
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(() => Date.now());

  useEffect(() => {
    const existing = loadState();
    setState(existing ?? defaultState());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready || !state) return;
    saveState(state);
  }, [ready, state]);

  useEffect(() => {
    const id = window.setInterval(() => setTick(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const dead = state ? isDead(state, tick) : false;
  const vit = state ? vitality(state, tick) : "thriving";
  const msLeft = state ? Math.max(0, deadlineAt(state) - tick) : 0;

  const moodLabel = useMemo(() => {
    if (!state) return "";
    if (dead) return "Gone…";
    switch (vit) {
      case "thriving":
        return "Loving your work!";
      case "ok":
        return "Getting peckish";
      case "hungry":
        return "Needs a design post";
      default:
        return "URGENT: feed now!";
    }
  }, [state, dead, vit]);

  const onSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);
      if (!state) return;
      if (!isAllowedDesignUrl(input)) {
        setError(
          "Use a full Twitter / X or Instagram post URL (e.g. x.com/…/status/… or instagram.com/p/…)."
        );
        return;
      }
      setState(feed(state, input));
      setInput("");
    },
    [state, input]
  );

  const onReset = useCallback(() => {
    clearState();
    setState(defaultState());
    setInput("");
    setError(null);
  }, []);

  if (!ready || !state) {
    return (
      <div className="flex min-h-full flex-1 items-center justify-center bg-[#1a1625] font-sans text-zinc-200">
        <p className="text-sm tracking-wide text-zinc-500">Samagotchi waking up…</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-full flex-1 flex-col items-center justify-center bg-[#1a1625] px-4 py-10 font-sans text-zinc-100">
      <div className="w-full max-w-md">
        <header className="mb-6 text-center">
          <h1 className="text-xl font-semibold tracking-tight text-white">
            Samagotchi
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            One Twitter/X or Instagram design link per week keeps them alive.
          </p>
        </header>

        {/* Device shell */}
        <div
          className="relative overflow-hidden rounded-[2rem] border-4 border-[#2d2640] bg-gradient-to-b from-[#3d3555] to-[#2a2438] p-6 shadow-[0_20px_50px_rgba(0,0,0,0.45)]"
          style={{
            boxShadow:
              "0 24px 48px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06)",
          }}
        >
          <div className="absolute left-1/2 top-3 h-2 w-16 -translate-x-1/2 rounded-full bg-[#1f1a2e]" />

          {/* Screen */}
          <div
            className={`relative mt-6 rounded-2xl border-2 border-[#1a1528] bg-[#0f0d18] px-4 py-8 ${
              dead ? "opacity-90 grayscale" : ""
            }`}
          >
            <div
              className="pointer-events-none absolute inset-0 rounded-2xl opacity-[0.07]"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(0deg, transparent, transparent 2px, #fff 2px, #fff 3px)",
              }}
            />

            <div className="relative flex flex-col items-center gap-4">
              <div
                className="flex h-28 w-28 items-center justify-center rounded-full text-6xl"
                aria-hidden
              >
                {dead ? "💀" : vit === "thriving" ? "🎨" : vit === "ok" ? "🙂" : "🥺"}
              </div>
              <p className="text-center text-sm font-medium text-[#a8e6cf]">
                {moodLabel}
              </p>
              <div className="w-full rounded-lg bg-[#161322] px-3 py-2 text-center font-mono text-xs text-[#7dd3c0]">
                {dead ? (
                  <span className="text-rose-400">No link in time. Paste a post URL below to start again.</span>
                ) : (
                  <>
                    <span className="text-zinc-500">Next snack in </span>
                    <span className="font-semibold text-[#a8e6cf]">
                      {formatRemaining(msLeft)}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <form onSubmit={onSubmit} className="mt-6 space-y-3">
            <label htmlFor="url" className="sr-only">
              Design post URL
            </label>
            <input
              id="url"
              type="url"
              inputMode="url"
              placeholder="https://x.com/… or instagram.com/…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="w-full rounded-xl border border-[#3d3555] bg-[#161322] px-4 py-3 text-sm text-white placeholder:text-zinc-600 outline-none ring-[#7dd3c0] focus:border-[#7dd3c0] focus:ring-2"
            />
            {error ? (
              <p className="text-center text-xs text-rose-400">{error}</p>
            ) : null}
            <button
              type="submit"
              className="w-full rounded-xl bg-[#7dd3c0] py-3 text-sm font-semibold text-[#0f0d18] transition hover:brightness-110 active:scale-[0.99]"
            >
              {dead ? "Revive with a link" : "Feed design link"}
            </button>
          </form>
        </div>

        {state.feeds.length > 0 ? (
          <section className="mt-8">
            <h2 className="mb-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
              Recent feeds
            </h2>
            <ul className="space-y-2 text-sm">
              {state.feeds.slice(0, 6).map((f, i) => (
                <li
                  key={`${f.at}-${i}`}
                  className="truncate rounded-lg bg-[#252036] px-3 py-2"
                >
                  <a
                    href={f.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#7dd3c0] underline-offset-2 hover:underline"
                  >
                    {f.url}
                  </a>
                  <span className="ml-2 text-xs text-zinc-500">
                    {new Date(f.at).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <p className="mt-6 text-center text-xs text-zinc-600">
          Stored only in this browser.{" "}
          <button
            type="button"
            onClick={onReset}
            className="text-zinc-500 underline-offset-2 hover:text-zinc-400 hover:underline"
          >
            Reset pet
          </button>
        </p>
      </div>
    </div>
  );
}
