export {};

declare global {
  interface MiranaDesktopBridge {
    isDesktop: true;
    redirectUri: string;
    takeSpotifyAuth: () => Promise<{ code?: string | null; state?: string | null; error?: string | null } | null>;
    info: () => Promise<{ version: string; desktop: boolean }>;
  }

  interface Window {
    miranaDesktop?: MiranaDesktopBridge;
  }
}
