const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('elmasryDesktop', {
  isDesktop: true,
  platform: process.platform,
});
