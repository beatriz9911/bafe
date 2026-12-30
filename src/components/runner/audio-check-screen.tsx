import type { AudioCheck } from "@/core/audio-check";
import type { StartKeys } from "@/core/keyboard";
import { RichText } from "../rich-text";
import { useObservable } from "../use-observable";
import { StartButton } from "./start-button";
import { PrimaryButton, Screen, ScreenTitle, SecondaryButton, TypedDigit } from "./ui";

interface Props {
  check: AudioCheck;
  startKeys: StartKeys;
  onContinue: () => void;
  onLeave: () => void;
}

export function AudioCheckScreen({ check, startKeys, onContinue, onLeave }: Props) {
  const { status, playing, played, answer, lastTyped } = useObservable(check);
  const { mode, instruction, options } = check.config;
  /** Só algarismos: teclado 3 × 3 centralizado, em qualquer tamanho de tela. */
  const isKeypad = options.every(({ label }) => /^\d$/.test(label));

  if (status === "passed") {
    return (
      <Screen>
        <div className="grid max-w-3xl gap-8 text-center">
          <ScreenTitle>Perfeito! Áudio validado.</ScreenTitle>
          <StartButton label="Ver instruções" startKeys={startKeys} onStart={onContinue} />
        </div>
      </Screen>
    );
  }

  if (status === "blocked") {
    return (
      <Screen>
        <div className="grid max-w-3xl justify-items-center gap-8 text-center" role="alert">
          <ScreenTitle>Parece haver um problema no áudio</ScreenTitle>
          <p className="text-xl">Por favor, chame o avaliador para obter ajuda.</p>
          <PrimaryButton onClick={onLeave}>Voltar ao painel</PrimaryButton>
        </div>
      </Screen>
    );
  }

  return (
    <Screen>
      <div className="grid w-full max-w-3xl gap-8 text-center">
        <ScreenTitle>Teste de áudio</ScreenTitle>
        <p className="text-xl">
          <RichText>{instruction}</RichText>
        </p>
        <div>
          <SecondaryButton onClick={() => check.play()} disabled={playing}>
            {playing ? "Reproduzindo…" : played ? "Reproduzir novamente" : "Reproduzir áudio"}
          </SecondaryButton>
        </div>

        {mode === "type" ? (
          <TypedDigit>{lastTyped}</TypedDigit>
        ) : (
          <div className={`grid grid-cols-3 gap-3 ${isKeypad ? "mx-auto w-full max-w-xs" : "sm:grid-cols-5"}`}>
            {options.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={answer.includes(value)}
                onClick={() => check.toggle(value)}
                className="bg-deck hover:border-mist aria-pressed:border-glow aria-pressed:bg-glow aria-pressed:text-night rounded-xl border-2 border-transparent py-4 text-2xl font-bold"
              >
                {label}
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-4">
          <PrimaryButton onClick={() => check.verify()} disabled={!check.canVerify}>
            Verificar
          </PrimaryButton>
          {mode === "type" && (
            <SecondaryButton onClick={() => check.reset()} disabled={answer.length === 0}>
              Refazer
            </SecondaryButton>
          )}
        </div>
        <p role="status" className="text-alert min-h-7 text-lg font-semibold">
          {status === "wrong" && "Incorreto. Ouça novamente e tente de novo."}
        </p>
      </div>
    </Screen>
  );
}
