// Opens the installed app ten times from cold and reports how long it takes
// and whether anything wrong was on screen on the way.
//
//   node scripts/launch-check.mjs --like home.png ten launches that must end on
//                                                 the screen in that screenshot
//   node scripts/launch-check.mjs --runs 3        fewer
//   node scripts/launch-check.mjs --phone         the phone on USB, when an
//                                                 emulator is running as well
//   node scripts/launch-check.mjs --no-video      only the times
//   node scripts/launch-check.mjs --keep <folder> keep the recordings, also
//                                                 the good ones
//   node scripts/launch-check.mjs --check <file>  judge one kept recording again
//
// Needs an Android device in `adb devices`, and ffmpeg for the recordings.
//
// The time is the one Android itself logs as "Displayed": from the request to
// open the app until the app has drawn. The splash screen holds that drawing
// back, so it is the moment the first screen replaces the splash.
//
// Quit and start the Android emulator before trusting its numbers. After an
// hour or two of use it draws several times slower, in every app, and
// restarting only the phone inside it does not help.
import { execFileSync, spawn } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

const APP = 'com.ahmed.focusSpace';
const option = (name) => {
  const at = process.argv.indexOf(name);
  return at === -1 ? undefined : process.argv[at + 1];
};
const runs = Number(option('--runs') ?? 10);
const film = !process.argv.includes('--no-video');
const keep = option('--keep');
const like = option('--like');
if (like && !existsSync(like)) {
  console.error(`There is no screenshot at ${like}.`);
  process.exit(2);
}

const sdk =
  process.env.ANDROID_HOME ??
  [
    join(homedir(), 'AppData/Local/Android/Sdk'),
    join(homedir(), 'Library/Android/sdk'),
  ].find(existsSync);
const adbPath = sdk ? join(sdk, 'platform-tools', 'adb') : 'adb';
const device = process.argv.includes('--phone') ? ['-d'] : [];
const adb = (...args) =>
  execFileSync(adbPath, [...device, ...args], {
    encoding: 'utf8',
    stdio: 'pipe',
    maxBuffer: 1 << 26,
  });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const W = 72;
const H = 160;
const SIZE = W * H;
/** How long the phone takes to grow an icon into a window: 0.4 s. */
const OPENING = 12;
const FILM_SECONDS = 5;
/** Longer than this is a bad launch, by the log or by what is on screen. */
const LIMIT_MS = 2000;

/** Small grey frames with their times, one per 1/30 s. */
function readFrames(file) {
  const raw = execFileSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-i',
      file,
      '-vf',
      // Videos and screenshots store brightness on different scales.
      `fps=30,scale=${W}:${H}:out_range=full,format=gray`,
      '-f',
      'rawvideo',
      '-',
    ],
    { maxBuffer: 1 << 28 },
  );
  const frames = [];
  for (let at = 0; at + SIZE <= raw.length; at += SIZE)
    frames.push(raw.subarray(at, at + SIZE));
  return frames;
}

const reference = like && readFrames(like)[0];

// The status bar has a clock and icons that change on their own.
const TOP = Math.round(H * 0.06) * W;
const BOTTOM = Math.round(H * 0.96) * W;

function difference(a, b) {
  let sum = 0;
  for (let i = TOP; i < BOTTOM; i++) sum += Math.abs(a[i] - b[i]);
  return sum / (BOTTOM - TOP);
}

/** How far a frame is from being a mix of two others, as in a cross-fade. */
function distanceFromBlend(frame, a, b) {
  let top = 0;
  let bottom = 0;
  for (let i = TOP; i < BOTTOM; i++) {
    const d = b[i] - a[i];
    top += (frame[i] - a[i]) * d;
    bottom += d * d;
  }
  const mix = bottom ? Math.min(1, Math.max(0, top / bottom)) : 0;
  let sum = 0;
  for (let i = TOP; i < BOTTOM; i++)
    sum += Math.abs(frame[i] - (a[i] + mix * (b[i] - a[i])));
  return sum / (BOTTOM - TOP);
}

/** Variation inside a frame. An empty page has almost none. */
function detail(frame) {
  let edges = 0;
  for (let i = TOP + 1; i < BOTTOM; i++)
    if (Math.abs(frame[i] - frame[i - 1]) > 14) edges++;
  return edges;
}

/**
 * Whether there is nothing outside the middle, as on a splash. Android's own
 * opening animation can stand still for a moment as well, but then the icons of
 * the phone's home screen are still in view.
 */
function isSplash(frame) {
  let edges = 0;
  for (let y = Math.round(H * 0.06); y < H * 0.96; y++) {
    const isMiddle = y > H * 0.34 && y < H * 0.66;
    for (let x = 1; x < W; x++) {
      if (isMiddle && x > W * 0.2 && x < W * 0.8) continue;
      const at = y * W + x;
      if (Math.abs(frame[at] - frame[at - 1]) > 14) edges++;
    }
  }
  return edges <= 4 && detail(frame) > 4;
}

