import type { Project, ProjectStats } from "../types";

interface ProjectCardProps {
  project: Project;
  stats?: ProjectStats;
  onOpen: (projectId: string) => void;
  onDelete: (project: Project) => void;
}

export function ProjectCard({ project, stats, onOpen, onDelete }: ProjectCardProps) {
  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

  return (
    <div
      key={project.id}
      className="project-card"
      onClick={() => onOpen(project.id)}
    >
      <div className="project-card-header">
        <h3>{project.name}</h3>
        <button
          className="btn-icon"
          title="Delete project"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(project);
          }}
        >
          &times;
        </button>
      </div>
      {project.description && (
        <p className="project-card-desc">{project.description}</p>
      )}
      {stats && (
        <div className="project-card-stats">
          <div className="project-stats-row">
            <span className="stat-item">
              <span className="stat-value">{stats.total}</span>
              <span className="stat-label">Total</span>
            </span>
            <span className="stat-item">
              <span className="stat-value stat-completed">{stats.completed}</span>
              <span className="stat-label">Done</span>
            </span>
            <span className="stat-item">
              <span className={`stat-value ${stats.overdue > 0 ? "stat-overdue" : ""}`}>
                {stats.overdue}
              </span>
              <span className="stat-label">Overdue</span>
            </span>
          </div>
          <div className="progress-bar">
            <div className="progress-bar-fill" style={{ width: `${stats.progress}%` }} />
          </div>
          <span className="progress-label">{stats.progress}%</span>
        </div>
      )}
      <span className="project-card-date">Created {formatDate(project.createdAt)}</span>
    </div>
  );
}
