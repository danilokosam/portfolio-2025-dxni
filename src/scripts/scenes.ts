const chapters = Array.from(document.querySelectorAll<HTMLElement>('[data-scene]'), (chapter) => ({
  chapter,
  landing: chapter.querySelector<HTMLElement>('.landing')!,
  pin: chapter.querySelector<HTMLElement>('.pin')!,
  stage: chapter.querySelector<HTMLElement>('.stage')!,
  laser: chapter.querySelector<HTMLElement>('.laser'),
  aperture: chapter.querySelector<HTMLElement>('.aperture')!,
  lens: chapter.querySelector<HTMLElement>('.lens')!,
  surface: chapter.querySelector<HTMLElement>('.surface')!,
  content: chapter.querySelector<HTMLElement>('.section')!,
  burn: chapter.querySelector<SVGElement>('.burn'),
  art: chapter.querySelector<HTMLElement | SVGElement>('.laptop,.bot,.ship')!,
  last: '',
}));

const header = document.querySelector('header')!;
const clamp = (t: number) => Math.max(0, Math.min(1, t));
function ease(t: number, from: number, to: number) {
  const a = clamp((t - from) / (to - from));
  return a * a * (3 - 2 * a);
}
const mix = (from: number, to: number, t: number) => from + (to - from) * t;
const px = (n: number) => n.toFixed(2) + 'px';

function resize(el: HTMLElement, side: 'width' | 'height', value: string) {
  if (el.style[side] !== value) el.style[side] = value;
}

// Read layout once, before writing any transforms. Measurements stay in unscaled CSS pixels.
function measure() {
  const w = document.documentElement.clientWidth,
    h = window.innerHeight;
  const bar = header.offsetHeight;
  // A running section is out of the flow, so its aperture needs an explicit height. Settle the size
  // of every section before reading any position, because each one moves the chapters below it.
  const running = chapters.filter(({ chapter }) => chapter.classList.contains('running'));
  const moving = running.length > 0 && running[0].landing.offsetTop > 0;
  for (const { surface } of running) resize(surface, 'width', moving ? px(w) : '');
  const heights = running.map(({ surface, aperture }) =>
    Math.max(surface.offsetHeight, parseFloat(getComputedStyle(aperture).minHeight) || 0),
  );
  running.forEach(({ aperture }, i) => resize(aperture, 'height', moving ? px(heights[i]) : ''));
  return chapters.map((scene) => {
    const { chapter, landing, content, aperture, surface } = scene;
    const distance = landing.offsetTop;
    const start = chapter.getBoundingClientRect().top + scrollY;
    const sectionWidth = content.offsetWidth;
    const panel = content.querySelector<HTMLElement>('#message');
    const firstImage = content.querySelector<HTMLElement>('.card:not([hidden]) .preview');
    const previewHeight = firstImage
      ? firstImage.closest('article')!.offsetTop + firstImage.offsetHeight
      : 0;
    return {
      scene,
      w,
      h,
      bar,
      distance,
      start,
      sectionWidth,
      previewHeight,
      panelHeight: panel ? panel.offsetHeight + panel.offsetTop : 0,
      sectionTop: content.querySelector<HTMLElement>('h2')!.offsetTop,
      height: Math.max(surface.offsetHeight, parseFloat(getComputedStyle(aperture).minHeight) || 0),
    };
  });
}
type Layout = ReturnType<typeof measure>[number];

