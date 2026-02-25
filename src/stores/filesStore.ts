import { create } from "zustand";

export interface RecentFile {
  id: number;
  file_path: string;
  file_name: string;
  file_type: string;
  last_modified: string;
  last_accessed: string;
  is_pinned: boolean;
}

interface FilesStore {
  recentFiles: RecentFile[];
  isLoading: boolean;
  watchPaths: string[];
  setRecentFiles: (files: RecentFile[]) => void;
  togglePin: (filePath: string) => void;
  setLoading: (loading: boolean) => void;
  setWatchPaths: (paths: string[]) => void;
}

export const useFilesStore = create<FilesStore>((set) => ({
  recentFiles: [],
  isLoading: false,
  watchPaths: [],

  setRecentFiles: (files) => set({ recentFiles: files }),

  togglePin: (filePath) =>
    set((state) => ({
      recentFiles: state.recentFiles
        .map((f) =>
          f.file_path === filePath ? { ...f, is_pinned: !f.is_pinned } : f
        )
        .sort((a, b) => {
          if (a.is_pinned && !b.is_pinned) return -1;
          if (!a.is_pinned && b.is_pinned) return 1;
          return new Date(b.last_accessed).getTime() - new Date(a.last_accessed).getTime();
        }),
    })),

  setLoading: (loading) => set({ isLoading: loading }),
  setWatchPaths: (paths) => set({ watchPaths: paths }),
}));
