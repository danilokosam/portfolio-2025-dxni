import { transition } from './transition';

// Both languages are complete static pages built from one template. Switching copies the marked
// texts from the other page, so the scroll position, open menu and unsent message stay as they are.
const button = document.querySelector<HTMLAnchorElement>('#language')!;
const attributes = ['aria-label', 'alt', 'content', 'href', 'hreflang', 'lang'];
const pages = new Map<string, Promise<Document>>();

function load(url: string) {
  let page = pages.get(url);
  if (!page) {
    page = fetch(url).then(async (response) => {
      if (!response.ok) throw new Error(String(response.status));
      return new DOMParser().parseFromString(await response.text(), 'text/html');
    });
    page.catch(() => pages.delete(url));
    pages.set(url, page);
  }
  return page;
}

function apply(page: Document) {
  const texts = new Map(
    Array.from(page.querySelectorAll<HTMLElement>('[data-t]'), (el) => [el.dataset.t, el]),
  );
  for (const el of document.querySelectorAll<HTMLElement>('[data-t]')) {
    const from = texts.get(el.dataset.t);
    if (!from) continue;
    for (const name of attributes)
      if (from.hasAttribute(name)) el.setAttribute(name, from.getAttribute(name)!);
    // Messages that scripts show later.
    for (const [name, value] of Object.entries(from.dataset)) el.dataset[name] = value;
    // Containers and fields only take the attributes.
    if (!('attrs' in el.dataset)) el.innerHTML = from.innerHTML;
  }
  document.documentElement.lang = page.documentElement.lang;
}

export function setupLanguage(done: () => void) {
  const prepare = () => void load(button.pathname).catch(() => {});
  for (const event of ['pointerenter', 'pointerdown', 'focus'])
    button.addEventListener(event, prepare);
  button.addEventListener('click', async (event) => {
    // Leave new tabs and windows to the link itself.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const url = button.pathname;
    try {
      const page = await load(url);
      if (button.pathname !== url) return;
      transition('language', button, () => {
        apply(page);
        history.replaceState(history.state, '', url + location.hash);
        done();
      });
    } catch {
      location.href = url + location.hash;
    }
  });
}
