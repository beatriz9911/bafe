import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GoNoGoAuditoryBlock, GoNoGoVisualBlock } from "@/core/blocks/go-nogo";
import { SpanAuditoryBlock, SpanVisualBlock } from "@/core/blocks/span";
import { TaskSwitchingAuditoryBlock, TaskSwitchingVisualBlock } from "@/core/blocks/task-switching";
import { FakeAudio, press, wait } from "./helpers";

let audio: FakeAudio;
let done: ReturnType<typeof vi.fn<() => void>>;

beforeEach(() => {
  vi.useFakeTimers();
  audio = new FakeAudio();
  done = vi.fn<() => void>();
});
afterEach(() => vi.useRealTimers());

function run<T extends { onComplete: () => void; start(): void }>(block: T): T {
  block.onComplete = done;
  block.start();
  return block;
}

describe("Go/No-Go visual", () => {
  const timing = { leadInMs: 1500, stimulusMs: 500, responseWindowMs: 500, cycleMs: 2000 };
  const create = (sequence: ("G" | "N")[], custom = timing) => run(new GoNoGoVisualBlock({ audio }, sequence, custom));

  it("classifica acerto, erro por ação, inibição e omissão", () => {
    const block = create(["G", "N", "N", "G"]);
    wait(1501); // o relógio simulado arredonda um timer de 0 ms para 1 ms
    expect(block.getSnapshot().stimulus).toBe("go");
    wait(320);
    block.handleKey(press(" "));
    expect(block.getSnapshot().stimulus).toBeNull();
    wait(1679);
    expect(block.getSnapshot().stimulus).toBe("nogo");
    wait(200);
    block.handleKey(press(" "));
    wait(1800 + 2000 + 1999);
    expect(done).not.toHaveBeenCalled();
    wait(1);
    expect(done).toHaveBeenCalledOnce();
    expect(block.rows.map((r) => [r.tipo_estimulo, r.tempo_reacao_ms, r.status])).toEqual([
      ["Go", 320, "A"],
      ["No-Go", 200, "E"],
      ["No-Go", "", "OK"],
      ["Go", "", "O"],
    ]);
  });

  it("ignora barra segurada e segunda resposta ao mesmo estímulo", () => {
    const block = create(["G", "G"]);
    wait(1600);
    block.handleKey(press(" "));
    block.handleKey(press(" "));
    wait(2000);
    block.handleKey(press(" ", { repeat: true }));
    wait(3000);
    expect(block.rows.map((r) => r.status)).toEqual(["A", "O"]);
  });

  it("usa a janela de resposta configurada", () => {
    const late = (responseWindowMs: number) => {
      const block = create(["G"], { ...timing, responseWindowMs });
      wait(1500 + 700);
      block.handleKey(press(" "));
      wait(3000);
      return block.rows[0].status;
    };
    expect(late(500)).toBe("O");
    expect(late(2000)).toBe("A");
  });
});

describe("Go/No-Go auditivo", () => {
  it("mede a partir do início da palavra e aceita resposta durante o silêncio", () => {
    const timing = { leadInMs: 2000, stimulusMs: 500, responseWindowMs: 1500, cycleMs: 1500 };
    const block = run(new GoNoGoAuditoryBlock({ audio }, ["luz", "sim", "mar"], "sim", (w) => `${w}.wav`, timing));
    wait(2000 + 1400);
    block.handleKey(press(" "));
    wait(100 + 1500 + 1500);
    expect(done).toHaveBeenCalledOnce();
    expect(audio.played).toEqual(["luz.wav", "sim.wav", "mar.wav"]);
    expect(block.rows).toEqual([
      { palavra: "luz", tipo: "Go", pressionou: "sim", tempo_reacao_ms: 1400, status: "A" },
      { palavra: "sim", tipo: "No-Go", pressionou: "nao", tempo_reacao_ms: "", status: "OK" },
      { palavra: "mar", tipo: "Go", pressionou: "nao", tempo_reacao_ms: "", status: "O" },
    ]);
  });
});

