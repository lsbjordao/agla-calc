const {contextBridge, ipcRenderer} = require('electron');

contextBridge.exposeInMainWorld('aglaDeepLinks', {
  subscribe(callback) {
    if (typeof callback !== 'function') throw new TypeError('Expected a callback');
    ipcRenderer.on('agla:open', (_event, uri) => callback(uri));
    ipcRenderer.send('agla:ready');
  },
});
