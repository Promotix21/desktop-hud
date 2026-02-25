import { useEffect, useCallback } from "react";
import { useProjectStore } from "@stores/projectStore";
import { tauriGetProjects } from "@lib/tauri";

export function useProjects() {
  const { setProjects, setLoading } = useProjectStore();

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const projects = await tauriGetProjects();
      setProjects(projects);
    } catch (error) {
      console.error("Projects fetch failed:", error);
    } finally {
      setLoading(false);
    }
  }, [setProjects, setLoading]);

  useEffect(() => {
    fetchProjects();
    // Projects only refresh on demand (manual edit or settings change)
  }, [fetchProjects]);

  return { refresh: fetchProjects };
}
