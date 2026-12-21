import type { Appearance, ThemeId } from "./types";

export interface ThemeTokens {
  label: string;
  description: string;
  bg: string;
  bgAlt: string;
  shell: string;
  panel: string;
  panelSoft: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  accent2: string;
  swatch: [string, string, string];
  light?: boolean;
}

export const THEMES: Record<ThemeId, ThemeTokens> = {
  midnight: {
    label: "Midnight",
    description: "Deep navy glass, periwinkle light",
    bg: "#06080f",
    bgAlt: "#0b0f1c",
    shell: "rgba(9, 12, 22, 0.86)",
    panel: "rgba(18, 22, 38, 0.72)",
    panelSoft: "rgba(255, 255, 255, 0.035)",
    border: "rgba(255, 255, 255, 0.09)",
    text: "#e9eaf4",
    muted: "#8f94ae",
    accent: "#b9b5ff",
    accent2: "#8f7cff",
    swatch: ["#06080f", "#1a2036", "#b9b5ff"],
  },
  monochrome: {
    label: "Monochrome",
    description: "Greyscale, zero colour noise",
    bg: "#08080a",
    bgAlt: "#101013",
    shell: "rgba(12, 12, 14, 0.9)",
    panel: "rgba(24, 24, 27, 0.72)",
    panelSoft: "rgba(255, 255, 255, 0.04)",
    border: "rgba(255, 255, 255, 0.1)",
    text: "#f0f0f2",
    muted: "#93939b",
    accent: "#dcdce2",
    accent2: "#a5a5b0",
    swatch: ["#08080a", "#2a2a2e", "#dcdce2"],
  },
  anime: {
    label: "Anime",
    description: "Ink, sakura and late-night neon",
    bg: "#0a0714",
    bgAlt: "#150c22",
    shell: "rgba(14, 9, 26, 0.88)",
    panel: "rgba(34, 20, 52, 0.68)",
    panelSoft: "rgba(255, 255, 255, 0.04)",
    border: "rgba(255, 190, 235, 0.16)",
    text: "#fbeaf6",
    muted: "#b394b9",
    accent: "#ffa6d2",
    accent2: "#a78bff",
    swatch: ["#0a0714", "#3a1f4d", "#ffa6d2"],
  },
  cyberpunk: {
    label: "Cyberpunk",
    description: "Terminal cyan, hot magenta",
    bg: "#04070c",
    bgAlt: "#061019",
    shell: "rgba(5, 11, 18, 0.9)",
    panel: "rgba(10, 26, 36, 0.72)",
    panelSoft: "rgba(79, 240, 255, 0.06)",
    border: "rgba(79, 240, 255, 0.18)",
    text: "#dcfbff",
    muted: "#7fa6b3",
    accent: "#5cf2ff",
    accent2: "#ff3d9a",
    swatch: ["#04070c", "#0b2a38", "#5cf2ff"],
  },
  solar: {
    label: "Solar",
    description: "Warm dusk, amber highlight",
    bg: "#0e0a07",
    bgAlt: "#1a1209",
    shell: "rgba(18, 12, 8, 0.88)",
    panel: "rgba(40, 28, 18, 0.66)",
    panelSoft: "rgba(255, 255, 255, 0.04)",
    border: "rgba(255, 179, 92, 0.16)",
    text: "#fdf0df",
    muted: "#b79b7e",
    accent: "#ffbd74",
    accent2: "#ff7a45",
    swatch: ["#0e0a07", "#3a2413", "#ffbd74"],
  },
  paper: {
    label: "Paper",
    description: "Daylight, ink and quiet",
    bg: "#efece4",
    bgAlt: "#f8f6f1",
    shell: "rgba(248, 247, 242, 0.92)",
    panel: "rgba(255, 255, 255, 0.78)",
    panelSoft: "rgba(17, 18, 22, 0.035)",
    border: "rgba(20, 22, 30, 0.12)",
    text: "#1b1c21",
    muted: "#6d6d75",
    accent: "#5c4dff",
    accent2: "#c04b8b",
    swatch: ["#efece4", "#d8d3c6", "#5c4dff"],
    light: true,
  },
};

export const WALLPAPERS = [
  { id: "none", label: "None", url: "" },
  { id: "koi", label: "Koi no Yokan", url: "/wallpapers/koi.jpg" },
  { id: "orbit", label: "Orbital", url: "/wallpapers/orbit.jpg" },
  { id: "neon", label: "Neon Ward", url: "/wallpapers/neon.jpg" },
  { id: "grid", label: "Grid Runner", url: "/wallpapers/grid.jpg" },
];

export const ACCENT_SWATCHES = [
  "#b9b5ff",
  "#ffa6d2",
  "#5cf2ff",
  "#7cf5a8",
  "#ffbd74",
  "#ff6b6b",
  "#e4e4e9",
];

export function applyAppearance(a: Appearance) {
  const root = document.documentElement;
  const theme = THEMES[a.theme] ?? THEMES.midnight;
  const accent = a.accent || theme.accent;
  const set = (k: string, v: string) => root.style.setProperty(k, v);

  set("--bg", theme.bg);
  set("--bg-alt", theme.bgAlt);
  set("--shell", theme.shell);
  set("--panel", theme.panel);
  set("--panel-soft", theme.panelSoft);
  set("--border", theme.border);
  set("--text", theme.text);
  set("--muted", theme.muted);
  set("--accent", accent);
  set("--accent-2", a.accent ? accent : theme.accent2);
  set("--radius", `${a.radius}px`);
  set("--font-scale", `${a.fontScale}`);
  set("--glow", `${a.glow}`);
  set("--glass", `${a.glass}`);
  set("--wallpaper-dim", `${a.wallpaperDim}`);
  set("--card-pad", a.density === "compact" ? "14px" : a.density === "roomy" ? "24px" : "18px");
  set("--row-gap", a.density === "compact" ? "10px" : a.density === "roomy" ? "20px" : "14px");
  set(
    "--font-body",
    a.font === "serif"
      ? '"Instrument Serif", Georgia, serif'
      : a.font === "mono"
        ? '"JetBrains Mono", ui-monospace, monospace'
        : "Inter, system-ui, sans-serif",
  );
  set("--font-head", a.font === "mono" ? '"JetBrains Mono", monospace' : a.font === "serif" ? '"Instrument Serif", Georgia, serif' : "Inter, system-ui, sans-serif");
  set("--wallpaper", a.wallpaper ? `url("${a.wallpaper}")` : "none");
  set("--pixel-opacity", a.pixel ? "0.35" : "0");

  root.dataset.theme = a.theme;
  root.dataset.light = theme.light ? "true" : "false";
  root.dataset.sidebar = a.sidebar ? "on" : "off";
  root.style.colorScheme = theme.light ? "light" : "dark";
}
