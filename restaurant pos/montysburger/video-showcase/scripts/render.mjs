import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(await readFile(path.join(root, 'video.config.json'), 'utf8'));
const manifest = JSON.parse(await readFile(path.join(root, 'captures', 'manifest.json'), 'utf8'));
const actions = new Map((manifest.actions || []).map(action => [action.id, action]));
const temp = path.join(root, 'temp');
const output = path.join(root, 'output');
await mkdir(temp, { recursive: true });
await mkdir(output, { recursive: true });

function run(command, args) {
  return new Promise((resolve, reject) => {
    console.log(`$ ${command} ${args.join(' ')}`);
    const child = spawn(command, args, { stdio: 'inherit' });
    child.on('error', reject);
    child.on('exit', code => code === 0 ? resolve() : reject(new Error(`${command} exited ${code}`)));
  });
}

const { width, height, fps, codec, crf } = config.output;
const screenHeight = Math.round(height * 1000 / 1080);
const screenWidth = Math.round((screenHeight * width / height) / 2) * 2;
const screenX = Math.round((width - screenWidth) / 2);
const fontBold = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';
const fontRegular = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';
const framesFor = seconds => Math.round(seconds * fps);
const clipArgs = ['-an', '-c:v', codec, '-preset', 'medium', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-r', String(fps)];

function escapeText(value) {
  return value.replace(/'/g, '’').replace(/\\/g, '\\\\').replace(/:/g, '\\:').replace(/%/g, '\\%');
}

function layout(scene, index, first, last, frames) {
  const railTop = screenHeight;
  const filters = [
    `scale=${screenWidth}:${screenHeight}:flags=lanczos`,
    `pad=${width}:${height}:${screenX}:0:color=${config.style.backgroundColor}`,
    'format=yuv420p',
    `drawbox=x=93:y=${railTop + 15}:w=5:h=50:color=${config.style.accentColor}:t=fill`,
    `drawtext=fontfile=${fontBold}:text='${escapeText(scene.caption)}':x=122:y=${railTop + 9}:fontsize=27:fontcolor=${config.style.captionColor}`,
    `drawtext=fontfile=${fontRegular}:text='${escapeText(scene.subcaption)}':x=123:y=${railTop + 44}:fontsize=17:fontcolor=white@0.88`,
    `drawtext=fontfile=${fontBold}:text='${String(index + 1).padStart(2, '0')}':x=w-124:y=${railTop + 28}:fontsize=21:fontcolor=${config.style.accentColor}`,
  ];
  if (first) filters.push('fade=t=in:st=0:d=0.35');
  if (last) filters.push(`fade=t=out:st=${Math.max(0, (frames - 16) / fps).toFixed(5)}:d=0.53`);
  return filters;
}

function wideFocus(duration, x, y, zoom, highlight) {
  const center = { x: width / 2, y: height / 2, z: 1 };
  const close = { x, y, z: zoom };
  return {
    keys: [
      { at: 0, ...center }, { at: 1, ...center },
      { at: 1.65, ...close }, { at: Math.max(1.7, duration - 1.5), ...close },
      { at: Math.max(2.3, duration - 0.85), ...center }, { at: duration, ...center },
    ],
    highlights: highlight ? [{ ...highlight, from: 1.65, to: duration - 1.5 }] : [],
  };
}

function focusPlan(scene, suffix, duration) {
  const card = manifest.focusTargets?.[scene.id];
  if (suffix === 'before' && ['08-manager-live', '10-kitchen-accepted'].includes(scene.id)) {
    if (!card) throw new Error(`Capture is missing the ${scene.id} order card bounds`);
    return wideFocus(duration, card.x + card.width / 2, card.y + card.height / 2, 1.5, card);
  }
  if (suffix !== 'steady') return null;
  if (scene.id === '07-tracking' || scene.id === '09-customer-accepted' || scene.id === '12-customer-preparing') {
    return wideFocus(duration, 960, 320, 1.42, { x: 550, y: 170, width: 820, height: 225 });
  }
  if (scene.id === '14-customer-ready') {
    const plan = wideFocus(duration, 960, 310, 1.4);
    plan.highlights = [
      { x: 550, y: 160, width: 820, height: 65, from: 1.65, to: 4.6 },
      { x: 550, y: 245, width: 820, height: 225, from: 4.6, to: 9.1 },
    ];
    return plan;
  }
  if (scene.id === '18-owner-overview') {
    return {
      keys: [
        { at: 0, x: 960, y: 540, z: 1 }, { at: 1, x: 960, y: 540, z: 1 },
        { at: 1.65, x: 550, y: 780, z: 1.45 }, { at: 3, x: 550, y: 780, z: 1.45 },
        { at: 3.65, x: 550, y: 900, z: 1.45 }, { at: 5, x: 550, y: 900, z: 1.45 },
        { at: 5.65, x: 1080, y: 900, z: 1.45 }, { at: 8, x: 1080, y: 900, z: 1.45 },
        { at: 8.75, x: 960, y: 540, z: 1 }, { at: duration, x: 960, y: 540, z: 1 },
      ],
      highlights: [
        { x: 295, y: 720, width: 520, height: 110, from: 1.65, to: 3 },
        { x: 295, y: 840, width: 520, height: 112, from: 3.65, to: 5 },
        { x: 830, y: 840, width: 510, height: 112, from: 5.65, to: 8 },
      ],
    };
  }
  if (scene.id === '19-owner-products') {
    return {
      keys: [
        { at: 0, x: 960, y: 540, z: 1 }, { at: 0.7, x: 960, y: 540, z: 1 },
        { at: 1.3, x: 550, y: 340, z: 1.42 }, { at: 2.4, x: 550, y: 340, z: 1.42 },
        { at: 3, x: 1080, y: 340, z: 1.42 }, { at: 4.1, x: 1080, y: 340, z: 1.42 },
        { at: 4.7, x: 1620, y: 340, z: 1.42 }, { at: 5.8, x: 1620, y: 340, z: 1.42 },
        { at: 6.5, x: 1000, y: 550, z: 1.38 }, { at: 8.5, x: 1000, y: 550, z: 1.38 },
        { at: 9.2, x: 960, y: 540, z: 1 }, { at: duration, x: 960, y: 540, z: 1 },
      ],
      highlights: [
        { x: 295, y: 280, width: 520, height: 112, from: 1.3, to: 2.4 },
        { x: 830, y: 280, width: 510, height: 112, from: 3, to: 4.1 },
        { x: 1350, y: 280, width: 520, height: 112, from: 4.7, to: 5.8 },
        { x: 295, y: 460, width: 1575, height: 160, from: 6.5, to: 8.5 },
      ],
    };
  }
  return null;
}

function keyExpression(keys, property) {
  let result = String(keys.at(-1)[property]);
  for (let i = keys.length - 2; i >= 0; i -= 1) {
    const from = keys[i];
    const to = keys[i + 1];
    const end = framesFor(to.at);
    if (from[property] === to[property]) {
      result = `if(lt(on,${end}),${from[property]},${result})`;
      continue;
    }
    const start = framesFor(from.at);
    const p = `min(max((on-${start})/${Math.max(1, end - start)},0),1)`;
    const ease = `(${p}*${p}*(3-2*${p}))`;
    result = `if(lt(on,${end}),${from[property]}+(${to[property] - from[property]})*${ease},${result})`;
  }
  return result;
}

function focusStillFilters(plan) {
  if (!plan) return [];
  const highlights = plan.highlights.map(box =>
    `drawbox=x=${Math.round(box.x)}:y=${Math.round(box.y)}:w=${Math.round(box.width)}:h=${Math.round(box.height)}:color=${config.style.accentColor}@0.75:t=3:enable='between(t,${box.from.toFixed(2)},${box.to.toFixed(2)})'`
  );
  const z = keyExpression(plan.keys, 'z');
  const x = keyExpression(plan.keys, 'x');
  const y = keyExpression(plan.keys, 'y');
  // Every output frame is resampled from the original PNG, never from the prior frame.
  return [...highlights, `zoompan=z='${z}':x='round((${x}-iw/zoom/2)/2)*2':y='round((${y}-ih/zoom/2)/2)*2':d=1:s=${width}x${height}:fps=${fps}`];
}

async function still(scene, index, imageId, frames, suffix, first, last) {
  if (frames <= 0) throw new Error(`${scene.id} has no room for its ${suffix} still`);
  const input = path.join(root, 'captures', `${imageId}.png`);
  const destination = path.join(temp, `scene-${String(index + 1).padStart(2, '0')}-${suffix}.mp4`);
  const filters = [...focusStillFilters(focusPlan(scene, suffix, frames / fps)), ...layout(scene, index, first, last, frames)];
  await run('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y', '-loop', '1', '-framerate', String(fps),
    '-i', input, '-vf', filters.join(','),
    '-frames:v', String(frames), ...clipArgs, destination,
  ]);
  return destination;
}

function focusFilter(action, interaction, frames) {
  const delta = interaction.zoom - 1;
  if (!delta) return null;
  const centerX = (action.target.x + action.target.width / 2).toFixed(2);
  const centerY = (action.target.y + action.target.height / 2).toFixed(2);
  const begin = framesFor(config.style.actionFocusStart);
  const transition = Math.max(1, framesFor(config.style.actionFocusDuration));
  const progress = `min(max((on-${begin})/${transition},0),1)`;
  const eased = `(${progress}*${progress}*(3-2*${progress}))`;
  let multiplier = eased;
  if (interaction.placement === 'start') {
    const retreat = Math.max(0, frames - framesFor(config.style.actionFocusOutDuration));
    const backProgress = `min(max((on-${retreat})/${Math.max(1, frames - retreat)},0),1)`;
    multiplier = `${eased}*(1-(${backProgress}*${backProgress}*(3-2*${backProgress})))`;
  }
  const zoom = `1+${delta.toFixed(4)}*${multiplier}`;
  // Even integer source coordinates prevent fractional-crop shimmer in motion.
  const x = `round((iw/2-iw/zoom/2+(${centerX}-iw/2)*(zoom-1)/${delta.toFixed(4)})/2)*2`;
  const y = `round((ih/2-ih/zoom/2+(${centerY}-ih/2)*(zoom-1)/${delta.toFixed(4)})/2)*2`;
  return `zoompan=z='${zoom}':x='${x}':y='${y}':d=1:s=${width}x${height}:fps=${fps}`;
}

async function liveAction(scene, index, action, frames, start, suffix, first, last) {
  const source = manifest.videos?.[action.role];
  if (!source) throw new Error(`No recorded ${action.role} video for ${action.id}`);
  const destination = path.join(temp, `scene-${String(index + 1).padStart(2, '0')}-${suffix}.mp4`);
  const focus = focusFilter(action, scene.interaction, frames);
  const filters = [`fps=${fps}`];
  if (focus) filters.push(focus);
  filters.push(...layout(scene, index, first, last, frames));
  await run('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y', '-ss', String(start),
    '-i', source, '-vf', filters.join(','),
    '-frames:v', String(frames), ...clipArgs, destination,
  ]);
  return destination;
}

