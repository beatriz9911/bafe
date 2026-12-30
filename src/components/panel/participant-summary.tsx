import { TEST_IDS } from "@/battery/catalog";
import { isAdmin } from "@/session/admin";

interface Props {
  id: string;
  done: number;
  onChange: () => void;
}

export function ParticipantSummary({ id, done, onChange }: Props) {
  return (
    <section aria-label="Participante atual" className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-2">
      <p className="min-w-0 break-words">
        <span className="text-slate">ID do participante:</span> <strong>{id}</strong>
        {isAdmin(id) && <span className="text-slate"> (nada é enviado)</span>}
      </p>
      <div className="flex items-center gap-2.5">
        <span aria-hidden className="flex gap-1">
          {TEST_IDS.map((id, i) => (
            <span key={id} className={`h-1.5 w-4 rounded-full ${i < done ? "bg-done" : "bg-line"}`} />
          ))}
        </span>
        <p className="text-slate" aria-live="polite">
          {done} de {TEST_IDS.length} concluídos
        </p>
      </div>
      <button type="button" onClick={onChange} className="text-accent font-semibold underline-offset-4 hover:underline">
        Trocar participante
      </button>
    </section>
  );
}
