"use client";

import { useEffect } from "react";
import { useSettingsStore } from "@/stores/settings-store";

export function SettingsSync() {
  const visualTheme = useSettingsStore((state) => state.visualTheme);
  const backgroundPreset = useSettingsStore((state) => state.backgroundPreset);
  const glassTransparency = useSettingsStore((state) => state.glassTransparency);
  const glassBlur = useSettingsStore((state) => state.glassBlur);
  const fontSize = useSettingsStore((state) => state.fontSize);
  const spacing = useSettingsStore((state) => state.spacing);

  useEffect(() => {
    const root = document.documentElement;

    root.setAttribute("data-theme", visualTheme);
    root.setAttribute("data-background", backgroundPreset);
    root.setAttribute("data-spacing", spacing);
    root.style.setProperty("--glass-transparency", `${glassTransparency}%`);
    root.style.setProperty("--blur-glass", `${glassBlur}px`);

    const fontSizes = {
      small: "14px",
      medium: "16px",
      large: "18px",
    } as const;

    root.style.setProperty("--app-font-size", fontSizes[fontSize]);
  }, [visualTheme, backgroundPreset, glassTransparency, glassBlur, fontSize, spacing]);

  return null;
}