async function concatenate(files, destination, listPath) {
  await writeFile(listPath, files.map(file => `file '${file.replaceAll("'", "'\\''")}'`).join('\n'));
  await run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', listPath, '-c', 'copy', destination]);
}

const scenes = [];
for (let index = 0; index < config.scenes.length; index += 1) {
  const scene = config.scenes[index];
  const sceneFrames = framesFor(scene.duration);
  const destination = path.join(temp, `${String(index + 1).padStart(2, '0')}-${scene.id}.mp4`);
  if (!scene.interaction) {
    scenes.push(await still(scene, index, scene.id, sceneFrames, 'steady', true, true));
    continue;
  }

  const interaction = scene.interaction;
  const action = actions.get(interaction.id);
  if (!action) throw new Error(`Missing real recorded click: ${interaction.id}`);
  const start = Math.max(0, action.startSeconds - 1.4);
  const stop = interaction.cutBeforeNavigation ? action.clickSeconds - 0.4 : action.endSeconds - 0.4;
  const actionFrames = framesFor(stop - start);
  if (actionFrames <= 0) throw new Error(`Invalid action time range for ${interaction.id}`);
  const parts = [];
  if (interaction.placement === 'end') {
    parts.push(await still(scene, index, scene.id, sceneFrames - actionFrames, 'before', true, false));
    parts.push(await liveAction(scene, index, action, actionFrames, start, 'click', false, true));
  } else if (interaction.placement === 'start') {
    const preFrames = framesFor(config.style.interactionPreHold);
    parts.push(await still(scene, index, interaction.preImage, preFrames, 'before', true, false));
    parts.push(await liveAction(scene, index, action, actionFrames, start, 'click', false, false));
    parts.push(await still(scene, index, scene.id, sceneFrames - preFrames - actionFrames, 'result', false, true));
  } else {
    throw new Error(`Unknown placement ${interaction.placement} in ${scene.id}`);
  }
  await concatenate(parts, destination, path.join(temp, `${scene.id}-pieces.txt`));
  scenes.push(destination);
}

