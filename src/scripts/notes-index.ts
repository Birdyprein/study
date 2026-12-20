import { loadState } from '../lib/storage';
import type { StudyState } from '../lib/storage';

type Entry = {
  card: HTMLElement;
  order: number;
  minutes: number;
  title: string;
  category: string;
  haystack: string;
  slug: string;
};

const grid = document.querySelector<HTMLElement>('[data-notes-grid]');
if (grid) initNotesIndex(grid);

function initNotesIndex(grid: HTMLElement): void {
  const cards = Array.from(grid.querySelectorAll<HTMLElement>('[data-note-card]'));
  const entries: Entry[] = cards.map((card) => ({
    card,
    order: Number(card.dataset.order ?? 0),
    minutes: Number(card.dataset.minutes ?? 0),
    title: card.dataset.title ?? '',
    category: card.dataset.category ?? '',
    haystack: (card.dataset.search ?? '').toLocaleLowerCase('zh-CN'),
    slug: card.dataset.slug ?? '',
  }));

  const search = document.querySelector<HTMLInputElement>('[data-note-search]');
  const clearSearch = document.querySelector<HTMLButtonElement>('[data-search-clear]');
  const countEl = document.querySelector<HTMLElement>('[data-notes-count]');
  const empty = document.querySelector<HTMLElement>('[data-notes-empty]');
  const sort = document.querySelector<HTMLSelectElement>('[data-note-sort]');
  const pills = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-filter-cat]'));
  let activeCategory = 'all';

  const params = new URLSearchParams(window.location.search);
  const q = params.get('q');
  const cat = params.get('cat');
  if (q && search) search.value = q;
  if (cat && pills.some((pill) => pill.dataset.filterCat === cat)) activeCategory = cat;

  function syncPills(): void {
    pills.forEach((pill) => {
      const active = (pill.dataset.filterCat ?? 'all') === activeCategory;
      pill.classList.toggle('is-active', active);
      pill.setAttribute('aria-pressed', String(active));
    });
  }

  function apply(): void {
    const needle = (search?.value ?? '').trim().toLocaleLowerCase('zh-CN');
    const mode = sort?.value ?? 'order';

    const matched = entries.filter((entry) => {
      const inCategory = activeCategory === 'all' || entry.category === activeCategory;
      const inSearch = !needle || entry.haystack.includes(needle);
      return inCategory && inSearch;
    });

    matched.sort((a, b) => {
      switch (mode) {
        case 'short':
          return a.minutes - b.minutes || a.order - b.order;
        case 'long':
          return b.minutes - a.minutes || a.order - b.order;
        case 'title':
          return a.title.localeCompare(b.title, 'zh-CN');
        default:
          return a.order - b.order;
      }
    });

    cards.forEach((card) => {
      card.hidden = true;
    });
    matched.forEach((entry) => {
      entry.card.hidden = false;
      grid.append(entry.card);
    });

    const isFiltered = activeCategory !== 'all' || needle.length > 0;
    if (countEl) {
      countEl.textContent = isFiltered
        ? `找到 ${matched.length} 篇 / 共 ${entries.length} 篇`
        : `共 ${entries.length} 篇笔记`;
    }
    if (empty) empty.hidden = matched.length > 0;
    grid.hidden = matched.length === 0;
    if (clearSearch) clearSearch.hidden = needle.length === 0;
    syncPills();
  }

  function paintRead(): void {
    let state: StudyState;
    try {
      state = loadState();
    } catch {
      return;
    }
    const read = new Set(state.readNotes);
    entries.forEach((entry) => {
      const isRead = read.has(entry.slug);
      entry.card.classList.toggle('is-read', isRead);
      const flag = entry.card.querySelector<HTMLElement>('[data-read-flag]');
      if (flag) flag.hidden = !isRead;
    });
  }

  pills.forEach((pill) => {
    pill.addEventListener('click', () => {
      activeCategory = pill.dataset.filterCat ?? 'all';
      apply();
    });
  });

  search?.addEventListener('input', apply);
  search?.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      search.value = '';
      apply();
    }
  });

  clearSearch?.addEventListener('click', () => {
    if (!search) return;
    search.value = '';
    search.focus();
    apply();
  });

  sort?.addEventListener('change', apply);

  document.querySelector<HTMLButtonElement>('[data-clear-filters]')?.addEventListener('click', () => {
    activeCategory = 'all';
    if (search) search.value = '';
    if (sort) sort.value = 'order';
    apply();
  });

  window.addEventListener('study:state', paintRead);

  paintRead();
  apply();
}
