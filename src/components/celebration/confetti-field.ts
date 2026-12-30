export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  round: boolean;
  color: string;
  angle: number;
  spin: number;
  /** Giro em torno do próprio eixo, que faz o papel parecer virar no ar. */
  flip: number;
  flipSpeed: number;
}

const COLORS = ["#a9b8ff", "#fbbf24", "#4ade80", "#ffa500", "#3b82f6", "#ff8a7a", "#ffffff"];
const GRAVITY = 900;
/** Fração da velocidade que sobra após um segundo no ar. */
const DRAG = 0.22;

/** Física dos confetes, em pixels e segundos, sem depender da tela. */
export class ConfettiField {
  private particles: Particle[] = [];

  constructor(private readonly random: () => number = Math.random) {}

  get items(): readonly Particle[] {
    return this.particles;
  }

  /** Explosão para todos os lados, com mais força para cima. */
  burst(x: number, y: number, count: number, power: number): void {
    for (let i = 0; i < count; i++) {
      const direction = this.between(0, Math.PI * 2);
      const speed = power * this.between(0.25, 1);
      this.add(x, y, Math.cos(direction) * speed, Math.sin(direction) * speed - power * 0.45);
    }
  }

  /** Papéis que caem do alto, espalhados pela largura. */
  drop(width: number, count: number): void {
    for (let i = 0; i < count; i++) this.add(this.between(0, width), -20, this.between(-60, 60), this.between(40, 160));
  }

  step(seconds: number, height: number): void {
    const drag = DRAG ** seconds;
    for (const particle of this.particles) {
      particle.vx *= drag;
      particle.vy = particle.vy * drag + GRAVITY * seconds;
      particle.x += particle.vx * seconds;
      particle.y += particle.vy * seconds;
      particle.angle += particle.spin * seconds;
      particle.flip += particle.flipSpeed * seconds;
    }
    this.particles = this.particles.filter((particle) => particle.y < height + 40);
  }

  private add(x: number, y: number, vx: number, vy: number): void {
    this.particles.push({
      x,
      y,
      vx,
      vy,
      size: this.between(7, 13),
      round: this.random() < 0.3,
      color: COLORS[Math.floor(this.random() * COLORS.length)],
      angle: this.between(0, Math.PI * 2),
      spin: this.between(-5, 5),
      flip: this.between(0, Math.PI * 2),
      flipSpeed: this.between(4, 11),
    });
  }

  private between(min: number, max: number): number {
    return min + this.random() * (max - min);
  }
}
