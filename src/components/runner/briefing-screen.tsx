import type { Briefing, BriefingRule } from "@/core/experiment";
import type { StartKeys } from "@/core/keyboard";
import { RichText } from "../rich-text";
import { StartButton } from "./start-button";
import { KeyCap, Screen, ScreenTitle } from "./ui";

interface Props {
  briefing: Briefing;
  secondsLeft: number;
  startKeys: StartKeys;
  onContinue: () => void;
}

export function BriefingScreen({ briefing, secondsLeft, startKeys, onContinue }: Props) {
  const { title, paragraphs, task, steps, rules, notes, action } = briefing;
  return (
    <Screen>
      <article className="grid w-full max-w-3xl gap-7 text-center">
        <ScreenTitle>{title}</ScreenTitle>
        {(paragraphs || task) && (
          <div className="grid gap-4">
            {paragraphs?.map((text) => (
              <p key={text} className="text-mist text-xl leading-relaxed text-balance">
                <RichText>{text}</RichText>
              </p>
            ))}
            {task && (
              <p className="text-2xl leading-snug text-balance">
                <RichText>{task}</RichText>
              </p>
            )}
          </div>
        )}
        {steps && <Steps steps={steps} />}
        {rules && (
          <ul className="grid gap-4 sm:grid-cols-2">
            {rules.map((rule) => (
              <Rule key={rule.title} rule={rule} />
            ))}
          </ul>
        )}
        {notes && (
          <ul className="text-mist grid gap-x-8 gap-y-3 text-lg leading-snug sm:grid-cols-3">
            {notes.map((note) => (
              <li key={note} className="text-balance">
                <RichText>{note}</RichText>
              </li>
            ))}
          </ul>
        )}
        <StartButton
          label={action}
          wait={{ seconds: briefing.waitSeconds, left: secondsLeft, label: briefing.waitLabel }}
          startKeys={startKeys}
          onStart={onContinue}
        />
      </article>
    </Screen>
  );
}

function Steps({ steps }: { steps: readonly string[] }) {
  return (
    <ol className="bg-deck divide-edge divide-y rounded-2xl px-6 text-left">
      {steps.map((step, i) => (
        <li key={step} className="flex gap-5 py-5">
          <span aria-hidden className="text-glow w-6 shrink-0 text-center text-3xl leading-none font-bold">
            {i + 1}
          </span>
          <p className="text-xl leading-relaxed">
            <RichText>{step}</RichText>
          </p>
        </li>
      ))}
    </ol>
  );
}

function Rule({ rule }: { rule: BriefingRule }) {
  return (
    <li className="bg-deck grid content-start justify-items-center gap-3 rounded-2xl p-5">
      <Marker marker={rule.marker} />
      <div>
        <p className="text-2xl font-bold whitespace-pre-line">{rule.title}</p>
        {rule.text && (
          <p className="text-mist mt-1 text-lg leading-snug text-balance">
            <RichText>{rule.text}</RichText>
          </p>
        )}
      </div>
    </li>
  );
}

function Marker({ marker }: { marker: BriefingRule["marker"] }) {
  if (marker.type === "key") return <KeyCap tone="neutral">{marker.label}</KeyCap>;
  return (
    <span className="grid size-20 shrink-0 place-items-center rounded-full bg-night" aria-hidden>
      <span className={`size-14 rounded-full ${marker.color === "go" ? "bg-go" : "bg-nogo"}`} />
    </span>
  );
}