const masterDuration = config.scenes.reduce((sum, scene) => sum + scene.duration, 0);
const silent = path.join(temp, 'master-silent.mp4');
await concatenate(scenes, silent, path.join(temp, 'concat.txt'));
const music = path.join(root, config.audio.music);
const master = path.join(output, 'montys-burger-product-showcase.mp4');
await run('ffmpeg', [
  '-hide_banner', '-loglevel', 'error', '-y', '-i', silent, '-stream_loop', '-1', '-i', music,
  '-filter_complex', `[1:a]volume=${config.audio.musicVolume},afade=t=in:st=0:d=2,afade=t=out:st=${masterDuration - 3}:d=3[a]`,
  '-map', '0:v:0', '-map', '[a]', '-t', String(masterDuration),
  '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', master,
]);

const shortClips = [];
for (let index = 0; index < config.shortCut.length; index += 1) {
  const selection = config.shortCut[index];
  const sourceIndex = config.scenes.findIndex(scene => scene.id === selection.id);
  if (sourceIndex < 0) throw new Error(`Unknown short cut scene: ${selection.id}`);
  const source = scenes[sourceIndex];
  const snippet = path.join(temp, `short-${String(index + 1).padStart(2, '0')}-${selection.id}.mp4`);
  await run('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y', '-ss', String(selection.from || 0),
    '-i', source, '-frames:v', String(framesFor(selection.duration)), ...clipArgs, snippet,
  ]);
  shortClips.push(snippet);
}
const shortSilent = path.join(temp, 'short-silent.mp4');
await concatenate(shortClips, shortSilent, path.join(temp, 'short-concat.txt'));
const shortDuration = config.shortCut.reduce((sum, scene) => sum + scene.duration, 0);
const short = path.join(output, 'montys-burger-product-showcase-short.mp4');
await run('ffmpeg', [
  '-hide_banner', '-loglevel', 'error', '-y', '-i', shortSilent, '-stream_loop', '-1', '-i', music,
  '-filter_complex', `[1:a]volume=${config.audio.musicVolume},afade=t=in:st=0:d=1.5,afade=t=out:st=${shortDuration - 2}:d=2[a]`,
  '-map', '0:v:0', '-map', '[a]', '-t', String(shortDuration),
  '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', short,
]);
console.log(`Rendered ${master} and ${short}`);