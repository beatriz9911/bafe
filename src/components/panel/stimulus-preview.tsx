import type { TestId } from "@/battery/catalog";
import { SQUARES } from "@/battery/span";
import { CUES } from "@/battery/task-switching";

/* Miniaturas do que a pessoa verá ou ouvirá em cada teste. */

function Wave({ heights, className }: { heights: readonly number[]; className: string }) {
  return (
    <span className="flex h-12 items-center gap-1">
      {heights.map((height, i) => (
        <span key={i} className={`w-1 rounded-full ${className}`} style={{ height: `${height}%` }} />
      ))}
    </span>
  );
}

function Circles() {
  return (
    <span className="flex items-center gap-4">
      <span className="bg-go size-14 rounded-full" />
      <span className="bg-go size-14 rounded-full" />
      <span className="bg-nogo size-14 rounded-full" />
    </span>
  );
}

function Words() {
  return (
    <span className="flex items-center gap-6">
      <Wave heights={[25, 60, 95, 55, 30]} className="bg-glow" />
      <Wave heights={[40, 90, 60, 80, 25]} className="bg-glow" />
      <Wave heights={[30, 75, 100, 70, 35]} className="bg-nogo" />
      <Wave heights={[20, 55, 85, 95, 40]} className="bg-glow" />
    </span>
  );
}

function Board() {
  const lit = new Set([4, 6]);
  return (
    <span className="relative block h-24 w-48">
      {SQUARES.map(({ id, x, y }) => (
        <span
          key={id}
          className={`absolute h-4 w-6 -translate-1/2 rounded-sm ${lit.has(id) ? "bg-flash" : "bg-square"}`}
          style={{ left: `${x}%`, top: `${y}%` }}
        />
      ))}
    </span>
  );
}

function Digits() {
  return (
    <span className="flex items-baseline gap-5 text-5xl font-bold">
      <span className="opacity-35">4</span>
      <span className="opacity-65">7</span>
      <span>1</span>
    </span>
  );
}

function Foods() {
  return (
    <span className="flex gap-3">
      {[
        { image: "sorvete", cue: CUES.Temperatura.symbol },
        { image: "pizza", cue: CUES.Sabor.symbol },
      ].map(({ image, cue }) => (
        <span key={image} className="grid justify-items-center gap-1 text-xl leading-none">
          {cue}
          {/* eslint-disable-next-line @next/next/no-img-element -- mesma imagem usada no teste, já em cache */}
          <img src={`/imagens/alimentos/${image}.jpg`} alt="" className="h-15 w-26 rounded-md object-cover" />
        </span>
      ))}
    </span>
  );
}

function Voices() {
  return (
    <span className="flex items-center gap-7 text-4xl font-bold">
      <span className="flex items-center gap-3">
        <Wave heights={[45, 100, 70, 90, 50]} className="bg-glow" />8
      </span>
      <span className="flex items-center gap-3">
        <Wave heights={[25, 50, 75, 45, 60]} className="bg-flash" />3
      </span>
    </span>
  );
}

const PREVIEWS: Record<TestId, () => React.ReactNode> = {
  "go-nogo-visual": Circles,
  "go-nogo-auditivo": Words,
  "span-visual": Board,
  "span-auditivo": Digits,
  "task-switching-visual": Foods,
  "task-switching-auditivo": Voices,
};

export function StimulusPreview({ id }: { id: TestId }) {
  const Preview = PREVIEWS[id];
  return <Preview />;
}
