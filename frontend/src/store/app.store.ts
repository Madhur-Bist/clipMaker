import { create } from 'zustand';

interface AppState {
  sidebarOpen: boolean;
  selectedClipId: string | null;
  activeTab: string;
  setSidebarOpen: (open: boolean) => void;
  setSelectedClipId: (id: string | null) => void;
  setActiveTab: (tab: string) => void;
}

export const useAppStore = create<AppState>((set) => ({
  sidebarOpen: true,
  selectedClipId: null,
  activeTab: 'overview',
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setSelectedClipId: (id) => set({ selectedClipId: id }),
  setActiveTab: (tab) => set({ activeTab: tab }),
}));
