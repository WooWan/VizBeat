export const DRACO_PATH = '/draco/';
export const DRACO_PRELOAD_URLS = [`${DRACO_PATH}draco_wasm_wrapper.js`, `${DRACO_PATH}draco_decoder.wasm`];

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
