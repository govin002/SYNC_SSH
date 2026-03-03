"use strict";
const electron = require("electron");
const path = require("path");
const crypto = require("crypto");
const fs = require("fs");
const ssh2 = require("ssh2");
function _interopNamespaceDefault(e) {
  const n = Object.create(null, { [Symbol.toStringTag]: { value: "Module" } });
  if (e) {
    for (const k in e) {
      if (k !== "default") {
        const d = Object.getOwnPropertyDescriptor(e, k);
        Object.defineProperty(n, k, d.get ? d : {
          enumerable: true,
          get: () => e[k]
        });
      }
    }
  }
  n.default = e;
  return Object.freeze(n);
}
const crypto__namespace = /* @__PURE__ */ _interopNamespaceDefault(crypto);
const fs__namespace = /* @__PURE__ */ _interopNamespaceDefault(fs);
const DATA_DIR = path.join(electron.app.getPath("userData"), "copyssh-data");
const CONNECTIONS_FILE = path.join(DATA_DIR, "connections.enc");
const SETTINGS_FILE = path.join(DATA_DIR, "settings.json");
const ENCRYPTION_KEY_FILE = path.join(DATA_DIR, ".key");
let mainWindow = null;
let activeSSHConnections = /* @__PURE__ */ new Map();
function ensureDataDir() {
  if (!fs__namespace.existsSync(DATA_DIR)) {
    fs__namespace.mkdirSync(DATA_DIR, { recursive: true });
  }
}
function getOrCreateEncryptionKey() {
  ensureDataDir();
  if (fs__namespace.existsSync(ENCRYPTION_KEY_FILE)) {
    return fs__namespace.readFileSync(ENCRYPTION_KEY_FILE);
  }
  const key = crypto__namespace.randomBytes(32);
  fs__namespace.writeFileSync(ENCRYPTION_KEY_FILE, key);
  return key;
}
function encrypt(text) {
  const key = getOrCreateEncryptionKey();
  const iv = crypto__namespace.randomBytes(16);
  const cipher = crypto__namespace.createCipheriv("aes-256-cbc", key, iv);
  let encrypted = cipher.update(text, "utf8", "hex");
  encrypted += cipher.final("hex");
  return iv.toString("hex") + ":" + encrypted;
}
function decrypt(text) {
  const key = getOrCreateEncryptionKey();
  const parts = text.split(":");
  const iv = Buffer.from(parts[0], "hex");
  const encrypted = parts[1];
  const decipher = crypto__namespace.createDecipheriv("aes-256-cbc", key, iv);
  let decrypted = decipher.update(encrypted, "hex", "utf8");
  decrypted += decipher.final("utf8");
  return decrypted;
}
function encryptWithPassword(text, password) {
  const salt = crypto__namespace.randomBytes(16);
  const key = crypto__namespace.pbkdf2Sync(password, salt, 1e5, 32, "sha512");
  const iv = crypto__namespace.randomBytes(16);
  const cipher = crypto__namespace.createCipheriv("aes-256-cbc", key, iv);
  let encrypted = cipher.update(text, "utf8", "hex");
  encrypted += cipher.final("hex");
  return salt.toString("hex") + ":" + iv.toString("hex") + ":" + encrypted;
}
function decryptWithPassword(text, password) {
  const parts = text.split(":");
  const salt = Buffer.from(parts[0], "hex");
  const iv = Buffer.from(parts[1], "hex");
  const encrypted = parts[2];
  const key = crypto__namespace.pbkdf2Sync(password, salt, 1e5, 32, "sha512");
  const decipher = crypto__namespace.createDecipheriv("aes-256-cbc", key, iv);
  let decrypted = decipher.update(encrypted, "hex", "utf8");
  decrypted += decipher.final("utf8");
  return decrypted;
}
function loadConnections() {
  ensureDataDir();
  if (!fs__namespace.existsSync(CONNECTIONS_FILE)) return [];
  try {
    const data = fs__namespace.readFileSync(CONNECTIONS_FILE, "utf8");
    return JSON.parse(decrypt(data));
  } catch {
    return [];
  }
}
function saveConnections(connections) {
  ensureDataDir();
  const encrypted = encrypt(JSON.stringify(connections));
  fs__namespace.writeFileSync(CONNECTIONS_FILE, encrypted, "utf8");
}
function loadSettings() {
  ensureDataDir();
  if (!fs__namespace.existsSync(SETTINGS_FILE)) return { pin: null, autoLock: true, autoLockTimeout: 5 };
  try {
    return JSON.parse(fs__namespace.readFileSync(SETTINGS_FILE, "utf8"));
  } catch {
    return { pin: null, autoLock: true, autoLockTimeout: 5 };
  }
}
function saveSettings(settings) {
  ensureDataDir();
  fs__namespace.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2), "utf8");
}
function createWindow() {
  mainWindow = new electron.BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    frame: false,
    titleBarStyle: "hidden",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    },
    backgroundColor: "#0f172a",
    show: false
  });
  mainWindow.once("ready-to-show", () => {
    mainWindow == null ? void 0 : mainWindow.show();
  });
  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));
  }
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}
electron.ipcMain.handle("window:minimize", () => mainWindow == null ? void 0 : mainWindow.minimize());
electron.ipcMain.handle("window:maximize", () => {
  if (mainWindow == null ? void 0 : mainWindow.isMaximized()) mainWindow.unmaximize();
  else mainWindow == null ? void 0 : mainWindow.maximize();
});
electron.ipcMain.handle("window:close", () => mainWindow == null ? void 0 : mainWindow.close());
electron.ipcMain.handle("connections:load", () => loadConnections());
electron.ipcMain.handle("connections:save", (_event, connections) => {
  saveConnections(connections);
  return true;
});
electron.ipcMain.handle("settings:load", () => loadSettings());
electron.ipcMain.handle("settings:save", (_event, settings) => {
  saveSettings(settings);
  return true;
});
electron.ipcMain.handle("lock:verify-pin", (_event, pin) => {
  const settings = loadSettings();
  if (!settings.pin) return true;
  const hash = crypto__namespace.createHash("sha256").update(pin).digest("hex");
  return hash === settings.pin;
});
electron.ipcMain.handle("lock:set-pin", (_event, pin) => {
  const settings = loadSettings();
  settings.pin = crypto__namespace.createHash("sha256").update(pin).digest("hex");
  saveSettings(settings);
  return true;
});
electron.ipcMain.handle("lock:remove-pin", () => {
  const settings = loadSettings();
  settings.pin = null;
  saveSettings(settings);
  return true;
});
electron.ipcMain.handle("lock:has-pin", () => {
  const settings = loadSettings();
  return !!settings.pin;
});
electron.ipcMain.handle("ssh:connect", async (_event, connection) => {
  return new Promise((resolve, reject) => {
    const client = new ssh2.Client();
    const config = {
      host: connection.host,
      port: connection.port || 22,
      username: connection.username,
      readyTimeout: 1e4
    };
    if (connection.authType === "password") {
      config.password = connection.password;
    } else if (connection.authType === "key") {
      try {
        config.privateKey = fs__namespace.readFileSync(connection.privateKeyPath, "utf8");
        if (connection.passphrase) config.passphrase = connection.passphrase;
      } catch (err) {
        reject(`Failed to read private key: ${err.message}`);
        return;
      }
    }
    client.on("ready", () => {
      activeSSHConnections.set(connection.id, client);
      resolve({ success: true, id: connection.id });
    });
    client.on("error", (err) => {
      reject(err.message);
    });
    client.connect(config);
  });
});
electron.ipcMain.handle("ssh:execute", async (_event, connectionId, command) => {
  const client = activeSSHConnections.get(connectionId);
  if (!client) throw new Error("Not connected");
  return new Promise((resolve, reject) => {
    client.exec(command, (err, stream) => {
      if (err) {
        reject(err.message);
        return;
      }
      let output = "";
      let errorOutput = "";
      stream.on("data", (data) => {
        output += data.toString();
      });
      stream.stderr.on("data", (data) => {
        errorOutput += data.toString();
      });
      stream.on("close", () => {
        resolve({ stdout: output, stderr: errorOutput });
      });
    });
  });
});
electron.ipcMain.handle("ssh:shell", async (_event, connectionId) => {
  const client = activeSSHConnections.get(connectionId);
  if (!client) throw new Error("Not connected");
  return new Promise((resolve, reject) => {
    client.shell((err, stream) => {
      if (err) {
        reject(err.message);
        return;
      }
      stream.on("data", (data) => {
        mainWindow == null ? void 0 : mainWindow.webContents.send("ssh:data", connectionId, data.toString());
      });
      stream.on("close", () => {
        mainWindow == null ? void 0 : mainWindow.webContents.send("ssh:closed", connectionId);
      });
      client.__shell = stream;
      resolve({ success: true });
    });
  });
});
electron.ipcMain.handle("ssh:write", (_event, connectionId, data) => {
  const client = activeSSHConnections.get(connectionId);
  if (!client) throw new Error("Not connected");
  const stream = client.__shell;
  if (stream) stream.write(data);
});
electron.ipcMain.handle("ssh:disconnect", (_event, connectionId) => {
  const client = activeSSHConnections.get(connectionId);
  if (client) {
    client.end();
    activeSSHConnections.delete(connectionId);
  }
  return true;
});
electron.ipcMain.handle("ssh:resize", (_event, connectionId, cols, rows) => {
  const client = activeSSHConnections.get(connectionId);
  if (!client) return;
  const stream = client.__shell;
  if (stream) stream.setWindow(rows, cols, 0, 0);
});
electron.ipcMain.handle("csv:export", async (_event, password) => {
  const result = await electron.dialog.showSaveDialog(mainWindow, {
    title: "Export Connections",
    defaultPath: "copyssh-connections.csv",
    filters: password ? [{ name: "Encrypted CSV", extensions: ["ecsv"] }] : [{ name: "CSV Files", extensions: ["csv"] }]
  });
  if (result.canceled || !result.filePath) return { success: false };
  const connections = loadConnections();
  const headers = ["name", "host", "port", "username", "authType", "group", "isFavorite", "notes"];
  const lines = [headers.join(",")];
  for (const conn of connections) {
    const row = headers.map((h) => {
      const val = String(conn[h] || "");
      return val.includes(",") || val.includes('"') ? `"${val.replace(/"/g, '""')}"` : val;
    });
    lines.push(row.join(","));
  }
  let csvContent = lines.join("\n");
  if (password) {
    csvContent = encryptWithPassword(csvContent, password);
  }
  fs__namespace.writeFileSync(result.filePath, csvContent, "utf8");
  return { success: true, path: result.filePath };
});
electron.ipcMain.handle("csv:import", async (_event, password) => {
  const result = await electron.dialog.showOpenDialog(mainWindow, {
    title: "Import Connections",
    filters: [
      { name: "CSV/Encrypted CSV", extensions: ["csv", "ecsv"] }
    ],
    properties: ["openFile"]
  });
  if (result.canceled || !result.filePaths.length) return { success: false };
  let content = fs__namespace.readFileSync(result.filePaths[0], "utf8");
  const isEncrypted = result.filePaths[0].endsWith(".ecsv");
  if (isEncrypted) {
    if (!password) return { success: false, error: "Password required for encrypted file" };
    try {
      content = decryptWithPassword(content, password);
    } catch {
      return { success: false, error: "Invalid password" };
    }
  }
  const lines = content.split("\n").filter((l) => l.trim());
  if (lines.length < 2) return { success: false, error: "No data found" };
  const headers = lines[0].split(",").map((h) => h.trim());
  const imported = [];
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].match(/(".*?"|[^,]*)/g) || [];
    const conn = { id: crypto__namespace.randomUUID() };
    headers.forEach((header, idx) => {
      var _a;
      let val = ((_a = values[idx]) == null ? void 0 : _a.trim()) || "";
      if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1).replace(/""/g, '"');
      conn[header] = val;
    });
    conn.port = parseInt(conn.port) || 22;
    conn.isFavorite = conn.isFavorite === "true";
    conn.authType = conn.authType || "password";
    imported.push(conn);
  }
  const existing = loadConnections();
  const merged = [...existing, ...imported];
  saveConnections(merged);
  return { success: true, count: imported.length };
});
electron.ipcMain.handle("dialog:open-file", async () => {
  const result = await electron.dialog.showOpenDialog(mainWindow, {
    title: "Select Private Key",
    properties: ["openFile"],
    filters: [{ name: "All Files", extensions: ["*"] }]
  });
  if (result.canceled) return null;
  return result.filePaths[0];
});
electron.app.whenReady().then(() => {
  createWindow();
  electron.app.on("activate", () => {
    if (electron.BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
electron.app.on("window-all-closed", () => {
  activeSSHConnections.forEach((client) => client.end());
  activeSSHConnections.clear();
  if (process.platform !== "darwin") electron.app.quit();
});
