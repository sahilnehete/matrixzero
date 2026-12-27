const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('mark', {
  load: () => ipcRenderer.sendSync('workspace:read'),
  save: (json) => ipcRenderer.sendSync('workspace:write', json),
  exportFile: (bytes, name) => ipcRenderer.invoke('workspace:export', bytes, name),
  remind: (text) => ipcRenderer.send('notification', text),
  models: () => ipcRenderer.invoke('ollama:list'),
  chat: (model, messages) => ipcRenderer.invoke('ollama:chat', model, messages),
  cancel: () => ipcRenderer.send('ollama:cancel'),
})
