import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type VisualTheme = "aurora" | "cyber" | "sunset" | "forest" | "scholar";
export type BackgroundPreset =
  | "peach-vanilla"
  | "cream-sage"
  | "blush-ivory"
  | "lemon-peach"
  | "sky-lavender";
export type FontSize = "small" | "medium" | "large";
export type Spacing = "compact" | "comfortable";
export type NavigationLayout = "sidebar" | "top" | "drawer";

interface SettingsState {
  visualTheme: VisualTheme;
  backgroundPreset: BackgroundPreset;
  glassTransparency: number;
  glassBlur: number;
  fontSize: FontSize;
  spacing: Spacing;
  sidebarExpanded: boolean;
  navigationLayout: NavigationLayout;
  setVisualTheme: (theme: VisualTheme) => void;
  setBackgroundPreset: (preset: BackgroundPreset) => void;
  setGlassTransparency: (value: number) => void;
  setGlassBlur: (value: number) => void;
  setFontSize: (value: FontSize) => void;
  setSpacing: (value: Spacing) => void;
  setSidebarExpanded: (value: boolean) => void;
  setNavigationLayout: (value: NavigationLayout) => void;
  resetSettings: () => void;
}

const defaultSettings = {
  visualTheme: "aurora" as VisualTheme,
  backgroundPreset: "peach-vanilla" as BackgroundPreset,
  glassTransparency: 58,
  glassBlur: 18,
  fontSize: "medium" as FontSize,
  spacing: "comfortable" as Spacing,
  sidebarExpanded: true,
  navigationLayout: "sidebar" as NavigationLayout,
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...defaultSettings,
      setVisualTheme: (visualTheme) => set({ visualTheme }),
      setBackgroundPreset: (backgroundPreset) => set({ backgroundPreset }),
      setGlassTransparency: (glassTransparency) =>
        set({ glassTransparency: Math.min(100, Math.max(0, glassTransparency)) }),
      setGlassBlur: (glassBlur) =>
        set({ glassBlur: Math.min(40, Math.max(0, glassBlur)) }),
      setFontSize: (fontSize) => set({ fontSize }),
      setSpacing: (spacing) => set({ spacing }),
      setSidebarExpanded: (sidebarExpanded) => set({ sidebarExpanded }),
      setNavigationLayout: (navigationLayout) => set({ navigationLayout }),
      resetSettings: () => set(defaultSettings),
    }),
    {
      name: "fos-app-settings",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        visualTheme: state.visualTheme,
        backgroundPreset: state.backgroundPreset,
        glassTransparency: state.glassTransparency,
        glassBlur: state.glassBlur,
        fontSize: state.fontSize,
        spacing: state.spacing,
        sidebarExpanded: state.sidebarExpanded,
        navigationLayout: state.navigationLayout,
      }),
    },
  ),
);
