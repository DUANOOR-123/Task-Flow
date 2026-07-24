import { useParams, useNavigate } from "react-router-dom";
import { useTaskFilters } from "../hooks/useTaskFilters";
import { useProjectDetail } from "../hooks/useProjectDetail";
import { Skeleton } from "../components/Skeleton";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { FilterBar } from "../components/FilterBar";
import { KanbanBoard } from "../components/KanbanBoard";
import { TaskDrawer } from "../components/TaskDrawer";
import { CreateTaskModal } from "../components/CreateTaskModal";

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    project,
    tasks,
    loading,
    error,
    deleteOpen,
    deleting,
    selectedTask,
    createOpen,
    setDeleteOpen,
    setCreateOpen,
    memberNames,
    handleTaskClick,
    handleDrawerClose,
    handleTaskUpdate,
    handleTaskDelete,
    handleReorderTasks,
    handleCreateTask,
    handleDeleteProject,
    isOwner,
  } = useProjectDetail(id);

  const { filters, filtered, update: updateFilter, reset: resetFilters, activeCount } =
    useTaskFilters(tasks);

  if (loading) {
    return (
      <div className="project-detail">
        <Skeleton count={1} height={48} />
        <div className="kanban-board">
          {(["todo", "in-progress", "review", "done"] as const).map((col) => (
            <div key={col} className="kanban-column">
              <Skeleton count={3} height={80} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="project-detail">
        <div className="error-banner">
          <p>{error || "Project not found"}</p>
          <button
            className="btn-secondary"
            onClick={() => navigate("/dashboard")}
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="project-detail">
      <header className="project-detail-header">
        <div>
          <button
            className="btn-link"
            onClick={() => navigate("/dashboard")}
          >
            &larr; Projects
          </button>
          <h1>{project.name}</h1>
          {project.description && (
            <p className="project-description">{project.description}</p>
          )}
        </div>
        <div className="project-detail-actions">
          <span className="member-count">
            {project.members.length} member
            {project.members.length !== 1 && "s"}
          </span>
          {isOwner && (
            <button
              className="btn-danger"
              onClick={() => setDeleteOpen(true)}
            >
              Delete
            </button>
          )}
        </div>
      </header>

      <div className="kanban-toolbar">
        <button
          className="btn-primary"
          onClick={() => setCreateOpen(true)}
        >
          + New Task
        </button>
      </div>

      <FilterBar
        filters={filters}
        memberNames={memberNames}
        members={project.members}
        activeCount={activeCount}
        onUpdate={updateFilter}
        onReset={resetFilters}
      />

      <KanbanBoard
        tasks={filtered}
        memberNames={memberNames}
        onTaskClick={handleTaskClick}
        onReorder={handleReorderTasks}
      />

      <TaskDrawer
        task={selectedTask}
        assigneeName={
          selectedTask?.assigneeId
            ? (memberNames.get(selectedTask.assigneeId) ?? null)
            : null
        }
        onClose={handleDrawerClose}
        onUpdate={handleTaskUpdate}
        onDelete={handleTaskDelete}
      />

      <CreateTaskModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={handleCreateTask}
        members={project.members}
        memberNames={memberNames}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Delete project"
        message={`Are you sure you want to delete "${project.name}"? All tasks will be removed.`}
        confirmLabel={deleting ? "Deleting..." : "Delete"}
        danger
        onConfirm={handleDeleteProject}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  );
}
