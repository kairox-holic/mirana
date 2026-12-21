import { useCallback, useEffect, useState } from "react";
import { Sidebar, TopBar } from "./components/Shell";
import { CommandPalette } from "./components/CommandPalette";
import { AddOpportunityModal, OpportunityDetail } from "./components/OpportunityModal";
import { useMirana } from "./lib/store";
import type { Opportunity } from "./lib/types";
import { DesktopPage } from "./pages/Desktop";
import { DashboardPage } from "./pages/Dashboard";
import { HunterPage } from "./pages/Hunter";
import { UniversePage } from "./pages/Universe";
import { NowPlayingPage } from "./pages/NowPlaying";
import { FocusPage } from "./pages/Focus";
import { SearchPage } from "./pages/SearchPage";
import { SettingsPage } from "./pages/Settings";

function parseRoute(): { base: string; tab?: string } {
  const raw = window.location.hash.replace(/^#\/?/, "") || "desktop";
  const [base, tab] = raw.split("/");
  return { base, tab };
}

export default function App() {
  const { toasts, settings, patchAppearance, toast } = useMirana();
  const [{ base, tab }, setRoute] = useState(parseRoute);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [detail, setDetail] = useState<Opportunity | null>(null);

  const navigate = useCallback((next: string) => {
    window.location.hash = `#/${next}`;
    setRoute(parseRoute());
  }, []);

  useEffect(() => {
    const onHash = () => setRoute(parseRoute());
    window.addEventListener("hashchange", onHash);
    if (!window.location.hash) window.location.hash = "#/desktop";
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    const ZOOM_MIN = 0.75;
    const ZOOM_MAX = 1.5;
    const ZOOM_STEP = 0.05;
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
        return;
      }
      /* Ctrl + / Ctrl - zoom the interface text; Ctrl 0 returns to 100%. */
      if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        const zoomIn = e.key === "=" || e.key === "+" || e.code === "NumpadAdd";
        const zoomOut = e.key === "-" || e.key === "_" || e.code === "NumpadSubtract";
        const zoomReset = e.key === "0" || e.code === "Numpad0";
        if (zoomIn || zoomOut || zoomReset) {
          e.preventDefault();
          if (zoomReset) {
            patchAppearance({ fontScale: 1 });
            toast("Zoom reset to 100%");
          } else {
            const current = settings.appearance.fontScale || 1;
            const raw = current + (zoomIn ? ZOOM_STEP : -ZOOM_STEP);
            const next = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(raw * 100) / 100));
            patchAppearance({ fontScale: next });
            toast(`Zoom ${Math.round(next * 100)}%`);
          }
          return;
        }
      }
      if (e.key === "Escape") {
        setPaletteOpen(false);
        setDetail(null);
        setAddOpen(false);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [settings.appearance.fontScale, patchAppearance, toast]);

  const openOpp = useCallback((opp: Opportunity) => setDetail(opp), []);

  return (
    <div className="app">
      <div className="bg" />
      <div className="bg-wall" style={{ opacity: settings.appearance.wallpaper ? undefined : 0 }} />
      <div className="bg-pattern" />

      <Sidebar
        route={base}
        onNavigate={navigate}
        onOpenPalette={() => setPaletteOpen(true)}
        onAdd={() => setAddOpen(true)}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="main">
        <TopBar
          route={base}
          onOpenPalette={() => setPaletteOpen(true)}
          onOpenAdd={() => setAddOpen(true)}
          onToggleSidebar={() => setSidebarOpen((v) => !v)}
        />
        <main className="content" key={base}>
          {base === "dashboard" ? (
            <DashboardPage onNavigate={navigate} onOpenOpp={openOpp} />
          ) : base === "hunter" ? (
            <HunterPage onOpenOpp={openOpp} onAdd={() => setAddOpen(true)} onNavigate={navigate} />
          ) : base === "universe" ? (
            <UniversePage onOpenOpp={openOpp} onAdd={() => setAddOpen(true)} />
          ) : base === "playing" ? (
            <NowPlayingPage onOpenSettings={() => navigate("settings/music")} />
          ) : base === "focus" ? (
            <FocusPage />
          ) : base === "search" ? (
            <SearchPage onOpenOpp={openOpp} />
          ) : base === "settings" ? (
            <SettingsPage initialTab={tab} />
          ) : (
            <DesktopPage onNavigate={navigate} onOpenOpp={openOpp} />
          )}
        </main>
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNavigate={navigate}
        onOpenOpp={openOpp}
        onAdd={() => setAddOpen(true)}
      />
      <OpportunityDetail opp={detail} onClose={() => setDetail(null)} />
      <AddOpportunityModal open={addOpen} onClose={() => setAddOpen(false)} />

      <div className="toasts">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`}>{t.message}</div>
        ))}
      </div>
    </div>
  );
}