function render(layout: Layout, t: number) {
  const {
    scene,
    w,
    h,
    bar,
    height: boxH,
    sectionWidth,
    sectionTop,
    previewHeight,
    panelHeight,
  } = layout;
  const { chapter, stage, laser, art, lens, surface, aperture } = scene;
  const id = chapter.dataset.scene;
  const end = t >= 0.96;
  chapter.classList.toggle('running', !end);
  stage.hidden = end;
  if (end) {
    aperture.style.cssText = '';
    lens.style.cssText = '';
    surface.style.cssText = '';
    return;
  }
  const room = h - bar;
  let x = w / 2,
    y = h / 2,
    scale = 1,
    opacity = 1,
    top = 0;
  // Inherited variables restyle every descendant. Keep them on the artwork, away from the content.
  const set = (name: string, value: number, target: HTMLElement | null = stage) =>
    target?.style.setProperty('--' + name, String(value));
  let left = 0,
    above = 0;
  // Centre the window on x, y. The section moves the other way, so it stays put on screen.
  const clip = (width: number, height: number, radius: number) => {
    left = x - width / 2;
    above = y - height / 2;
    lens.style.width = px(width);
    lens.style.height = px(height);
    lens.style.borderRadius = px(radius);
    lens.style.transform = `translate(${px(left)},${px(above)})`;
  };
  resize(aperture, 'height', px(boxH));
  resize(surface, 'width', px(w));
  if (id === 'computer') {
    const arrive = ease(t, -0.42, 0.12);
    const power = ease(t, 0.11, 0.29);
    const zoom = ease(t, 0.47, 0.96);
    const screenW = Math.min(w * 0.81, room * 1.35) * mix(0.73, 1, arrive);
    const screenH = Math.min(screenW * 0.625, room * 0.74 - 18);
    const width = mix(screenW, w, zoom);
    const height = mix(screenH, h, zoom);
    y = mix(bar + room * (0.45 + 0.06 * (1 - arrive)), h / 2, zoom);
    art.style.width = px(width);
    art.style.height = px(height);
    art.style.top = px(y);
    set('power', power);
    set('boot', Math.sin(power * Math.PI));
    set('open', arrive);
    // Keep the title, filters and first row of images together inside the display.
    const inset = screenH * 0.078;
    const fit = Math.min(
      0.98,
      (screenW * 0.91) / sectionWidth,
      (screenH - 2 * inset) / Math.max(1, previewHeight - sectionTop),
    );
    scale = mix(fit, 1, zoom);
    top = y - height / 2 + (inset - sectionTop * fit) * (1 - zoom);
    opacity = ease(t, 0.17, 0.29);
    clip(
      width * mix(0.08, 1, ease(t, 0.105, 0.2)),
      height * mix(0.002, 1, ease(t, 0.17, 0.3)),
      10 * (1 - zoom),
    );
  } else if (id === 'robot') {
    const enter = ease(t, -0.5, 0.21);
    const aim = ease(t, 0.2, 0.39);
    const fire = ease(t, 0.35, 0.49);
    const wipe = ease(t, 0.49, 0.95);
    const size = Math.min(w / 810, room / 675) * mix(0.54, 1, enter) * (1 + aim * 0.08);
    y = bar + room * 0.465;
    art.style.transform = `translate(${px(x)},${px(y + room * (1 - enter) * 0.36)}) scale(${size}) translate(-420px,-265px)`;
    const sweep = Math.max(y, h - y) * wipe;
    laser?.style.setProperty('--eye-line', px(y));
    set('aim', aim);
    set('beam', fire, laser);
    set('flash', ease(t, 0.33, 0.41) * (1 - ease(t, 0.81, 0.94)), laser);
    set('sweep', sweep, laser);
    clip(w, 2 * sweep, 0);
    opacity = wipe === 0 ? 0 : 1;
  } else {
    const enter = ease(t, -0.45, 0.32);
    stage.style.setProperty('--burn-state', t > -0.35 && t < 0.7 ? 'running' : 'paused');
    const tilt = ease(t, 0.14, 0.56);
    // Fill the screen before the ship finishes fading, or its corners show through.
    const zoom = ease(t, 0.38, 0.89);
    // The ship's local origin is the centre of its 96-unit window.
    const base = Math.min(room / 925, w / 550);
    const radius = mix(96 * base, Math.hypot(w, h) / 2 + 2, zoom ** 2);
    x = w * (0.5 + 0.95 * (1 - enter));
    y = mix(
      bar + room * (0.47 + 0.22 * (1 - enter) - 0.045 * Math.sin(enter * Math.PI)),
      h / 2,
      zoom,
    );
    art.style.transform = `translate(${px(x)},${px(y)}) rotate(${-52 * (1 - tilt)}deg) scale(${radius / 96}) translate(-300px,-410px)`;
    // The flames glow and flicker on their own layer. Drop it when the zoom pushes them off screen.
    scene.burn!.style.display = y + (350 * radius) / 96 > h ? 'none' : '';
    if (zoom === 1) clip(w, h, 0);
    else clip(2 * radius, 2 * radius, radius);
    opacity = ease(t, 0.29, 0.43);
    set('inside', opacity);
    const contentHeight = panelHeight - sectionTop;
    const fitted = Math.min(
      1,
      (1.82 * radius) / Math.hypot(sectionWidth, contentHeight),
      (2 * (y - bar - 10)) / contentHeight,
    );
    const settle = ease(zoom, 0.72, 1);
    scale = mix(fitted, 1, settle);
    top = mix(y - (sectionTop + contentHeight / 2) * fitted, 0, settle);
  }
  surface.style.transform = `translate(${px(x - w / 2 - left)},${px(top - above)}) scale(${scale})`;
  aperture.style.opacity = String(opacity);
  // Fade the hardware first so its dark glass never shows through the light theme.
  stage.style.opacity = String(1 - ease(t, 0.84, 0.91));
  set('fill', 1 - ease(t, 0.91, 0.96), lens);
}

