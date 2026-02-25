import { create } from "zustand";

export type ProjectStatus = "Active" | "Paused" | "Blocked" | "Complete";

export interface Project {
  id: string;
  name: string;
  status: ProjectStatus;
  progress: number;
  last_activity: string;
  directory_path: string | null;
  url: string | null;
  display_order: number;
}

interface ProjectStore {
  projects: Project[];
  activeCount: number;
  isLoading: boolean;
  setProjects: (projects: Project[]) => void;
  updateProject: (id: string, updates: Partial<Project>) => void;
  setLoading: (loading: boolean) => void;
}

export const useProjectStore = create<ProjectStore>((set) => ({
  projects: [],
  activeCount: 0,
  isLoading: false,

  setProjects: (projects) =>
    set({
      projects,
      activeCount: projects.filter((p) => p.status === "Active").length,
    }),

  updateProject: (id, updates) =>
    set((state) => ({
      projects: state.projects.map((p) => (p.id === id ? { ...p, ...updates } : p)),
    })),

  setLoading: (loading) => set({ isLoading: loading }),
}));
