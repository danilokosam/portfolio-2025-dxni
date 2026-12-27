import { setupLanguage } from './language';
import { updateScenes, warmScenes } from './scenes';
import { transition } from './transition';
const root = document.documentElement;
const theme = document.querySelector<HTMLButtonElement>('#theme')!;
const themeLabel = () =>
  theme.setAttribute(
    'aria-label',
    current === 'light' ? theme.dataset.toDark! : theme.dataset.toLight!,
  );
let current = root.dataset.theme === 'light' ? 'light' : 'dark';
themeLabel();
theme.onclick = () => {
  current = current === 'light' ? 'dark' : 'light';
  try {
    localStorage.setItem('theme', current);
  } catch {}
  themeLabel();
  transition('theme', theme, () => (root.dataset.theme = current));
};
const toggle = document.querySelector<HTMLButtonElement>('#toggle')!;
const nav = document.querySelector('nav')!;
const behind = document.querySelectorAll<HTMLElement>('main, body > footer');
function menu(open: boolean) {
  nav.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
  // The open menu covers the page, so keep the keyboard out of what is behind it.
  for (const el of behind) el.inert = open;
  if (open) nav.querySelector<HTMLElement>('[aria-current]')?.focus({ preventScroll: true });
}
toggle.onclick = () => menu(!nav.classList.contains('open'));
document.addEventListener('click', (e) => {
  if ((e.target as Element).closest('nav a, .brand')) menu(false);
});
matchMedia('(max-width: 780px)').addEventListener('change', () => menu(false));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    menu(false);
    toggle.focus();
  }
});
// Hold the page still under the open menu or project without hiding its scrollbar: that would change the
// viewport width, or bring back a phone's address bar, and shift the content.
const header = document.querySelector('header')!;
const hold = (e: Event) => {
  const layer =
    document.querySelector('dialog[open]') ?? (nav.classList.contains('open') ? nav : null);
  if (!layer) return;
  // Events on the dialog itself come from its backdrop, which scrolls the page.
  const inside = layer.contains(e.target as Node) && (layer === nav || e.target !== layer);
  const scrollable = inside && layer.scrollHeight > layer.clientHeight;
  if (!scrollable && e.cancelable) e.preventDefault();
};
for (const el of [header, ...document.querySelectorAll('dialog')]) {
  el.addEventListener('wheel', hold, { passive: false });
  el.addEventListener('touchmove', hold, { passive: false });
}
document.addEventListener('keydown', (e) => {
  const button = (e.target as Element).closest('button');
  if (e.key === ' ' && button) return;
  if ([' ', 'PageDown', 'PageUp', 'Home', 'End', 'ArrowDown', 'ArrowUp'].includes(e.key)) hold(e);
});
const links = Array.from(nav.querySelectorAll('a'));
const sections = links.map((a) => document.querySelector<HTMLElement>(a.hash)!);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let pending = false;
function refresh() {
  pending = false;
  updateScenes();
  const height = window.innerHeight;
  let active = 0;
  sections.forEach((section, i) => {
    if (section.getBoundingClientRect().top < height * 0.46) active = i;
  });
  if (window.scrollY + height >= root.scrollHeight - 3) active = sections.length - 1;
  links.forEach((link, i) => {
    if (i === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  header.classList.toggle('scrolled', scrollY > 20);
}
function schedule() {
  if (!pending) {
    pending = true;
    requestAnimationFrame(refresh);
  }
}
addEventListener('scroll', schedule, { passive: true });
addEventListener('resize', schedule);
const resized = new ResizeObserver(schedule);
resized.observe(document.body);
document.querySelectorAll('.surface').forEach((surface) => resized.observe(surface));
reduced.addEventListener('change', schedule);
refresh();
// A deep link should open at its destination before smooth in-page navigation starts.
if (location.hash) {
  const enable = () => root.classList.add('smooth');
  if (document.readyState === 'complete') requestAnimationFrame(enable);
  else addEventListener('load', () => requestAnimationFrame(enable), { once: true });
} else root.classList.add('smooth');
if (document.readyState === 'complete') warmScenes();
else addEventListener('load', warmScenes, { once: true });

// The initial WebP is the same scene at rest. Only download WebGL code on interaction.
const portrait = document.querySelector<HTMLElement>('#portrait')!;
const canvas = portrait.querySelector('canvas')!;
const poster = portrait.querySelector('img')!;
let draw: ((x: number, y: number) => void) | undefined;
let x = 0,
  y = 0,
  tx = 0,
  ty = 0,
  frame = 0,
  loading = false;
function move() {
  frame = 0;
  if (!draw || reduced.matches) return;
  x += (tx - x) * 0.145;
  y += (ty - y) * 0.145;
  draw(x, y);
  if (Math.abs(x - tx) + Math.abs(y - ty) > 0.002) frame = requestAnimationFrame(move);
}
function aim(a = 0, b = 0) {
  tx = a;
  ty = b;
  if (!frame && draw) frame = requestAnimationFrame(move);
}
async function follow(event: PointerEvent) {
  if (reduced.matches) return;
  const rect = portrait.getBoundingClientRect();
  aim(
    (2 * (event.clientX - rect.left)) / rect.width - 1,
    (2 * (event.clientY - rect.top)) / rect.height - 1,
  );
  if (loading || draw) return;
  loading = true;
  try {
    const { createPortrait } = await import('./portrait');
    draw = createPortrait(
      canvas,
      Math.min(1000, Math.round(rect.width * Math.min(2, devicePixelRatio))),
    );
    if (!reduced.matches) {
      canvas.hidden = false;
      poster.hidden = true;
      move();
    }
  } catch {
    canvas.hidden = true;
    poster.hidden = false;
  }
}
portrait.addEventListener('pointerenter', (event) => {
  if (event.pointerType !== 'touch') void follow(event);
});
portrait.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'touch') void follow(event);
});
portrait.addEventListener('click', (event) => {
  if (event.pointerType === 'touch') {
    void follow(event);
    setTimeout(() => aim(), 650);
  }
});
portrait.addEventListener('pointerleave', () => aim());
canvas.addEventListener('webglcontextlost', () => {
  canvas.hidden = true;
  poster.hidden = false;
  draw = undefined;
});
reduced.addEventListener('change', () => {
  canvas.hidden = reduced.matches || !draw;
  poster.hidden = !canvas.hidden;
  aim();
});

const form = document.querySelector<HTMLFormElement>('#message')!;
const output = form.querySelector('output')!;
const submit = form.querySelector('button')!;
// Remember which message is shown, so it follows a change of language.
let notice = '';
const say = (key: string) => {
  notice = key;
  output.value = key ? form.dataset[key]! : '';
};
setupLanguage(() => {
  themeLabel();
  say(notice);
  updateScenes(true);
  schedule();
});
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (submit.disabled) return;
  const service = import.meta.env.VITE_SERVICE_ID;
  const template = import.meta.env.VITE_TEMPLATE_ID;
  const publicKey = import.meta.env.VITE_PUBLIC_KEY;
  if (!service || !template || !publicKey) {
    say('unavailable');
    return;
  }
  submit.disabled = true;
  say('sending');
  try {
    const { default: emailjs } = await import('@emailjs/browser');
    await emailjs.sendForm(service, template, form, {
      publicKey,
      limitRate: { id: service, throttle: 10000 },
    });
    form.reset();
    say('sent');
  } catch {
    say('failed');
  } finally {
    submit.disabled = false;
  }
});
