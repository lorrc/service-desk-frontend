import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
  duration?: number;
}

interface UIState {
  toasts: Toast[];
  isSidebarOpen: boolean;
  shortcutHelpOpen: boolean;
  characterShortcutsEnabled: boolean;
  setShortcutHelpOpen: (open: boolean) => void;
  setCharacterShortcutsEnabled: (enabled: boolean) => void;
  
  // Actions
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
}

const readShortcutPreference = () => {
  try { return localStorage.getItem('service-desk-shortcuts') !== 'false'; } catch { return true; }
};

export const useUIStore = create<UIState>((set, get) => ({
  toasts: [],
  isSidebarOpen: true,
  shortcutHelpOpen: false,
  characterShortcutsEnabled: readShortcutPreference(),
  setShortcutHelpOpen: (open) => set({ shortcutHelpOpen: open }),
  setCharacterShortcutsEnabled: (enabled) => {
    set({ characterShortcutsEnabled: enabled });
    try { localStorage.setItem('service-desk-shortcuts', String(enabled)); } catch { /* Preference remains usable when storage is unavailable. */ }
  },

  addToast: (toast) => {
    const id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const duration = toast.duration ?? 5000;
    
    set((state) => ({
      toasts: [...state.toasts, { ...toast, id }],
    }));

    // Auto-remove after duration
    if (duration > 0) {
      setTimeout(() => {
        get().removeToast(id);
      }, duration);
    }
  },

  removeToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },

  toggleSidebar: () => {
    set((state) => ({ isSidebarOpen: !state.isSidebarOpen }));
  },

  setSidebarOpen: (open) => {
    set({ isSidebarOpen: open });
  },
}));

// Helper functions for easy toast access
export const toast = {
  success: (message: string, duration?: number) =>
    useUIStore.getState().addToast({ message, type: 'success', duration }),
  error: (message: string, duration?: number) =>
    useUIStore.getState().addToast({ message, type: 'error', duration }),
  info: (message: string, duration?: number) =>
    useUIStore.getState().addToast({ message, type: 'info', duration }),
  warning: (message: string, duration?: number) =>
    useUIStore.getState().addToast({ message, type: 'warning', duration }),
};
