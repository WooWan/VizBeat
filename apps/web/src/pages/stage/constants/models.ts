export const INSTRUMENT_URLS = {
  vocal: '/gltf/microphone/model.glb',
  drum: '/gltf/drum/model.glb',
  guitar: '/gltf/guitar/model.glb',
  bass: '/gltf/bass/model.glb',
  piano: '/gltf/piano/model.glb'
};

export const STAGE_PROP_URLS = {
  warehouse: '/gltf/warehouse/model.glb',
  speaker: '/gltf/speaker/model.glb',
  bassAmp: '/gltf/fender_bass_amp/model.glb',
  monitorSpeaker: '/gltf/monitor_speaker/model.glb'
};

export const MODEL_URLS = [...Object.values(INSTRUMENT_URLS), ...Object.values(STAGE_PROP_URLS)];

let hasPrefetchedStageModels = false;

export function prefetchStageModels() {
  if (hasPrefetchedStageModels || typeof document === 'undefined') return;
  hasPrefetchedStageModels = true;

  for (const url of MODEL_URLS) {
    if (document.head.querySelector(`link[rel="preload"][href="${url}"]`)) continue;

    const link = document.createElement('link');
    link.rel = 'preload';
    link.setAttribute('as', 'fetch');
    link.href = url;
    link.crossOrigin = 'anonymous';
    document.head.appendChild(link);
  }
}
