import { useEffect, useRef, useCallback } from "react";
import { useFilesStore } from "@stores/filesStore";
import { useLayoutStore } from "@stores/layoutStore";
import { tauriGetRecentFiles } from "@lib/tauri";
import { REFRESH_INTERVALS } from "@lib/constants";

export function useRecentFiles() {
  const { setRecentFiles, setLoading } = useFilesStore();
  const { isPaused } = useLayoutStore();
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchFiles = useCallback(async () => {
    setLoading(true);
    try {
      const files = await tauriGetRecentFiles();
      setRecentFiles(files);
    } catch (error) {
      console.error("Recent files fetch failed:", error);
    } finally {
      setLoading(false);
    }
  }, [setRecentFiles, setLoading]);

  useEffect(() => {
    fetchFiles();

    if (timerRef.current) clearInterval(timerRef.current);
    if (!isPaused) {
      timerRef.current = setInterval(fetchFiles, REFRESH_INTERVALS.RECENT_FILES);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [fetchFiles, isPaused]);

  return { refresh: fetchFiles };
}
