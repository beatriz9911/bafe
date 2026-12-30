import type { ExperimentDefinition } from "@/core/experiment";
import type { TestId } from "./catalog";
import { goNoGoAuditory, goNoGoVisual } from "./go-nogo";
import { spanAuditory, spanVisual } from "./span";
import { taskSwitchingAuditory, taskSwitchingVisual } from "./task-switching";

export const DEFINITIONS: { [Id in TestId]: ExperimentDefinition<Id> } = {
  "go-nogo-visual": goNoGoVisual,
  "go-nogo-auditivo": goNoGoAuditory,
  "span-visual": spanVisual,
  "span-auditivo": spanAuditory,
  "task-switching-visual": taskSwitchingVisual,
  "task-switching-auditivo": taskSwitchingAuditory,
};
