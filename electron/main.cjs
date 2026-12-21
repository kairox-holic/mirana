const { app, BrowserWindow, Menu, protocol, shell, ipcMain, dialog } = require("electron");
const path = require("node:path");
const fs = require("node:fs");

const SCHEME = "mirana";
const APP_ORIGIN = `${SCHEME}://app`;
const APP_URL = `${APP_ORIGIN}/index.html`;

const DIST = path.join(__dirname, "..", "dist");

/* Spotify's PKCE redirect is intercepted in-window, so nothing ever listens
   on this address. Spotify only accepts http for loopback hosts. */
const OAUTH_REDIRECT = "http://127.0.0.1:8888/callback";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".map": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

protocol.registerSchemesAsPrivileged([
  {
    scheme: SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

let mainWindow = null;
let pendingAuth = null;

function resolveAsset(rawPath) {
  const clean = decodeURIComponent(rawPath.split("?")[0]).replace(/^\/+/, "");
  const target = path.resolve(DIST, clean || "index.html");
  if (target !== DIST && !target.startsWith(DIST + path.sep)) return null;
  if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) return null;
  return target;
}

function registerProtocol() {
  protocol.handle(SCHEME, async (request) => {
    const { pathname } = new URL(request.url);
    let file = resolveAsset(pathname);

    /* Anything that is not a real file falls back to the SPA entry point. */
    if (!file) file = path.join(DIST, "index.html");
    if (!fs.existsSync(file)) {
      return new Response("MIRANA build missing — run `npm run build` first.", {
        status: 404,
        headers: { "content-type": "text/plain; charset=utf-8" },
      });
    }

    const body = fs.readFileSync(file);
    const type = MIME[path.extname(file).toLowerCase()] ?? "application/octet-stream";
    return new Response(body, { headers: { "content-type": type } });
  });
}

function captureSpotifyRedirect(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    const code = parsed.searchParams.get("code");
    const error = parsed.searchParams.get("error");
    if (!code && !error) return false;
    const state = parsed.searchParams.get("state");
    pendingAuth = code ? { code, state } : { error: error || "unknown_error", state };
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.loadURL(`${APP_URL}${code ? "#/settings/music" : "#/playing"}`);
    }
    return true;
  } catch {
    return false;
  }
}

let loginActive = false;

function wireNavigation(win) {
  const handle = (event, url) => {
    if (url.startsWith(APP_ORIGIN)) return;
    if (url.startsWith("https://accounts.spotify.com/")) {
      loginActive = true; // let the login page load
      return;
    }
    const isCallback = url.startsWith(OAUTH_REDIRECT) || ((url.includes("code=") || url.includes("error=")) && url.includes("state="));
    if (isCallback && captureSpotifyRedirect(url)) {
      loginActive = false;
      event.preventDefault();
      return;
    }
    event.preventDefault();
    if (/^https?:/i.test(url)) void shell.openExternal(url);
  };

  win.webContents.on("will-navigate", handle);
  win.webContents.on("will-redirect", handle);

  /* The login page has no back button. Esc or Alt+Left returns to MIRANA and
     reports the login as cancelled, so a wrong Client ID never traps the user. */
  win.webContents.on("before-input-event", (event, input) => {
    if (input.type !== "keyDown") return;
    if (!loginActive || win.webContents.getURL().startsWith(APP_ORIGIN)) return;
    const isEscape = input.key === "Escape";
    const isBack = input.alt && input.key === "ArrowLeft";
    if (!isEscape && !isBack) return;
    event.preventDefault();
    loginActive = false;
    pendingAuth = { error: "access_denied" };
    win.loadURL(`${APP_URL}#/playing`);
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) void shell.openExternal(url);
    return { action: "deny" };
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1080,
    minHeight: 700,
    backgroundColor: "#0d1020",
    title: "MIRANA",
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: false,
    },
  });

  wireNavigation(mainWindow);
  mainWindow.once("ready-to-show", () => mainWindow.show());
  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  mainWindow.loadURL(APP_URL);

  if (process.env.MIRANA_SMOKE) runSmokeTest(mainWindow);
}

/* Automated check used during packaging: load, inspect the DOM, quit.
   Results go to a file because Windows GUI binaries have no console. */
function runSmokeTest(win) {
  const errors = [];
  const outFile = process.env.MIRANA_SMOKE_OUT;
  const write = (payload) => {
    const text = JSON.stringify(payload, null, 2);
    console.log("SMOKE " + text);
    if (outFile) fs.writeFileSync(outFile, text);
  };
  const guard = setTimeout(() => {
    write({ error: "timeout waiting for did-finish-load", errors });
    app.quit();
  }, 30000);
  win.webContents.on("console-message", (_e, level, message) => {
    if (level >= 2) errors.push(message);
  });
  win.webContents.on("did-fail-load", (_e, code, desc, url) => {
    errors.push(`did-fail-load ${code} ${desc} ${url}`);
  });
  win.webContents.once("did-finish-load", async () => {
    try {
      const report = await win.webContents.executeJavaScript(`(async () => {
        await new Promise((r) => setTimeout(r, 700));
        const wallEl = document.querySelector(".bg-wall");
        const wallFetch = await fetch("/wallpapers/koi.jpg").then((r) => r.status).catch((e) => String(e));
        const cssFetch = await fetch("/assets/" + Array.from(document.querySelectorAll('script[src]')).map((s) => s.src.split("/").pop())[0])
          .then((r) => r.status).catch((e) => String(e));
        return {
          url: location.href,
          title: document.title,
          root: Boolean(document.querySelector("#root")?.children.length),
          navItems: document.querySelectorAll(".sidebar button, .sidebar a").length,
          wallpaperVar: getComputedStyle(document.documentElement).getPropertyValue("--wallpaper").slice(0, 80),
          wallpaperRendered: wallEl ? getComputedStyle(wallEl).backgroundImage.slice(0, 80) : null,
          wallpaperFetchStatus: wallFetch,
          bundleFetchStatus: cssFetch,
          theme: document.documentElement.dataset.theme,
          bodyFont: getComputedStyle(document.body).fontFamily,
          cards: document.querySelectorAll(".opp-card").length,
          localStorageOk: (() => { try { localStorage.setItem("probe", "1"); localStorage.removeItem("probe"); return true; } catch { return false; } })(),
        };
      })()`);
      write({ ok: true, ...report, errors });
    } catch (err) {
      write({ ok: false, error: String(err), errors });
    } finally {
      clearTimeout(guard);
      app.quit();
    }
  });
}

ipcMain.handle(`${SCHEME}:take-auth`, () => {
  const payload = pendingAuth;
  pendingAuth = null;
  return payload;
});

ipcMain.handle(`${SCHEME}:info`, () => ({ version: app.getVersion(), desktop: true }));

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    app.setAppUserModelId("com.mirana.desktop");
    if (!fs.existsSync(path.join(DIST, "index.html"))) {
      dialog.showErrorBox(
        "MIRANA could not start",
        "The bundled app files are missing. Run `npm run build` and start the app again.",
      );
      app.quit();
      return;
    }
    registerProtocol();
    createWindow();

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
