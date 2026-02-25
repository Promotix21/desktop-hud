import { create } from "zustand";
import { PANEL_DEFAULTS, type PanelId } from "@lib/constants";

export interface PanelState {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  visible: boolean;
  collapsed: boolean;
}

type PanelMap = Record<string, PanelState>;

interface LayoutStore {
  panels: PanelMap;
  isLocked: boolean;
  activeProfile: string;
  isPaused: boolean;
  setPanelPosition: (id: string, x: number, y: number) => void;
  setPanelSize: (id: string, width: number, height: number) => void;
  setPanelVisible: (id: string, visible: boolean) => void;
  setPanelCollapsed: (id: string, collapsed: boolean) => void;
  loadLayouts: (layouts: PanelState[]) => void;
  setLocked: (locked: boolean) => void;
  setActiveProfile: (profile: string) => void;
  togglePause: () => void;
  resetToDefaults: () => void;
}

function buildDefaultPanels(): PanelMap {
  return Object.fromEntries(
    Object.values(PANEL_DEFAULTS).map((d) => [
      d.id,
      {
        id: d.id,
        x: d.x,
        y: d.y,
        width: d.width,
        height: d.height,
        visible: d.visible,
        collapsed: d.collapsed,
      },
    ])
  );
}

export const useLayoutStore = create<LayoutStore>((set) => ({
  panels: buildDefaultPanels(),
  isLocked: false,
  activeProfile: "default",
  isPaused: false,

  setPanelPosition: (id, x, y) =>
    set((state) => ({
      panels: {
        ...state.panels,
        [id]: { ...state.panels[id], x, y },
      },
    })),

  setPanelSize: (id, width, height) =>
    set((state) => ({
      panels: {
        ...state.panels,
        [id]: { ...state.panels[id], width, height },
      },
    })),

  setPanelVisible: (id, visible) =>
    set((state) => ({
      panels: {
        ...state.panels,
        [id]: { ...state.panels[id], visible },
      },
    })),

  setPanelCollapsed: (id, collapsed) =>
    set((state) => ({
      panels: {
        ...state.panels,
        [id]: { ...state.panels[id], collapsed },
      },
    })),

  loadLayouts: (layouts) => {
    const panels = buildDefaultPanels();
    for (const layout of layouts) {
      if (panels[layout.id]) {
        panels[layout.id] = layout;
      }
    }
    set({ panels });
  },

  setLocked: (locked) => set({ isLocked: locked }),
  setActiveProfile: (profile) => set({ activeProfile: profile }),
  togglePause: () => set((state) => ({ isPaused: !state.isPaused })),
  resetToDefaults: () => set({ panels: buildDefaultPanels() }),
}));
