const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("miranaDesktop", {
  isDesktop: true,
  /* Spotify only accepts http(s) redirect URIs; this one is intercepted inside
     the app window, so no local server or port is ever opened. */
  redirectUri: "http://127.0.0.1:8888/callback",
  takeSpotifyAuth: () => ipcRenderer.invoke("mirana:take-auth"),
  info: () => ipcRenderer.invoke("mirana:info"),
});
