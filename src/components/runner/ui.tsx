import type { ComponentProps, ReactNode } from "react";

export function Screen({ children }: { children: ReactNode }) {
  return <main className="on-night bg-night grid min-h-dvh place-items-center px-6 py-10 text-white">{children}</main>;
}

export function ScreenTitle({ children }: { children: ReactNode }) {
  return <h1 className="text-4xl font-bold tracking-tight text-balance sm:text-5xl">{children}</h1>;
}

export function PrimaryButton({ large = false, ...props }: ComponentProps<"button"> & { large?: boolean }) {
  return (
    <button
      type="button"
      {...props}
      className={`${large ? "px-6 py-6 text-2xl text-balance sm:px-12 sm:text-3xl" : "px-8 py-4 text-xl"} bg-glow text-night rounded-xl font-bold transition-colors hover:bg-white disabled:bg-edge disabled:text-mist`}
    />
  );
}

export function SecondaryButton(props: ComponentProps<"button">) {
  return (
    <button
      type="button"
      {...props}
      className="border-edge hover:border-mist rounded-xl border-2 px-8 py-4 text-xl font-bold transition-colors disabled:opacity-50"
    />
  );
}

/** Moldura fixa em que cada número digitado aparece e some. */
export function TypedDigit({ children }: { children: string | number | null }) {
  const filled = children !== null && children !== "";
  return (
    <p
      role="status"
      className={`${filled ? "border-glow" : "border-edge"} bg-deck mx-auto grid size-48 place-items-center rounded-3xl border-4 text-9xl leading-none font-bold transition-colors`}
    >
      {children}
    </p>
  );
}

const KEY_TONES = {
  idle: "border-edge bg-deck",
  neutral: "border-mist bg-edge",
  correct: "border-[#4ade80] bg-[#14532d]",
  wrong: "border-alert bg-[#7f1d1d]",
};

export function KeyCap({ children, tone = "idle" }: { children: string; tone?: keyof typeof KEY_TONES }) {
  return (
    <kbd
      className={`${KEY_TONES[tone]} grid size-16 shrink-0 place-items-center rounded-xl border-2 border-b-[6px] font-sans text-3xl font-bold`}
    >
      {children}
    </kbd>
  );
}

export function SpeakerIcon() {
  return (
    <svg viewBox="0 0 64 64" className="size-32" fill="none" stroke="currentColor" strokeWidth="4" aria-hidden>
      <path d="M10 25h11l15-12v38L21 39H10z" fill="currentColor" strokeLinejoin="round" />
      <path d="M44 24c4 4 4 12 0 16M51 17c8 8 8 22 0 30" strokeLinecap="round" />
    </svg>
  );
}
