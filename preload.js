const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('printcraftApi', {
  fetchSpotifyCode: (input) => ipcRenderer.invoke('spotify:fetchCode', input),
});
