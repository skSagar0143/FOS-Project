
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type BackgroundPreset =
    | "peach-vanilla"
    | "cream-sage"
    | "blush-ivory"
    | "lemon-peach"
    | "sky-lavender";

export type FontSize = "small" | "medium" | "large";

export type Spacing = "compact" | "comfortable";

export type NavigationLayout =
    | "collapsible-sidebar"
    | "expanded-sidebar"
    | "top-navigation"
    | "compact-navigation"
    | "mobile-drawer";

interface SettingsState {
    backgroundPreset: BackgroundPreset;
    glassTransparency: number;
    glassBlur: number;
    fontSize: FontSize;
    spacing: Spacing;
    navigationLayout: NavigationLayout;

    setBackgroundPreset: (preset: BackgroundPreset) => void;
    setGlassTransparency: (value: number) => void;
    setGlassBlur: (value: number) => void;
    setFontSize: (value: FontSize) => void;
    setSpacing: (value: Spacing) => void;
    setNavigationLayout: (value: NavigationLayout) => void;
    resetSettings: () => void;
}

const defaultSettings = {
    backgroundPreset: "peach-vanilla" as BackgroundPreset,
    glassTransparency: 58,
    glassBlur: 18,
    fontSize: "medium" as FontSize,
    spacing: "comfortable" as Spacing,
    navigationLayout: "collapsible-sidebar" as NavigationLayout,
};

export const useSettingsStore = create<SettingsState>()(
    persist(
        (set) => ({
            ...defaultSettings,

            setBackgroundPreset: (backgroundPreset) => set({ backgroundPreset }),

            setGlassTransparency: (glassTransparency) =>
                set({
                    glassTransparency: Math.min(100, Math.max(0, glassTransparency)),
                }),

            setGlassBlur: (glassBlur) =>
                set({
                    glassBlur: Math.min(40, Math.max(0, glassBlur)),
                }),

            setFontSize: (fontSize) => set({ fontSize }),

            setSpacing: (spacing) => set({ spacing }),

            setNavigationLayout: (navigationLayout) =>
                set({ navigationLayout }),

            resetSettings: () => set(defaultSettings),
        }),
        {
            name: "fos-app-settings",
            storage: createJSONStorage(() => localStorage),
        },
    ),
);
