import { ensureToday, loadState, markNoteRead, saveState } from '../lib/storage';
import { showToast } from '../lib/ui';

const article = document.querySelector<HTMLElement>('[data-note-article]');
if (article) initNoteDetail(article);

function initNoteDetail(article: HTMLElement): void {
  const slug = article.dataset.slug ?? '';
  if (!slug) return;

  const state = loadState();
  ensureToday(state);
  let isRead = state.readNotes.includes(slug);
  let autoMarked = false;

  // Remember this as the most recently opened note, even before it is finished.
  if (state.lastRead !== slug) {
    state.lastRead = slug;
    saveState(state);
  }

  const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-mark-read]'));
  const progress = document.querySelector<HTMLElement>('[data-reading-progress]');
  const headings = Array.from(article.querySelectorAll<HTMLHeadingElement>('h2[id]'));
  const tocLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-toc-link]'));

  const paintButtons = (): void => {
    buttons.forEach((button) => {
      button.classList.toggle('is-read', isRead);
      button.setAttribute('aria-pressed', String(isRead));
      const label = button.querySelector<HTMLElement>('[data-mark-read-label]');
      if (label) label.textContent = isRead ? '已读完 · 点击取消' : '标记为已读';
    });
  };

  const setRead = (next: boolean, announce: boolean): void => {
    if (next === isRead) return;
    isRead = next;
    markNoteRead(state, slug, isRead);
    paintButtons();
    if (announce) {
      showToast(isRead ? '已标记为读完。去复习室检验一下吧。' : '已设为未读。', 2400);
    }
  };

  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      autoMarked = true;
      setRead(!isRead, true);
    });
  });

  const updateScroll = (): void => {
    const doc = document.documentElement;
    const max = Math.max(1, doc.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, window.scrollY / max));
    if (progress) progress.style.transform = `scaleX(${ratio})`;

    let activeId = headings[0]?.id ?? '';
    for (const heading of headings) {
      if (heading.getBoundingClientRect().top <= 170) activeId = heading.id;
      else break;
    }
    tocLinks.forEach((link) => {
      link.classList.toggle('is-active', link.dataset.tocLink === activeId);
    });

    if (ratio >= 0.92 && !isRead && !autoMarked) {
      autoMarked = true;
      setRead(true, true);
    }
  };

  let scheduled = false;
  const requestScrollUpdate = (): void => {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(() => {
      scheduled = false;
      updateScroll();
    });
  };

  window.addEventListener('scroll', requestScrollUpdate, { passive: true });
  window.addEventListener('resize', requestScrollUpdate, { passive: true });

  paintButtons();
  updateScroll();
}
