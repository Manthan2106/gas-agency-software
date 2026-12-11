import { readFile, stat, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const files = ['montys-burger-product-showcase.mp4', 'montys-burger-product-showcase-short.mp4'];
const reports = [];

function capture(command, args, includeStderr = false) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args);
    let stdout = '', stderr = '';
    child.stdout.on('data', chunk => stdout += chunk);
    child.stderr.on('data', chunk => stderr += chunk);
    child.on('exit', code => code === 0 ? resolve(includeStderr ? stdout + stderr : stdout) : reject(new Error(stderr)));
  });
}

async function measureIdle(full, seconds) {
  const output = await capture('ffmpeg', [
    '-hide_banner', '-ss', String(seconds), '-t', '0.2', '-i', full, '-an',
    '-vf', 'tblend=all_mode=difference,signalstats,metadata=print', '-f', 'null', '-',
  ], true);
  const values = [...output.matchAll(/lavfi\.signalstats\.YAVG=([\d.e+-]+)/g)].map(match => Number(match[1]));
  return Math.max(...values);
}

for (const file of files) {
  const full = path.join(root, 'output', file);
  const info = JSON.parse(await capture('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', full]));
  const video = info.streams.find(stream => stream.codec_type === 'video');
  const audio = info.streams.find(stream => stream.codec_type === 'audio');
  const black = await capture('ffmpeg', ['-hide_banner', '-i', full, '-vf', 'blackdetect=d=0.65:pix_th=0.05', '-an', '-f', 'null', '-'], true);
  const idleMaxFrameDifferenceY = await measureIdle(full, 2);
  const size = (await stat(full)).size;
  reports.push({
    file,
    duration: Number(info.format.duration),
    size,
    video: { codec: video?.codec_name, width: video?.width, height: video?.height, fps: video?.avg_frame_rate, pixelFormat: video?.pix_fmt },
    audio: { codec: audio?.codec_name, sampleRate: audio?.sample_rate, channels: audio?.channels },
    blackFramesDetected: /black_start/.test(black),
    idleMaxFrameDifferenceY,
  });
}

const manifest = JSON.parse(await readFile(path.join(root, 'captures', 'manifest.json'), 'utf8'));
const config = JSON.parse(await readFile(path.join(root, 'video.config.json'), 'utf8'));
const master = path.join(root, 'output', files[0]);
const focusedScenes = new Set([
  '07-tracking', '08-manager-live', '09-customer-accepted', '10-kitchen-accepted',
  '12-customer-preparing', '14-customer-ready', '18-owner-overview', '19-owner-products',
]);
let sceneStart = 0;
const sceneStability = [];
for (const scene of config.scenes) {
  sceneStability.push({ scene: scene.id, view: 'wide', maxDifferenceY: await measureIdle(master, sceneStart + 0.45) });
  if (focusedScenes.has(scene.id)) {
    sceneStability.push({ scene: scene.id, view: 'focused', maxDifferenceY: await measureIdle(master, sceneStart + 2) });
  }
  sceneStart += scene.duration;
}
const expectedActions = config.scenes.filter(scene => scene.interaction).map(scene => scene.interaction.id);
const recordedActions = (manifest.actions || []).map(action => action.id);
const actionCoverage = expectedActions.every(id => recordedActions.includes(id) && manifest.videos?.[manifest.actions.find(action => action.id === id).role]);
const stable = sceneStability.every(sample => Number.isFinite(sample.maxDifferenceY) && sample.maxDifferenceY < 0.05);
const passed = reports.every(report =>
  report.video.codec === 'h264' && report.video.width === 1920 && report.video.height === 1080 &&
  report.audio.codec === 'aac' && !report.blackFramesDetected &&
  Number.isFinite(report.idleMaxFrameDifferenceY) && report.idleMaxFrameDifferenceY < 0.05
) && manifest.consoleErrors.length === 0 && actionCoverage && stable;
const result = { passed, checkedAt: new Date().toISOString(), browserConsoleErrors: manifest.consoleErrors, actionCoverage, stable, expectedActions, reports, sceneStability };
await writeFile(path.join(root, 'output', 'qa-report.json'), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
if (!passed) process.exitCode = 1;