let previous: Layout[] = [];
let lastScroll = 0;
/** Pass `reflow` after replacing the texts, whose new length moves the sections. */
export function updateScenes(reflow = false) {
  const layouts = measure();
  // Width changes can move a chapter by several screens. Maintain either the
  // camera progress or the reading position, but let intentional scrolling win.
  const index = previous.findLastIndex(({ start }) => lastScroll >= start - 1);
  // WebKit can reposition the document by the height of its toolbar on rotation.
  const resizeShift = Math.abs(window.scrollY - lastScroll) < Math.max(100, innerHeight * 0.25);
  const clampedByBrowser =
    scrollY < lastScroll && scrollY + innerHeight >= document.documentElement.scrollHeight - 1;
  if (index >= 0 && (resizeShift || clampedByBrowser)) {
    const from = previous[index],
      to = layouts[index];
    const elapsed = lastScroll - from.start;
    const animated = from.distance > 0 && elapsed < from.distance * 0.96;
    const motionChanged = Boolean(from.distance) !== Boolean(to.distance);
    if (reflow || from.w !== to.w || motionChanged || (animated && from.distance !== to.distance)) {
      const position = animated
        ? clamp(elapsed / from.distance) * to.distance
        : to.distance + clamp((elapsed - from.distance) / from.height) * to.height;
      window.scrollTo({ top: to.start + position, behavior: 'instant' });
    }
  }
  previous = layouts;
  lastScroll = window.scrollY;
  for (const layout of layouts) {
    const { scene, w, h, start, height, distance, bar, sectionWidth, previewHeight, panelHeight } =
      layout;
    const t = distance ? Math.max(-0.55, Math.min(1, (lastScroll - start) / distance)) : 1;
    const key = [t, w, h, height, distance, bar, sectionWidth, previewHeight, panelHeight].join(
      '/',
    );
    if (scene.last === key) continue;
    scene.last = key;
    render(layout, t);
  }
}

// Browsers compile the GPU programs for clips, glows and gradients the first time they are painted,
// which stalled the first scroll through each scene. Paint a few poses in advance, practically
// transparent, while the visitor is still on the hero.
const poses: Record<string, number[]> = {
  computer: [-0.2, 0.14, 0.18, 0.2, 0.24, 0.28, 0.36, 0.7, 0.88],
  robot: [-0.2, 0.3, 0.45, 0.65, 0.88],
  rocket: [-0.1, 0.36, 0.42, 0.5, 0.75, 0.9, 0.94],
};
export async function warmScenes() {
  if (scrollY > 0 || !chapters[0].landing.offsetTop) return;
  let cancelled = false;
  const cancel = () => (cancelled = true);
  const events = ['scroll', 'resize', 'keydown', 'pointerdown', 'wheel', 'touchstart'];
  for (const { pin, chapter, stage } of chapters) {
    const restore = () => {
      pin.style.cssText = '';
      previous.forEach((layout) => (layout.scene.last = ''));
      updateScenes();
    };
    const stop = () => {
      cancel();
      restore();
    };
    events.forEach((name) => addEventListener(name, stop, { once: true, passive: true }));
    for (const t of poses[chapter.dataset.scene!]) {
      await new Promise((resolve) => setTimeout(resolve, 40));
      if (cancelled) break;
      const layout = measure().find(({ scene }) => scene.stage === stage)!;
      pin.style.cssText = `transform:translateY(${-layout.start}px);opacity:.004;pointer-events:none`;
      render(layout, t);
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }
    events.forEach((name) => removeEventListener(name, stop));
    if (cancelled) return;
    restore();
  }
}

for (const { chapter, surface, landing } of chapters) {
  surface.addEventListener('focusin', () => {
    if (chapter.classList.contains('running') && landing.offsetTop) {
      window.scrollBy({ top: landing.getBoundingClientRect().top, behavior: 'instant' });
      updateScenes();
    }
  });
}
