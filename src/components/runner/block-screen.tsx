import type { Block } from "@/core/blocks/block";
import { GoNoGoAuditoryBlock, GoNoGoVisualBlock } from "@/core/blocks/go-nogo";
import { SpanAuditoryBlock, SpanVisualBlock } from "@/core/blocks/span";
import { TaskSwitchingAuditoryBlock, TaskSwitchingVisualBlock } from "@/core/blocks/task-switching";
import { GoNoGoAuditoryScreen, GoNoGoVisualScreen } from "./go-nogo-screens";
import { SpanAuditoryScreen, SpanVisualScreen } from "./span-screens";
import { TaskSwitchingAuditoryScreen, TaskSwitchingVisualScreen } from "./task-switching-screens";

export function BlockScreen({ block }: { block: Block }) {
  if (block instanceof GoNoGoVisualBlock) return <GoNoGoVisualScreen block={block} />;
  if (block instanceof GoNoGoAuditoryBlock) return <GoNoGoAuditoryScreen block={block} />;
  if (block instanceof SpanVisualBlock) return <SpanVisualScreen block={block} />;
  if (block instanceof SpanAuditoryBlock) return <SpanAuditoryScreen block={block} />;
  if (block instanceof TaskSwitchingVisualBlock) return <TaskSwitchingVisualScreen block={block} />;
  if (block instanceof TaskSwitchingAuditoryBlock) return <TaskSwitchingAuditoryScreen block={block} />;
  throw new Error("Bloco sem tela correspondente");
}
