const chapters = Array.from(document.querySelectorAll<HTMLElement>('[data-scene]'), (chapter) => ({
  chapter,
  landing: chapter.querySelector<HTMLElement>('.landing')!,
  pin: chapter.querySelector<HTMLElement>('.pin')!,
  stage: chapter.querySelector<HTMLElement>('.stage')!,
  aperture: chapter.querySelector<HTMLElement>('.aperture')!,
  surface: chapter.querySelector<HTMLElement>('.surface')!,
  content: chapter.querySelector<HTMLElement>('.section')!,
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

// Read layout once, before writing any transforms. Measurements stay in unscaled CSS pixels.
function measure() {
  const w = document.documentElement.clientWidth,
    h = window.innerHeight;
  const bar = header.offsetHeight;
  return chapters.map((scene) => {
    const { chapter, landing, content, aperture } = scene;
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
      height: aperture.offsetHeight,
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
  const { chapter, stage, pin, art, surface, aperture } = scene;
  const id = chapter.dataset.scene;
  const end = t >= 0.96;
  chapter.classList.toggle('running', !end);
  stage.hidden = end;
  if (end) {
    aperture.style.cssText = '';
    surface.style.cssText = '';
    return;
  }
  const room = h - bar;
  let x = w / 2,
    y = h / 2,
    scale = 1,
    opacity = 1,
    top = 0;
  const set = (name: string, value: number) => pin.style.setProperty('--' + name, String(value));
  const clip = (width: number, height: number, radius: number) => {
    const edges = [y - height / 2, w - x - width / 2, boxH - y - height / 2, x - width / 2]
      .map(px)
      .join(' ');
    aperture.style.clipPath = 'inset(' + edges + ' round ' + px(radius) + ')';
  };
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
    pin.style.setProperty('--eye-line', px(y));
    set('aim', aim);
    set('beam', fire);
    set('flash', ease(t, 0.33, 0.41) * (1 - ease(t, 0.81, 0.94)));
    set('sweep', sweep);
    clip(w, 2 * sweep, 0);
    opacity = wipe === 0 ? 0 : 1;
  } else {
    const enter = ease(t, -0.45, 0.32);
    pin.style.setProperty('--burn-state', t > -0.35 && t < 0.7 ? 'running' : 'paused');
    const tilt = ease(t, 0.14, 0.56);
    const zoom = ease(t, 0.38, 0.96);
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
    aperture.style.clipPath = `circle(${px(radius)} at ${px(x)} ${px(y)})`;
    opacity = ease(t, 0.29, 0.43);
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
  surface.style.transform = `translate(${px(x - w / 2)},${px(top)}) scale(${scale})`;
  aperture.style.opacity = String(opacity);
  // Fade the hardware first so its dark glass never shows through the light theme.
  stage.style.opacity = String(1 - ease(t, 0.84, 0.91));
  set('fill', 1 - ease(t, 0.91, 0.96));
}

let previous: Layout[] = [];
let lastScroll = 0;
export function updateScenes() {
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
    if (from.w !== to.w || motionChanged || (animated && from.distance !== to.distance)) {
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

for (const { chapter, surface, landing } of chapters) {
  surface.addEventListener('focusin', () => {
    if (chapter.classList.contains('running') && landing.offsetTop) {
      window.scrollBy({ top: landing.getBoundingClientRect().top, behavior: 'instant' });
      updateScenes();
    }
  });
}
