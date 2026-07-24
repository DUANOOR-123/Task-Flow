import { useMemo, useCallback, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
  type DragStartEvent,
  type DragEndEvent,
} from "@dnd-kit/core";
import type { Task, TaskStatus, ReorderTaskItem } from "../types";
import { tasksApi } from "../api/tasks";
import { KanbanColumn } from "./KanbanColumn";
import { TaskCard } from "./TaskCard";

const COLUMNS: TaskStatus[] = ["todo", "in-progress", "review", "done"];

interface KanbanBoardProps {
  tasks: Task[];
  memberNames: Map<string, string>;
  onTaskClick: (task: Task) => void;
  onReorder: (updated: Task[]) => void;
}

export function KanbanBoard({
  tasks,
  memberNames,
  onTaskClick,
  onReorder,
}: KanbanBoardProps) {
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    })
  );

  const grouped = useMemo(() => {
    const map: Record<TaskStatus, Task[]> = {
      todo: [],
      "in-progress": [],
      review: [],
      done: [],
    };
    for (const task of [...tasks].sort((a, b) => a.position - b.position)) {
      map[task.status].push(task);
    }
    return map;
  }, [tasks]);

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const task = tasks.find((t) => t.id === event.active.id);
      if (task) setActiveTask(task);
    },
    [tasks]
  );

  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      setActiveTask(null);
      const { active, over } = event;
      if (!over) return;

      const activeId = active.id as string;
      const overId = over.id as string;

      const activeTask = tasks.find((t) => t.id === activeId);
      if (!activeTask) return;

      let targetStatus: TaskStatus;
      let targetIndex: number;

      const isOverColumn = COLUMNS.includes(overId as TaskStatus);
      if (isOverColumn) {
        targetStatus = overId as TaskStatus;
        targetIndex = grouped[targetStatus].length;
      } else {
        const overTask = tasks.find((t) => t.id === overId);
        if (!overTask) return;
        targetStatus = overTask.status;
        targetIndex = grouped[targetStatus].findIndex((t) => t.id === overId);
        if (targetIndex === -1) targetIndex = grouped[targetStatus].length;
      }

      if (
        activeTask.status === targetStatus &&
        activeTask.id === grouped[targetStatus][targetIndex]?.id
      ) {
        return;
      }

      const newGrouped: Record<TaskStatus, Task[]> = {
        todo: [...grouped.todo],
        "in-progress": [...grouped["in-progress"]],
        review: [...grouped.review],
        done: [...grouped.done],
      };

      const oldStatus = activeTask.status;
      const oldIndex = newGrouped[oldStatus].findIndex(
        (t) => t.id === activeId
      );
      if (oldIndex > -1) {
        newGrouped[oldStatus].splice(oldIndex, 1);
      }
      if (targetIndex > newGrouped[targetStatus].length) {
        targetIndex = newGrouped[targetStatus].length;
      }
      newGrouped[targetStatus].splice(targetIndex, 0, {
        ...activeTask,
        status: targetStatus,
      });

      const reorderItems: ReorderTaskItem[] = [];
      for (const status of COLUMNS) {
        newGrouped[status].forEach((task, idx) => {
          if (task.position !== idx || task.status !== status) {
            reorderItems.push({ taskId: task.id, status, position: idx });
          }
        });
      }

      const updatedTasks: Task[] = [];
      for (const status of COLUMNS) {
        newGrouped[status].forEach((task, idx) => {
          updatedTasks.push({ ...task, status, position: idx });
        });
      }

      onReorder(updatedTasks);

      if (reorderItems.length > 0) {
        const res = await tasksApi.reorder(reorderItems);
        if (!res.success) {
          onReorder(tasks);
        }
      }
    },
    [tasks, grouped, onReorder]
  );

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="kanban-board">
        {COLUMNS.map((status) => (
          <KanbanColumn
            key={status}
            status={status}
            tasks={grouped[status]}
            memberNames={memberNames}
            onTaskClick={onTaskClick}
          />
        ))}
      </div>
      <DragOverlay dropAnimation={null}>
        {activeTask ? (
          <TaskCard
            task={activeTask}
            assigneeName={
              activeTask.assigneeId
                ? (memberNames.get(activeTask.assigneeId) ?? null)
                : null
            }
            onClick={() => {}}
            isDragOverlay
          />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
