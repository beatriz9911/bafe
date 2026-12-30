"use client";

import { useEffect, useRef } from "react";
import { ConfettiField } from "./confetti-field";

interface Props {
  /** Espera antes da explosão, em ms. */
  delay: number;
  count: number;
  power: number;
  /** Por quanto tempo continuam caindo papéis do alto, em ms. */
  rainFor?: number;
}

const RAIN_EVERY_MS = 90;

/** Confetes que saem do centro do elemento em que este componente está. */
export function Confetti({ delay, count, power, rainFor = 0 }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    const origin = canvas?.parentElement;
    if (!canvas || !context || !origin) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const field = new ConfettiField();
    const scale = window.devicePixelRatio || 1;
    const start = performance.now();
    let last = start;
    let lastRain = start;
    let exploded = false;
    let frame = requestAnimationFrame(draw);

    function draw(now: number) {
      if (!canvas || !context || !origin) return;
      const { innerWidth: width, innerHeight: height } = window;
      if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale)) {
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
      }
      const elapsed = now - start;
      if (!exploded && elapsed >= delay) {
        const box = origin.getBoundingClientRect();
        field.burst(box.left + box.width / 2, box.top + box.height / 2, count, power);
        exploded = true;
      }
      const raining = elapsed < delay + rainFor;
      if (exploded && raining && now - lastRain >= RAIN_EVERY_MS) {
        field.drop(width, 3);
        lastRain = now;
      }
      // Limita o passo para os papéis não saltarem quando a aba volta do segundo plano.
      field.step(Math.min(Math.max(now - last, 0), 40) / 1000, height);
      last = now;

      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.clearRect(0, 0, width, height);
      for (const { x, y, size, round, color, angle, flip } of field.items) {
        context.save();
        context.translate(x, y);
        context.rotate(angle);
        context.scale(1, Math.cos(flip));
        context.fillStyle = color;
        context.beginPath();
        if (round) context.arc(0, 0, size / 2, 0, Math.PI * 2);
        else context.rect(-size / 2, -size / 3, size, size / 1.5);
        context.fill();
        context.restore();
      }
      if (!exploded || raining || field.items.length > 0) frame = requestAnimationFrame(draw);
    }

    return () => cancelAnimationFrame(frame);
  }, [delay, count, power, rainFor]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-10 size-full" />;
}
