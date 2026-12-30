import { describe, expect, it } from "vitest";
import { ConfettiField } from "@/components/celebration/confetti-field";

describe("confetes", () => {
  it("saem do ponto indicado, caem e desaparecem abaixo da tela", () => {
    const field = new ConfettiField();
    field.burst(400, 300, 50, 1000);
    expect(field.items).toHaveLength(50);
    expect(field.items.every(({ x, y }) => x === 400 && y === 300)).toBe(true);

    field.step(0.016, 720);
    expect(new Set(field.items.map(({ x }) => x)).size).toBeGreaterThan(1);

    for (let i = 0; i < 600; i++) field.step(0.016, 720);
    expect(field.items).toHaveLength(0);
  });
});
