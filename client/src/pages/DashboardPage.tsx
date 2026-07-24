import { useNavigate } from "react-router-dom";
import { Skeleton } from "../components/Skeleton";
import { EmptyState } from "../components/EmptyState";
import { CreateProjectModal } from "../components/CreateProjectModal";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { ProjectCard } from "../components/ProjectCard";
import { MyTasksList } from "../components/MyTasksList";
import { useDashboardData } from "../hooks/useDashboardData";

export function DashboardPage() {
  const navigate = useNavigate();
  const {
    user,
    logout,
    projects,
    loading,
    createOpen,
    deleteTarget,
    deleting,
    setCreateOpen,
    setDeleteTarget,
    handleCreate,
    handleDelete,
    projectStatsMap,
    myTasks,
  } = useDashboardData();

  return (
    <div className="dashboard">
      <header>
        <h1>Projects</h1>
        <div>
          <span>Hi, {user?.name}</span>
          <button className="btn-secondary" onClick={logout}>
            Logout
          </button>
        </div>
      </header>

      {loading ? (
        <Skeleton count={3} height={120} />
      ) : projects.length === 0 ? (
        <EmptyState
          icon="📁"
          title="No projects yet"
          description="Create your first project to get started."
          action={
            <button
              className="btn-primary"
              onClick={() => setCreateOpen(true)}
            >
              New Project
            </button>
          }
        />
      ) : (
        <>
          <div className="toolbar">
            <button
              className="btn-primary"
              onClick={() => setCreateOpen(true)}
            >
              + New Project
            </button>
          </div>
          <div className="project-grid">
            {projects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                stats={projectStatsMap.get(project.id)}
                onOpen={(projectId) => navigate(`/projects/${projectId}`)}
                onDelete={setDeleteTarget}
              />
            ))}
          </div>

          {myTasks.length > 0 && <MyTasksList tasks={myTasks} onOpen={(projectId) => navigate(`/projects/${projectId}`)} />}
        </>
      )}

      <CreateProjectModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={handleCreate}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete project"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This cannot be undone.`}
        confirmLabel={deleting ? "Deleting..." : "Delete"}
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
