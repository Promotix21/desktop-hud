import { create } from "zustand";

export interface SystemMetrics {
  cpu_percent: number;
  ram_used_gb: number;
  ram_total_gb: number;
  ram_percent: number;
  net_upload_kbps: number;
  net_download_kbps: number;
  disk_free_gb: number;
  disk_total_gb: number;
  disk_percent: number;
}

export interface WeatherData {
  city: string;
  temperature: number;
  feels_like: number;
  condition: string;
  icon: string;
  humidity: number;
  fetched_at: string;
}

interface SystemStore {
  metrics: SystemMetrics;
  weather: WeatherData | null;
  cpuHistory: number[];  // Last 30 readings for sparkline
  netUpHistory: number[];
  netDownHistory: number[];
  setMetrics: (metrics: SystemMetrics) => void;
  setWeather: (weather: WeatherData) => void;
}

const defaultMetrics: SystemMetrics = {
  cpu_percent: 0,
  ram_used_gb: 0,
  ram_total_gb: 0,
  ram_percent: 0,
  net_upload_kbps: 0,
  net_download_kbps: 0,
  disk_free_gb: 0,
  disk_total_gb: 0,
  disk_percent: 0,
};

const MAX_HISTORY = 30;

export const useSystemStore = create<SystemStore>((set) => ({
  metrics: defaultMetrics,
  weather: null,
  cpuHistory: [],
  netUpHistory: [],
  netDownHistory: [],

  setMetrics: (metrics) =>
    set((state) => ({
      metrics,
      cpuHistory: [...state.cpuHistory.slice(-(MAX_HISTORY - 1)), metrics.cpu_percent],
      netUpHistory: [...state.netUpHistory.slice(-(MAX_HISTORY - 1)), metrics.net_upload_kbps],
      netDownHistory: [...state.netDownHistory.slice(-(MAX_HISTORY - 1)), metrics.net_download_kbps],
    })),

  setWeather: (weather) => set({ weather }),
}));