function judge(frames) {
  const last = frames.at(-1);
  const start = frames[0];
  const opened = frames.findIndex((frame) => difference(frame, start) > 3);
  if (opened === -1) return { problem: 'the app did not open' };
  // The splash is the still picture that is shown the longest on the way.
  let splash = opened;
  let longest = 0;
  for (let i = opened; i < frames.length - 1;) {
    let end = i;
    while (
      end + 1 < frames.length &&
      difference(frames[end + 1], frames[i]) < 0.4
    )
      end++;
    if (
      end - i > longest &&
      difference(frames[i], last) > 3 &&
      isSplash(frames[i])
    ) {
      longest = end - i;
      splash = i;
    }
    i = end + 1;
  }
  const settled = frames.findIndex(
    (frame, i) => i > splash && difference(frame, last) < 3,
  );
  const wrong = [];
  // A fast app can be ready before the splash is needed. Then only the phone's
  // own opening animation comes before the first screen.
  const from = longest < 3 ? opened + OPENING : splash + longest + 1;
  for (let i = from; i < settled; i++) {
    if (detail(frames[i]) <= 4) wrong.push({ frame: i, kind: 'blank' });
    else if (distanceFromBlend(frames[i], frames[splash], last) > 4)
      wrong.push({ frame: i, kind: 'other' });
  }
  const settledMs = Math.round(((settled - opened) * 1000) / 30);
  // A clean launch into the wrong screen is still a wrong launch. A recording
  // is up to 6 away from a screenshot of the same screen, other screens 28.
  if (reference && difference(last, reference) > 10) {
    return { settledMs, wrong, problem: 'ended on ANOTHER SCREEN' };
  }
  if (settledMs > LIMIT_MS)
    return {
      settledMs,
      wrong,
      problem: `TOO SLOW, still after ${settledMs} ms on video`,
    };
  return { settledMs, wrong };
}

const describe = ({ problem, settledMs, wrong = [] }) => {
  const seen = wrong.map(
    ({ frame, kind }) => `${kind} at ${(frame / 30).toFixed(2)}s`,
  );
  return (
    problem ??
    `still after ${settledMs} ms on video${seen.length ? `, WRONG: ${seen.join(', ')}` : ', no wrong frames'}`
  );
};

const check = option('--check');
if (check) {
  console.log(describe(judge(readFrames(check))));
  process.exit(0);
}

const folder = keep ?? mkdtempSync(join(tmpdir(), 'launch-'));
mkdirSync(folder, { recursive: true });
const times = [];
let bad = 0;
let stalls = 0;

for (let run = 1; run <= runs; run++) {
  adb('shell', 'input', 'keyevent', 'HOME');
  adb('shell', 'am', 'force-stop', APP);
  adb('logcat', '-c');
  await sleep(700);

  let recording;
  const startedAt = Date.now();
  if (film) {
    recording = spawn(adbPath, [
      ...device,
      'shell',
      'screenrecord',
      '--time-limit',
      String(FILM_SECONDS),
      '--bit-rate',
      '16000000',
      '/sdcard/launch.mp4',
    ]);
    await sleep(900);
  }
  adb(
    'shell',
    'monkey',
    '-p',
    APP,
    '-c',
    'android.intent.category.LAUNCHER',
    '1',
  );
  if (recording) await new Promise((resolve) => recording.on('exit', resolve));
  else await sleep(4000);

  // The recorder stops by itself. Much later than that means that the whole
  // phone stood still, which says nothing about the app. An app that hangs does
  // not hold up the recorder, so it is still found.
  if (film && Date.now() - startedAt > (FILM_SECONDS + 3) * 1000) {
    stalls++;
    console.log(`${String(run).padStart(2)}  the phone itself stalled, again`);
    if (stalls > 3) {
      console.error('It keeps stalling. Restart it and try again.');
      process.exit(2);
    }
    run--;
    continue;
  }

  const log = adb('logcat', '-d', '-s', 'ActivityTaskManager:I');
  const shown =
    /Displayed com\.ahmed\.focusSpace\/\S+ .*?\+(?:(\d+)s)?(\d+)ms/.exec(log);
  const ms = shown ? Number(shown[1] ?? 0) * 1000 + Number(shown[2]) : NaN;
  times.push(ms);

  const notes = [];
  let isGood = ms <= LIMIT_MS;
  if (film) {
    const file = join(folder, `launch-${String(run).padStart(2, '0')}.mp4`);
    adb('pull', '/sdcard/launch.mp4', file);
    const verdict = judge(readFrames(file));
    isGood &&= !verdict.problem && !verdict.wrong.length;
    if (isGood && !keep) rmSync(file);
    if (!isGood)
      writeFileSync(
        file.replace('.mp4', '.log'),
        adb('logcat', '-d', '-v', 'threadtime'),
      );
    notes.push(describe(verdict));
  }
  if (!isGood) bad++;
  console.log(`${String(run).padStart(2)}  ${ms} ms  ${notes.join(', ')}`);
}

if (film) adb('shell', 'rm', '-f', '/sdcard/launch.mp4');
if (bad && film)
  console.log(`\nThe recordings and system logs are in ${folder}`);
else if (!keep) rmSync(folder, { recursive: true, force: true });

const sorted = times.filter(Number.isFinite).sort((a, b) => a - b);
console.log(
  `\nMedian ${sorted[Math.floor(sorted.length / 2)]} ms, slowest ${sorted.at(-1)} ms` +
    `, ${runs - bad} of ${runs} good`,
);
process.exitCode = bad ? 1 : 0;
