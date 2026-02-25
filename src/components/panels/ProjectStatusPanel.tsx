import React, { useEffect, useRef } from "react";
import { HUDPanel } from "@components/hud/HUDPanel";
import { StatusDot } from "@components/ui/StatusDot";
import { LoadingSkeleton } from "@components/ui/LoadingSkeleton";
import { useProjectStore, type Project } from "@stores/projectStore";
import { useProjects } from "@hooks/useProjects";
import { formatRelativeTime } from "@lib/formatters";
import { liquidFill } from "@lib/animations";
import { PROJECT_STATUS_COLORS, COLORS } from "@lib/constants";

/**
 * Project Status Panel — shows active Hiraya Digital projects.
 * Data sourced from SQLite (populated from local JSON config or Settings UI).
 * P1 feature.
 */
export const ProjectStatusPanel: React.FC = () => {
  const { projects, activeCount, isLoading } = useProjectStore();
  const { refresh } = useProjects();

  const headerRight = (
    <div className="flex items-center gap-2">
      <span className="font-mono text-[9px] text-cyan-green">
        {activeCount} active
      </span>
      <button
        onClick={refresh}
        className="text-dim-gray hover:text-cyan-green transition-colors font-mono text-[9px]"
        onMouseDown={(e) => e.stopPropagation()}
        title="Refresh"
      >
        ↻
      </button>
    </div>
  );

  return (
    <HUDPanel
      id="projects"
      title="PROJECTS"
      titleColor={COLORS.CYAN_GREEN}
      headerRight={headerRight}
      defaultWidth={340}
      defaultHeight={240}
    >
      {isLoading && projects.length === 0 ? (
        <LoadingSkeleton lines={3} />
      ) : projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-20 gap-2">
          <span className="text-dim-gray text-[10px] font-mono">No projects configured</span>
          <span className="text-dim-gray text-[9px]">Add projects in Settings</span>
        </div>
      ) : (
        <div className="p-2 space-y-2">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}
    </HUDPanel>
  );
};

interface ProjectCardProps {
  project: Project;
}

const ProjectCard: React.FC<ProjectCardProps> = ({ project }) => {
  const progressRef = useRef<HTMLDivElement>(null);
  const statusColor = PROJECT_STATUS_COLORS[project.status] ?? COLORS.CYAN_GREEN;
  const hasAnimated = useRef(false);

  // Liquid fill animation on first render
  useEffect(() => {
    if (progressRef.current && !hasAnimated.current) {
      hasAnimated.current = true;
      liquidFill(progressRef.current, project.progress);
    }
  }, [project.progress]);

  const handleClick = () => {
    if (project.url) {
      import("@tauri-apps/plugin-shell").then(({ open }) => {
        open(project.url!);
      });
    } else if (project.directory_path) {
      import("@tauri-apps/plugin-shell").then(({ open }) => {
        open(project.directory_path!);
      });
    }
  };

  return (
    <div
      className="tilt-card glass-panel p-3 cursor-pointer"
      style={{
        border: `1px solid ${statusColor}20`,
        background: `${statusColor}06`,
      }}
      onClick={handleClick}
    >
      {/* Header row */}
      <div className="flex items-center justify-between mb-2">
        <span className="font-sans text-[12px] text-ghost-white font-medium truncate mr-2">
          {project.name}
        </span>
        <StatusDot status={project.status} />
      </div>

      {/* Progress bar */}
      <div className="progress-bar-track mb-1.5">
        <div
          ref={progressRef}
          className="progress-bar-fill"
          style={{
            width: `${project.progress}%`,
            background: `linear-gradient(90deg, ${statusColor}, ${statusColor}99)`,
            boxShadow: `0 0 6px ${statusColor}66`,
          }}
        />
      </div>

      {/* Footer row */}
      <div className="flex items-center justify-between">
        <span className="font-mono text-[9px] text-dim-gray">
          {project.progress}% complete
        </span>
        <span className="font-mono text-[9px] text-dim-gray opacity-60">
          {formatRelativeTime(project.last_activity)}
        </span>
      </div>
    </div>
  );
};
