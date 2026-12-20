import {
  ensureToday,
  getDueCards,
  getReviewedToday,
  loadState,
  previewInterval,
  rateCard,
  todayKey,
} from '../lib/storage';
import type { Rating, StudyState } from '../lib/storage';
import { showToast } from '../lib/ui';

const app = document.querySelector<HTMLElement>('[data-review-app]');
if (app) initReview(app);

function initReview(app: HTMLElement): void {
  const state: StudyState = loadState();
  ensureToday(state);

  const queue = getDueCards(state);
  let index = 0;
  let flipped = false;

  const cardEl = app.querySelector<HTMLButtonElement>('[data-flashcard]');
  const frontEl = app.querySelector<HTMLElement>('[data-card-front]');
  const backEl = app.querySelector<HTMLElement>('[data-card-back]');
  const extraEl = app.querySelector<HTMLElement>('[data-card-extra]');
  const catEls = Array.from(app.querySelectorAll<HTMLElement>('[data-card-cat]'));
  const ratingPanel = app.querySelector<HTMLElement>('[data-rating-panel]');
  const flipScene = app.querySelector<HTMLElement>('[data-flip-scene]');
  const flipTip = app.querySelector<HTMLElement>('[data-flip-tip]');
  const emptyEl = app.querySelector<HTMLElement>('[data-review-empty]');
  const emptyTitle = app.querySelector<HTMLElement>('[data-review-empty-title]');
  const nextDueEl = app.querySelector<HTMLElement>('[data-next-due]');
  const currentEl = app.querySelector<HTMLElement>('[data-review-current]');
  const totalEl = app.querySelector<HTMLElement>('[data-review-total]');
  const dueEl = app.querySelector<HTMLElement>('[data-review-due]');
  const progressEl = app.querySelector<HTMLElement>('[data-review-progress]');
  const progressBar = app.querySelector<HTMLElement>('[data-review-progress-bar]');
  const reviewedEl = document.querySelector<HTMLElement>('[data-reviewed-today]');
  const announce = app.querySelector<HTMLElement>('[data-review-announce]');

  if (!cardEl || !frontEl || !backEl || !extraEl || !ratingPanel || !flipScene || !emptyEl) return;

  if (totalEl) totalEl.textContent = String(queue.length);
  if (progressBar) {
    progressBar.setAttribute('aria-valuemax', String(Math.max(queue.length, 1)));
    progressBar.setAttribute('aria-valuenow', '0');
  }

  function nextDueLabel(): string {
    const today = todayKey();
    const future = Object.values(state.review)
      .map((item) => item.due)
      .filter((due) => due > today)
      .sort();
    if (future.length === 0) return '之后';
    const diff = Math.round(
      (new Date(`${future[0]}T12:00:00`).getTime() - new Date(`${today}T12:00:00`).getTime()) / 86400000,
    );
    if (diff <= 0) return '今天';
    if (diff === 1) return '明天';
    return `${diff} 天后`;
  }

  function paintFooter(): void {
    if (reviewedEl) reviewedEl.textContent = String(getReviewedToday(state));
    if (dueEl) dueEl.textContent = String(getDueCards(state).length);
  }

  function setAriaLabel(front: string, back: string, extra: string, showBack: boolean): void {
    cardEl?.setAttribute(
      'aria-label',
      showBack
        ? `答案：${back} ${extra}。请选择这次回忆的程度。`
        : `问题：${front}。按空格或点击翻面查看答案。`,
    );
  }

  function showCurrent(focusCard = false): void {
    const card = queue[index];
    if (!card) {
      showComplete(queue.length > 0);
      return;
    }

    flipped = false;
    cardEl.classList.remove('is-flipped');
    cardEl.setAttribute('aria-pressed', 'false');
    cardEl.disabled = false;
    ratingPanel.hidden = true;
    flipScene.hidden = false;
    if (flipTip) flipTip.hidden = false;
    emptyEl.hidden = true;

    frontEl.textContent = card.front;
    backEl.textContent = card.back;
    extraEl.textContent = card.extra;
    catEls.forEach((el) => {
      el.textContent = card.category;
    });

    for (const rating of ['again', 'hard', 'good', 'easy'] as Rating[]) {
      const days = previewInterval(state.review[card.id], rating);
      const target = app.querySelector<HTMLElement>(`[data-next="${rating}"]`);
      if (target) target.textContent = String(days);
    }

    setAriaLabel(card.front, card.back, card.extra, false);

    if (currentEl) currentEl.textContent = String(index + 1);
    const pct = Math.round((index / queue.length) * 100);
    if (progressEl) progressEl.style.width = `${pct}%`;
    if (progressBar) progressBar.setAttribute('aria-valuenow', String(index));
    paintFooter();

    if (announce) announce.textContent = `第 ${index + 1} 张，共 ${queue.length} 张。问题：${card.front}`;

    if (focusCard) {
      window.requestAnimationFrame(() => cardEl.focus({ preventScroll: true }));
    }
  }

  function showComplete(justFinished: boolean): void {
    flipped = false;
    cardEl.classList.remove('is-flipped');
    cardEl.setAttribute('aria-pressed', 'false');
    cardEl.disabled = true;
    ratingPanel.hidden = true;
    flipScene.hidden = true;
    if (flipTip) flipTip.hidden = true;
    emptyEl.hidden = false;

    if (emptyTitle) {
      emptyTitle.textContent = justFinished ? '今天的卡片都复习完了' : '今天没有到期的卡片';
    }
    if (nextDueEl) nextDueEl.textContent = nextDueLabel();
    if (currentEl) currentEl.textContent = String(queue.length);
    if (dueEl) dueEl.textContent = String(getDueCards(state).length);
    if (progressEl) progressEl.style.width = '100%';
    if (progressBar) progressBar.setAttribute('aria-valuenow', String(queue.length));
    paintFooter();
    if (announce) {
      announce.textContent = justFinished
        ? `本轮 ${queue.length} 张卡片都复习完了。下一次复习在${nextDueLabel()}。`
        : '今天没有到期的卡片。';
    }
  }

  function flip(): void {
    const card = queue[index];
    if (!card || emptyEl.hidden === false) return;
    flipped = !flipped;
    cardEl.classList.toggle('is-flipped', flipped);
    cardEl.setAttribute('aria-pressed', String(flipped));
    ratingPanel.hidden = !flipped;
    setAriaLabel(card.front, card.back, card.extra, flipped);
    if (announce) {
      announce.textContent = flipped ? `答案：${card.back}。${card.extra}` : `问题：${card.front}`;
    }
  }

  function rate(rating: Rating): void {
    const card = queue[index];
    if (!card || !flipped) return;
    rateCard(state, card.id, rating);
    index += 1;
    if (index >= queue.length) {
      paintFooter();
      showComplete(queue.length > 0);
      showToast('这一轮的卡片都复习完了，记忆又清楚了一点。', 3200);
    } else {
      showCurrent(true);
    }
  }

  cardEl.addEventListener('click', flip);

  app.querySelectorAll<HTMLButtonElement>('[data-rate]').forEach((button) => {
    button.addEventListener('click', () => {
      const rating = button.dataset.rate;
      if (rating === 'again' || rating === 'hard' || rating === 'good' || rating === 'easy') {
        rate(rating);
      }
    });
  });

  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target as HTMLElement | null;
    const interactive = Boolean(
      target?.closest('button, a, input, textarea, select, [contenteditable="true"]'),
    );

    if (event.key === ' ' || event.code === 'Space') {
      if (interactive) return;
      event.preventDefault();
      flip();
      return;
    }
    if (event.key === 'Enter') {
      if (interactive) return;
      event.preventDefault();
      flip();
      return;
    }
    const map: Record<string, Rating> = { '1': 'again', '2': 'hard', '3': 'good', '4': 'easy' };
    if (map[event.key]) {
      if (!flipped) return;
      event.preventDefault();
      rate(map[event.key]);
    }
  });

  if (queue.length === 0) {
    showComplete(false);
  } else {
    showCurrent(false);
  }
}
