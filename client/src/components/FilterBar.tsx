import { useState, useRef, useEffect } from "react";
import type { TaskFilters, TaskStatus, Priority, ProjectMember } from "../types";

interface FilterBarProps {
  filters: Partial<TaskFilters>;
  memberNames: Map<string, string>;
  members: ProjectMember[];
  activeCount: number;
  onUpdate: <K extends keyof TaskFilters>(key: K, value: TaskFilters[K]) => void;
  onReset: () => void;
}

const STATUS_OPTIONS: { value: TaskStatus; label: string }[] = [
  { value: "todo", label: "To Do" },
  { value: "in-progress", label: "In Progress" },
  { value: "review", label: "Review" },
  { value: "done", label: "Done" },
];

const PRIORITY_OPTIONS: { value: Priority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

export function FilterBar({
  filters,
  memberNames,
  members,
  activeCount,
  onUpdate,
  onReset,
}: FilterBarProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchDraft, setSearchDraft] = useState(filters.search ?? "");
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    const id = setTimeout(() => {
      onUpdate("search", searchDraft);
    }, 200);
    return () => clearTimeout(id);
  }, [searchDraft, onUpdate]);

  return (
    <div className="filter-bar">
      <div className="filter-bar-row">
        {searchOpen ? (
          <div className="filter-search-input-wrap">
            <input
              ref={searchRef}
              type="text"
              className="filter-search-input"
              placeholder="Search tasks..."
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              onBlur={() => { if (!searchDraft) setSearchOpen(false); }}
            />
            <button
              className="filter-search-clear"
              onClick={() => { setSearchDraft(""); setSearchOpen(false); }}
            >
              ✕
            </button>
          </div>
        ) : (
          <button className="filter-btn" onClick={() => setSearchOpen(true)}>
            🔍 Search
          </button>
        )}

        <select
          className="filter-select"
          value={(filters.status as string) ?? ""}
          onChange={(e) => onUpdate("status", (e.target.value || ("" as TaskStatus)) as TaskStatus)}
        >
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>

        <select
          className="filter-select"
          value={(filters.assigneeId as string) ?? ""}
          onChange={(e) => onUpdate("assigneeId", e.target.value)}
        >
          <option value="">All assignees</option>
          {members.map((m) => (
            <option key={m.userId} value={m.userId}>
              {memberNames.get(m.userId) ?? m.userId.slice(0, 8)}
            </option>
          ))}
        </select>

        <select
          className="filter-select"
          value={(filters.priority as string) ?? ""}
          onChange={(e) => onUpdate("priority", (e.target.value || ("" as Priority)) as Priority)}
        >
          <option value="">All priorities</option>
          {PRIORITY_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>

        <div className="filter-date-group">
          <input
            type="date"
            className="filter-date"
            value={filters.dueFrom ?? ""}
            onChange={(e) => onUpdate("dueFrom", e.target.value)}
          />
          <span className="filter-date-sep">–</span>
          <input
            type="date"
            className="filter-date"
            value={filters.dueTo ?? ""}
            onChange={(e) => onUpdate("dueTo", e.target.value)}
          />
        </div>

        {activeCount > 0 && (
          <button className="filter-reset-btn" onClick={onReset}>
            Clear {activeCount} filter{activeCount > 1 ? "s" : ""}
          </button>
        )}
      </div>
    </div>
  );
}
