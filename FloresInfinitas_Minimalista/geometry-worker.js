'use strict';
importScripts('./geometry.js');
self.onmessage = ({data}) => {
  try {
    const vertices = createBouquet(data.quality);
    self.postMessage({buffer: vertices.buffer}, [vertices.buffer]);
  } catch(error) {
    self.postMessage({error: String(error && error.message || error)});
  }
};
