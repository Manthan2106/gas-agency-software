import { mkdir, stat, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const temp = path.join(root, 'temp', 'animated-overview');
const output = path.join(root, 'output', 'montys-burger-animated-overview.mp4');
const font = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';
const bold = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';
const fps = 30;
const duration = 9;
const scenes = [
  {
    image: '01-hero', chapter: '01 / THE IDEA', title: ['ONE BRAND.', 'ONE CONNECTED', 'EXPERIENCE.'],
    body: ['A digital home for Monty’s Burger,', 'from first look to final pickup.'],
    detail: 'THE WHOLE ORDER JOURNEY', step: -1,
  },
  {
    image: '03-menu', chapter: '02 / STOREFRONT', title: ['FROM CRAVING', 'TO CHECKOUT.'],
    body: ['Explore the menu, choose a burger,', 'and place a pickup order.'],
    detail: 'BROWSE  ·  CUSTOMIZE  ·  ORDER', step: 0,
  },
  {
    image: '07-tracking', chapter: '03 / CUSTOMER', title: ['ORDER STATUS,', 'WITHOUT', 'GUESSWORK.'],
    body: ['The customer follows the order', 'from receipt through pickup.'],
    detail: 'ONE ORDER  ·  CLEAR PROGRESS', step: 1,
  },
  {
    image: '08-manager-live', chapter: '04 / MANAGER', title: ['THE MANAGER', 'SEES THE QUEUE.'],
    body: ['Incoming orders appear on', 'the Manager Desk for acceptance.'],
    detail: 'VISIBILITY AT THE COUNTER', step: 2,
  },
  {
    image: '10-kitchen-accepted', chapter: '05 / KITCHEN', title: ['THE KITCHEN', 'GETS THE', 'NEXT STEP.'],
    body: ['Accepted orders move into', 'a focused preparation workflow.'],
    detail: 'PREPARE  ·  MARK READY', step: 3,
  },
  {
    image: '18-owner-overview', chapter: '06 / OWNER', title: ['DECISIONS,', 'NOT JUST DATA.'],
    body: ['The Owner view summarizes order', 'activity and product performance.'],
    detail: 'OPERATIONS AT A GLANCE', step: 4,
  },
  {
    image: '23-final', chapter: '07 / THE EXPERIENCE', title: ['MONTY’S', 'BURGER.'],
    body: ['Storefront. Operations. Insight.', 'One clear pickup journey.'],
    detail: 'BUILT TO EXPLORE', step: -1,
  },
];

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    child.stderr.on('data', chunk => { stderr += chunk; });
    child.on('error', reject);
    child.on('exit', code => code === 0 ? resolve() : reject(new Error(`${command} failed (${code})\n${stderr}`)));
  });
}

async function textFile(index, name, text) {
  const file = path.join(temp, `${index}-${name}.txt`);
  await writeFile(file, text, 'utf8');
  return file;
}

function drawText(file, size, x, y, color = '#F7E7CE', alpha = '1', face = font) {
  return `drawtext=fontfile=${face}:textfile=${file}:fontsize=${size}:fontcolor=${color}:x='${x}':y=${y}:alpha='${alpha}'`;
}

await mkdir(temp, { recursive: true });
const music = path.join(root, 'audio', 'montys-original-score.mp3');
await stat(music);
const clips = [];

