import { useState, useCallback, useMemo } from "react";
import type { Task, TaskFilters, TaskStatus, Priority } from "../types";

const EMPTY: TaskFilters = {
  search: "",
  assigneeId: "",
  status: "" as TaskStatus,
  priority: "" as Priority,
  dueFrom: "",
  dueTo: "",
};

export function useTaskFilters(tasks: Task[]) {
  const [filters, setFilters] = useState<Partial<TaskFilters>>(EMPTY);

  const update = useCallback(<K extends keyof TaskFilters>(key: K, value: TaskFilters[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }, []);

  const reset = useCallback(() => setFilters(EMPTY), []);

  const activeCount = useMemo(() => {
    let n = 0;
    if (filters.search) n++;
    if (filters.assigneeId) n++;
    if (filters.status) n++;
    if (filters.priority) n++;
    if (filters.dueFrom) n++;
    if (filters.dueTo) n++;
    return n;
  }, [filters]);

  const filtered = useMemo(() => {
    return tasks.filter((task) => {
      if (filters.search) {
        const q = filters.search.toLowerCase();
        if (!task.title.toLowerCase().includes(q)) return false;
      }
      if (filters.assigneeId) {
        if (task.assigneeId !== filters.assigneeId) return false;
      }
      if (filters.status) {
        if (task.status !== filters.status) return false;
      }
      if (filters.priority) {
        if (task.priority !== filters.priority) return false;
      }
      if (filters.dueFrom) {
        if (!task.dueDate || task.dueDate < filters.dueFrom) return false;
      }
      if (filters.dueTo) {
        if (!task.dueDate || task.dueDate > filters.dueTo) return false;
      }
      return true;
    });
  }, [tasks, filters]);

  return { filters, filtered, update, reset, activeCount };
}