describe("Span", () => {
  const sequences = [
    [3, 8],
    [5, 1],
    [6, 2, 9],
    [4, 7, 1],
  ];
  const visual = (direction: "direct" | "inverse", phase: "training" | "official", list = sequences) =>
    run(new SpanVisualBlock({ audio }, { sequences: list, direction, phase }));
  const show = (length: number) => wait(1200 + length * 1300);
  const answer = (block: SpanVisualBlock, digits: number[]) => {
    digits.forEach((digit) => block.select(digit));
    block.submit();
  };

  it("pisca um quadrado por vez e só aceita cliques depois", () => {
    const block = visual("direct", "official");
    wait(1200);
    expect(block.getSnapshot()).toMatchObject({ stage: "presenting", flashing: 3 });
    block.select(9);
    wait(850);
    expect(block.getSnapshot().flashing).toBeNull();
    wait(450);
    expect(block.getSnapshot().flashing).toBe(8);
    wait(1300);
    expect(block.getSnapshot().stage).toBe("answering");
    answer(block, [3, 8]);
    expect(block.rows).toEqual([
      { etapa: "direta", span: 2, sequencia_esperada: "3 8", resposta_usuario: "3 8", acertou: "sim" },
    ]);
  });

  it("“Próximo” sem resposta conta como erro, como no site original", () => {
    const block = visual("direct", "official");
    show(2);
    block.submit();
    expect(done).not.toHaveBeenCalled();
    show(2);
    block.submit();
    expect(done).toHaveBeenCalledOnce();
    expect(block.rows.map((row) => [row.resposta_usuario, row.acertou])).toEqual([
      ["", "nao"],
      ["", "nao"],
    ]);
  });

  it("para após 2 erros no mesmo par, mas não com 1 erro em cada par", () => {
    const block = visual("direct", "official", [...sequences, [1, 5, 4, 7], [8, 2, 3, 6]]);
    const answers = [[3, 8], [1], [6, 2, 9], [1], [1], [1]];
    answers.forEach((digits, i) => {
      expect(done).not.toHaveBeenCalled();
      show([2, 2, 3, 3, 4, 4][i]);
      answer(block, digits);
    });
    expect(done).toHaveBeenCalledOnce();

    done.mockClear();
    const failing = visual("direct", "official");
    for (let i = 0; i < 2; i++) {
      show(2);
      answer(failing, [9]);
    }
    expect(done).toHaveBeenCalledOnce();
    expect(failing.rows).toHaveLength(2);
  });

  it("na etapa inversa espera a ordem de trás para frente", () => {
    const block = visual("inverse", "official");
    show(2);
    answer(block, [8, 3]);
    expect(block.rows[0]).toMatchObject({ etapa: "inversa", sequencia_esperada: "8 3", acertou: "sim" });
  });

  it("no treino repete a sequência até acertar e não registra nada", () => {
    const block = visual("direct", "training", [[8, 3]]);
    show(2);
    answer(block, [3, 8]);
    expect(block.getSnapshot().stage).toBe("retry");
    expect(audio.beeps.at(-1)).toBe(330);
    wait(2000);
    show(2);
    answer(block, [8, 3]);
    expect(done).toHaveBeenCalledOnce();
    expect(block.rows).toEqual([]);
  });

  it("Refazer apaga a seleção", () => {
    const block = visual("direct", "official");
    show(2);
    block.select(1);
    block.reset();
    answer(block, [3, 8]);
    expect(block.rows[0].resposta_usuario).toBe("3 8");
  });

  it("auditivo ignora dígitos digitados durante o áudio", () => {
    const config = { sequences, direction: "inverse", phase: "official" } as const;
    const block = run(new SpanAuditoryBlock({ audio }, config, (d) => `${d}.mp3`));
    wait(2500);
    expect(block.getSnapshot().stage).toBe("presenting");
    block.handleKey(press("7"));
    wait(500 + 2 * 1000 + 500);
    expect(block.getSnapshot().stage).toBe("answering");
    block.handleKey(press("8"));
    expect(block.getSnapshot().lastDigit).toBe(8);
    wait(1000);
    expect(block.getSnapshot().lastDigit).toBeNull();
    block.handleKey(press("3"));
    block.handleKey(press(" "));
    expect(block.rows).toEqual([
      { etapa: "inversa", span: 2, sequencia_apresentada: "3 8", resposta_usuario: "8 3", acertou: "sim" },
    ]);
  });
});

describe("Task Switching", () => {
  it("visual: conta erros, bloqueia 500 ms após o erro e mede até a resposta correta", () => {
    const trials = [
      { word: "Café", image: "", criterion: "Temperatura", correctKey: "l", isSwitch: false },
      { word: "Bolo", image: "", criterion: "Sabor", correctKey: "a", isSwitch: true },
    ] as const;
    const block = run(new TaskSwitchingVisualBlock({ audio }, 3, trials, "official"));
    wait(400);
    block.handleKey(press("a"));
    wait(100);
    block.handleKey(press("l"));
    expect(block.rows).toEqual([]);
    wait(400);
    block.handleKey(press("l"));
    block.handleKey(press("l"));
    expect(block.rows).toHaveLength(1);
    wait(150 + 300);
    block.handleKey(press("a"));
    wait(150);
    expect(done).toHaveBeenCalledOnce();
    expect(block.rows).toEqual([
      expect.objectContaining({ palavra: "Café", eh_troca: "nao", tempo_reacao_ms: 900, numero_erros: 1 }),
      expect.objectContaining({ palavra: "Bolo", eh_troca: "sim", tempo_reacao_ms: 300, numero_erros: 0 }),
    ]);
  });

  it("auditivo: mede do fim do áudio, com valor negativo se a resposta vier antes", () => {
    const trial = (digit: number) =>
      ({ digit, voice: "masculina", clip: `${digit}.mp3`, correctKey: "a", isSwitch: false }) as const;
    const block = run(new TaskSwitchingAuditoryBlock({ audio }, 1, [trial(2), trial(4)], "official", "erro.mp3"));
    wait(700);
    block.handleKey(press("l"));
    wait(100);
    block.handleKey(press("a"));
    wait(150 + 350);
    block.handleKey(press("a"));
    wait(150);
    expect(audio.played).toEqual(["2.mp3", "erro.mp3", "4.mp3"]);
    expect(block.rows).toEqual([
      expect.objectContaining({ tempo_reacao_ms: 300, tempo_desde_inicio_ms: 800, numero_erros: 1, tarefa: "" }),
      expect.objectContaining({ tempo_reacao_ms: -150, tempo_desde_inicio_ms: 350, numero_erros: 0 }),
    ]);
  });
});
