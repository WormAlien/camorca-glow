const scenes = document.querySelectorAll('[data-scene]');
const modes = document.querySelectorAll('[data-mode]');
const toggle = document.querySelector('#toggle');
const speed = document.querySelector('select');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const durations = { flow: 28, breath: 24, liquid: 36, aurora: 32 };
const colors = ['#239eff', '#4937ed'];
const { sin, cos, PI } = Math;
let paused = reduced.matches;
let scene, mode;
let animations = [];

// All paths are periodic. Sample once and leave playback to the browser.
function frame(x, y, width, height, opacity, tilt = 0) {
  return {
    transform: `translate(${x}%,${y}%) rotate(${tilt}deg) scale(${width},${height})`,
    opacity,
  };
}

function layers(effect, add) {
  if (effect === 'aurora') {
    // A wave passes across five overlapping pools of light.
    ['#149eff', '#248bff', '#396eff', '#4254ff', '#5534ec'].forEach((color, i) => {
      add(color, t => {
        const wave = t - i * 1.08;
        return frame((i - 2) * 13, 14 * sin(wave), .57, .68 + .09 * cos(wave), .23, -9 * cos(wave));
      });
    });
    return;
  }

  for (const side of [-1, 1]) {
    const color = colors[side === -1 ? 0 : 1];
    if (effect === 'flow') {
      // Exchange the two colors at fixed locations, keeping their total weight steady.
      for (const [i, tint] of colors.entries()) {
        add(tint, t => frame(side * 13, 0, .8, .94, .25 + (i ? 1 : -1) * .215 * cos(t + side * 1.12)));
      }
    } else if (effect === 'breath') {
      add(color, t => {
        const size = 1 + .14 * sin(t);
        return frame(side * 12 * size, 0, .76 * size, .93 * size, .45 - .09 * sin(t));
      });
    } else if (effect === 'liquid') {
      add(color, t => frame(side * 18 * cos(t), side * 14 * sin(t) + 4 * sin(2 * t),
        .77 + .13 * sin(2 * t), .91 - .14 * sin(2 * t), .47, side * 16 * sin(t)));
    }
  }
}

function playback() {
  const still = mode === 'original';
  toggle.disabled = speed.disabled = still;
  const label = paused || still ? 'Продолжить' : 'Пауза';
  toggle.setAttribute('aria-label', label);
  toggle.title = label;
  document.querySelector('#symbol').setAttribute('d', paused || still ? 'M7 4L20 12L7 20Z' : 'M6 4h4v16H6zM14 4h4v16h-4z');
  for (const a of animations) {
    a.updatePlaybackRate(Number(speed.value));
    if (paused) a.pause();
    else a.play();
  }
}

function draw(nextScene, nextMode) {
  const time = mode === nextMode ? animations[0]?.currentTime ?? 0 : 0;
  scene = nextScene;
  mode = nextMode;
  for (const button of scenes) {
    const active = button.dataset.scene === scene;
    button.setAttribute('aria-pressed', active);
    document.getElementById(button.dataset.scene).hidden = !active;
  }
  for (const button of modes) button.setAttribute('aria-pressed', button.dataset.mode === mode);
  for (const a of animations) a.cancel();
  animations = [];
  document.querySelectorAll('.field i').forEach(node => node.remove());
  document.querySelector('.source').hidden = mode !== 'original';
  document.querySelectorAll(`#${scene} .field`).forEach((field, index) => {
    layers(mode, (color, sample) => {
      const node = document.createElement('i');
      node.style.setProperty('--color', color);
      field.append(node);
      const frames = Array.from({length: 97}, (_, k) => sample(2 * PI * k / 96 + index * 1.7));
      const animation = node.animate(frames, {duration: durations[mode] * 1000, iterations: Infinity});
      animation.currentTime = time;
      animations.push(animation);
    });
  });
  playback();
}

function choose(nextScene, nextMode) {
  if (scene === nextScene && mode === nextMode) return;
  draw(nextScene, nextMode);
  history.replaceState(null, '', `#${scene}/${mode}`);
}
function fromLink() {
  const [s, m] = location.hash.slice(1).split('/');
  draw(s === 'studio' ? s : 'home', [...modes].some(b => b.dataset.mode === m) ? m : 'flow');
}
for (const b of scenes) b.onclick = () => choose(b.dataset.scene, mode);
for (const b of modes) b.onclick = () => choose(scene, b.dataset.mode);
toggle.onclick = () => { paused = !paused; playback(); };
speed.onchange = playback;
reduced.onchange = () => { paused = reduced.matches; playback(); };
window.onhashchange = fromLink;
fromLink();
