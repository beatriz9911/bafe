import type { ComponentProps } from "react";
import { CheckIcon } from "../check-icon";
import { Confetti } from "./confetti";

/** Check que se desenha e solta confetes. `delay` atrasa tudo junto. */
export function SuccessBadge({ delay = 0, ...confetti }: ComponentProps<typeof Confetti>) {
  return (
    <span
      className="relative grid size-24 place-items-center"
      style={{ "--delay": `${delay}ms` } as React.CSSProperties}
    >
      <span className="animate-shockwave border-done-bright absolute inset-0 rounded-full border-4" />
      <span className="animate-pop bg-done-bright text-night grid size-full place-items-center rounded-full">
        <CheckIcon className="animate-draw size-14" />
      </span>
      <Confetti delay={delay + 260} {...confetti} />
    </span>
  );
}
