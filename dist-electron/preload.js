"use strict";
const electron = require("electron");
const api = {
  // Window controls
  minimize: () => electron.ipcRenderer.invoke("window:minimize"),
  maximize: () => electron.ipcRenderer.invoke("window:maximize"),
  close: () => electron.ipcRenderer.invoke("window:close"),
  // Connections
  loadConnections: () => electron.ipcRenderer.invoke("connections:load"),
  saveConnections: (connections) => electron.ipcRenderer.invoke("connections:save", connections),
  // Settings
  loadSettings: () => electron.ipcRenderer.invoke("settings:load"),
  saveSettings: (settings) => electron.ipcRenderer.invoke("settings:save", settings),
  // PIN Lock
  verifyPin: (pin) => electron.ipcRenderer.invoke("lock:verify-pin", pin),
  setPin: (pin) => electron.ipcRenderer.invoke("lock:set-pin", pin),
  removePin: () => electron.ipcRenderer.invoke("lock:remove-pin"),
  hasPin: () => electron.ipcRenderer.invoke("lock:has-pin"),
  // SSH
  sshConnect: (connection) => electron.ipcRenderer.invoke("ssh:connect", connection),
  sshExecute: (id, command) => electron.ipcRenderer.invoke("ssh:execute", id, command),
  sshShell: (id) => electron.ipcRenderer.invoke("ssh:shell", id),
  sshWrite: (id, data) => electron.ipcRenderer.invoke("ssh:write", id, data),
  sshDisconnect: (id) => electron.ipcRenderer.invoke("ssh:disconnect", id),
  sshResize: (id, cols, rows) => electron.ipcRenderer.invoke("ssh:resize", id, cols, rows),
  onSshData: (callback) => {
    const handler = (_event, connectionId, data) => callback(connectionId, data);
    electron.ipcRenderer.on("ssh:data", handler);
    return () => electron.ipcRenderer.removeListener("ssh:data", handler);
  },
  onSshClosed: (callback) => {
    const handler = (_event, connectionId) => callback(connectionId);
    electron.ipcRenderer.on("ssh:closed", handler);
    return () => electron.ipcRenderer.removeListener("ssh:closed", handler);
  },
  // CSV
  exportCsv: (password) => electron.ipcRenderer.invoke("csv:export", password),
  importCsv: (password) => electron.ipcRenderer.invoke("csv:import", password),
  // Dialog
  openFile: () => electron.ipcRenderer.invoke("dialog:open-file")
};
electron.contextBridge.exposeInMainWorld("api", api);
