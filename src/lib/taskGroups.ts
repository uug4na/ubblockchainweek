"use client";

import { useEffect } from "react";
import type { TaskAction } from "@/data/rewards";
import { api } from "@/lib/me";
import { useRemembered } from "@/lib/useRemembered";

// Social task groups (owner, 29 Nov; 0110): crew make them in staff Social tasks. Each group has steps (a link and
// what to do, proved with a screenshot) and pays its stars once, when the crew approve the last step.
export type TaskStep = { id: string; title: string; body: string; cta: string; href: string; mn: { title: string; body: string; cta: string } | null; actions?: TaskAction[] };
export type TaskGroup = { id: string; title: string; titleMn: string | null; note: string; platform: string; stars: number; steps: TaskStep[] };

export function useTaskGroups() {
  const [saved, setList] = useRemembered<TaskGroup[]>("taskgroups");
  useEffect(() => {
    let on = true;
    api<TaskGroup[]>("/api/rpc/app_task_groups").then((d) => on && setList(Array.isArray(d) ? d : [])).catch(() => {});
    return () => { on = false; };
  }, [setList]);
  return saved ?? [];
}
