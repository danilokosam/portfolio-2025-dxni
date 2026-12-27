import { updateScenes } from './scenes';
const root = document.documentElement;
const theme = document.querySelector<HTMLButtonElement>('#theme')!;
const themeLabel = () =>
  theme.setAttribute(
    'aria-label',
    root.dataset.theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode',
  );
themeLabel();
theme.onclick = () => {
  root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
  try {
    localStorage.setItem('theme', root.dataset.theme);
  } catch {}
  themeLabel();
};
const toggle = document.querySelector<HTMLButtonElement>('#toggle')!;
const nav = document.querySelector('nav')!;
function menu(open: boolean) {
  nav.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
}
toggle.onclick = () => menu(!nav.classList.contains('open'));
document.addEventListener('click', (e) => {
  if (!toggle.contains(e.target as Node)) menu(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    menu(false);
    toggle.focus();
  }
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
  document.querySelector('header')!.classList.toggle('scrolled', scrollY > 20);
}
function schedule() {
  if (!pending) {
    pending = true;
    requestAnimationFrame(refresh);
  }
}
addEventListener('scroll', schedule, { passive: true });
addEventListener('resize', schedule);
new ResizeObserver(schedule).observe(document.body);
reduced.addEventListener('change', schedule);
refresh();
// A deep link should open at its destination before smooth in-page navigation starts.
if (location.hash) {
  const enable = () => root.classList.add('smooth');
  if (document.readyState === 'complete') requestAnimationFrame(enable);
  else addEventListener('load', () => requestAnimationFrame(enable), { once: true });
} else root.classList.add('smooth');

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
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (submit.disabled) return;
  const service = import.meta.env.VITE_SERVICE_ID;
  const template = import.meta.env.VITE_TEMPLATE_ID;
  const publicKey = import.meta.env.VITE_PUBLIC_KEY;
  if (!service || !template || !publicKey) {
    output.value = 'The contact form is unavailable. Please reach out on LinkedIn.';
    return;
  }
  submit.disabled = true;
  output.value = 'Sending…';
  try {
    const { default: emailjs } = await import('@emailjs/browser');
    await emailjs.sendForm(service, template, form, {
      publicKey,
      limitRate: { id: service, throttle: 10000 },
    });
    form.reset();
    output.value = 'Thanks! Your message has been sent.';
  } catch {
    output.value = 'Couldn’t send your message. Please try again in a moment.';
  } finally {
    submit.disabled = false;
  }
});
