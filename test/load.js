// carrega os modulos em Node; usa node-web-audio-api como implementacao Web Audio
const path = require('path');
const wa = require('node-web-audio-api');
globalThis.AudioContext = wa.AudioContext;
globalThis.OfflineAudioContext = wa.OfflineAudioContext;
const dir = path.join(__dirname, '..', 'src', 'js');
['theory', 'beats', 'instruments', 'project', 'composer', 'engine', 'maestro', 'templates'].forEach((m) => require(path.join(dir, m + '.js')));
module.exports = globalThis.LoFi;