for (const [index, scene] of scenes.entries()) {
  const image = path.join(root, 'captures', `${scene.image}.png`);
  await stat(image);
  const id = String(index + 1).padStart(2, '0');
  const clip = path.join(temp, `scene-${id}.mp4`);
  const texts = {
    chapter: await textFile(id, 'chapter', scene.chapter),
    body: await Promise.all(scene.body.map((line, i) => textFile(id, `body-${i}`, line))),
    detail: await textFile(id, 'detail', scene.detail),
    foot: await textFile(id, 'foot', 'FROM STOREFRONT TO KITCHEN  •  BUILT AROUND THE CUSTOMER'),
    titles: await Promise.all(scene.title.map((line, i) => textFile(id, `title-${i}`, line))),
    steps: await Promise.all(['STOREFRONT', 'CUSTOMER', 'MANAGER', 'KITCHEN', 'OWNER'].map((label, i) => textFile(id, `step-${i}`, label))),
  };

  // All movement is a short, eased entrance. The UI and typography then hold
  // still, and every frame comes from the original screenshot rather than the
  // previous frame.
  const enter = 'min(max((t-0.32)/0.85,0),1)';
  const eased = `(${enter}*${enter}*(3-2*${enter}))`;
  const screenX = `852+1198*(1-${eased})`;
  const titleX = `120-80*(1-${eased})`;
  const fadeText = 'min(max((t-0.42)/0.6,0),1)';
  const base = [
    'format=rgba',
    'drawgrid=w=80:h=80:t=1:c=white@0.025',
    'drawbox=x=0:y=0:w=1920:h=5:color=#EFBF4B:t=fill',
    'drawbox=x=824:y=153:w=1016:h=625:color=black@0.25:t=fill',
    'drawbox=x=831:y=160:w=1002:h=607:color=#3A2428:t=fill',
    'drawbox=x=831:y=160:w=1002:h=30:color=#171213:t=fill',
    'drawbox=x=853:y=172:w=9:h=9:color=#D77D6D:t=fill',
    'drawbox=x=871:y=172:w=9:h=9:color=#EFBF4B:t=fill',
    'drawbox=x=889:y=172:w=9:h=9:color=#759B7F:t=fill',
    'drawbox=x=120:y=137:w=56:h=5:color=#EFBF4B:t=fill',
    'drawbox=x=120:y=902:w=1680:h=2:color=white@0.18:t=fill',
  ];
  const overlay = [
    drawText(texts.chapter, 25, 120, 166, '#EFBF4B', fadeText, bold),
    ...texts.titles.map((file, i) => drawText(file, 61, titleX, 250 + i * 88, '#F7E7CE', fadeText, bold)),
    ...texts.body.map((file, i) => drawText(file, 23, 120, 610 + i * 39, '#F7E7CE', fadeText)),
    drawText(texts.detail, 23, 120, 740, '#EFBF4B', fadeText, bold),
    ...texts.steps.flatMap((file, i) => {
      const x = 120 + i * 330;
      const active = i === scene.step;
      return [
        `drawbox=x=${x}:y=927:w=252:h=4:color=${active ? '#EFBF4B' : 'white@0.17'}:t=fill`,
        drawText(file, 19, x, 952, active ? '#EFBF4B' : '#BCAEB0', '1', bold),
      ];
    }),
    drawText(texts.foot, 18, 120, 1027, '#BCAEB0'),
    `fade=t=in:st=0:d=0.22:color=#2B0B12`,
    `fade=t=out:st=${duration - 0.27}:d=0.27:color=#2B0B12`,
    'format=yuv420p',
  ];
  const graph = `[0:v]scale=960:540:flags=lanczos,format=rgba[shot];[1:v]${base.join(',')}[base];[base][shot]overlay=x='${screenX}':y=195:eval=frame:format=auto,${overlay.join(',')}[v]`;
  await run('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-loop', '1', '-framerate', String(fps), '-i', image,
    '-f', 'lavfi', '-i', `color=c=#2B0B12:s=1920x1080:r=${fps}:d=${duration}`,
    '-filter_complex', graph, '-map', '[v]', '-frames:v', String(fps * duration),
    '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', clip,
  ]);
  clips.push(clip);
  console.log(`Rendered scene ${id}/${scenes.length}: ${scene.chapter}`);
}

const concat = path.join(temp, 'clips.txt');
await writeFile(concat, clips.map(file => `file '${file}'`).join('\n') + '\n');
const silent = path.join(temp, 'silent.mp4');
await run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', concat, '-c', 'copy', silent]);
const total = scenes.length * duration;
await run('ffmpeg', [
  '-hide_banner', '-loglevel', 'error', '-y', '-i', silent, '-i', music,
  '-filter_complex', `[1:a]volume=0.17,afade=t=in:st=0:d=1.5,afade=t=out:st=${total - 2.5}:d=2.5[a]`,
  '-map', '0:v:0', '-map', '[a]', '-t', String(total),
  '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', output,
]);
console.log(`Finished: ${output}`);