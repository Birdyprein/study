import {
  addFocusMinutes,
  ensureToday,
  getDueCards,
  getSkillCounts,
  getStreak,
  getTodayMinutes,
  getWeek,
  getWeekTotal,
  loadState,
  saveState,
} from '../lib/storage';
import type { StudyState } from '../lib/storage';
import { allSkills, SKILL_TOTAL } from '../data/skills';
import { noteUrl } from '../lib/url';
import { pad2, showToast } from '../lib/ui';

/* Today page: focus timer, tiny goals, rhythm bars and garden preview.
   Everything is local-first; progress is persisted on each meaningful change. */

type ManifestNote = {
  slug: string;
  order: number;
  title: string;
  category: string;
  lede: string;
  readingTime: number;
};

function query<T extends Element>(selector: string): T | null {
  return document.querySelector(selector) as T | null;
}

function writeText(selector: string, text: string): void {
  const el = query<HTMLElement>(selector);
  if (el) el.textContent = text;
}

function writeLeafNote(selector: string, text: string): void {
  const el = query<HTMLElement>(selector);
  if (!el) return;
  const icon = el.querySelector('svg');
  el.textContent = text;
  if (icon) {
    icon.classList.add('rhythm-note-icon');
    el.prepend(icon, document.createTextNode(' '));
  }
}

const CHECK_SVG =
  '<svg class="icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
const X_SVG =
  '<svg class="icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';

const root = query<HTMLElement>('.hero-grid');
if (root) initToday();

function initToday(): void {
  const state: StudyState = loadState();
  ensureToday(state);

  initFocusTimer(state);
  initGoals(state);
  renderDashboard(state);
  renderGoals(state);

  // Another tab changed progress — keep the dashboard honest.
  window.addEventListener('study:state', (event) => {
    const detail = (event as CustomEvent<StudyState>).detail;
    if (detail && detail !== state) {
      // Do not replace our in-memory timer with another tab's snapshot automatically.
      renderDashboard(state);
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      ensureToday(state);
      renderDashboard(state);
      renderTimer(state, true);
    }
  });
}

/* ─────────────────────────── Dashboard ─────────────────────────── */

function renderDashboard(state: StudyState): void {
  const now = new Date();
  const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  writeText('[data-today-label]', `${now.getMonth() + 1} 月 ${now.getDate()} 日 · ${weekdays[now.getDay()]}`);

  const streak = getStreak(state);
  writeText('[data-stat-streak]', String(streak));
  writeText(
    '[data-stat-streak-note]',
    streak > 0 ? `已连续学习 ${streak} 天，慢慢来。` : '今天开始，就是第一天。',
  );

  const week = getWeek(state, now);
  const weekTotal = getWeekTotal(state, now);
  writeText('[data-stat-week]', String(weekTotal));
  const activeDays = week.filter((day) => day.minutes > 0).length;
  writeText(
    '[data-stat-week-note]',
    weekTotal === 0
      ? '今天先专注一小段，节奏就开始了。'
      : activeDays >= 5
        ? `七天里学了 ${activeDays} 天，节奏很稳。`
        : `七天里学了 ${activeDays} 天，慢慢累积。`,
  );

  const counts = getSkillCounts(state);
  writeText('[data-stat-skills]', String(counts.mastered));
  writeText(
    '[data-stat-skill-note]',
    counts.lit > 0
      ? `已点亮 ${counts.lit} / ${SKILL_TOTAL} 项，慢慢来。`
      : '挑一项小技能，先种下去。',
  );

  const due = getDueCards(state, now);
  writeText('[data-stat-due]', String(due.length));
  writeText(
    '[data-stat-due-note]',
    due.length > 0 ? '在快忘记时，再记一次。' : '今天的卡片都复习完了。',
  );

  renderContinue(state);
  renderRhythm(week, weekTotal);
  renderGarden(state, counts);
  renderDuePreview(due);

  writeText('[data-today-focus]', String(getTodayMinutes(state, now)));
  writeText('[data-side-streak]', String(streak));
}

function renderContinue(state: StudyState): void {
  let manifest: ManifestNote[] = [];
  try {
    const raw = query<HTMLScriptElement>('#notes-manifest')?.textContent ?? '[]';
    manifest = JSON.parse(raw) as ManifestNote[];
  } catch {
    manifest = [];
  }
  if (!Array.isArray(manifest) || manifest.length === 0) return;

  const pick = manifest.find((note) => note.slug === state.lastRead) ?? manifest[0];
  writeText('[data-continue-order]', String(pick.order).padStart(2, '0'));
  writeText('[data-continue-cat]', pick.category);
  writeText(
    '[data-continue-status]',
    state.readNotes.includes(pick.slug) ? '已在知识库读过' : '新的一篇 · 慢慢读',
  );
  writeText('[data-continue-title]', pick.title);
  writeText('[data-continue-excerpt]', pick.lede);
  writeText('[data-continue-time]', String(pick.readingTime));
  const link = query<HTMLAnchorElement>('[data-last-read-link]');
  if (link) link.href = noteUrl(pick.slug);
}

function renderRhythm(week: ReturnType<typeof getWeek>, weekTotal: number): void {
  writeText('[data-week-total]', String(weekTotal));
  const bars = query<HTMLElement>('[data-week-bars]');
  if (bars) {
    bars.textContent = '';
    const max = Math.max(1, ...week.map((day) => day.minutes));
    bars.setAttribute(
      'aria-label',
      `最近七天专注分钟：${week.map((day) => `${day.isToday ? '今天' : `周${day.label}`} ${day.minutes} 分钟`).join('，')}`,
    );
    for (const day of week) {
      const column = document.createElement('div');
      column.className = `week-col${day.isToday ? ' is-today' : ''}`;
      column.dataset.date = day.key;

      const value = document.createElement('span');
      value.className = 'week-value';
      value.textContent = day.minutes > 0 ? String(day.minutes) : '·';

      const track = document.createElement('div');
      track.className = 'week-track';
      const fill = document.createElement('span');
      fill.className = 'week-fill';
      const height = day.minutes > 0 ? Math.max(10, Math.round((day.minutes / max) * 100)) : 0;
      fill.style.height = `${height}%`;
      track.append(fill);

      const label = document.createElement('span');
      label.className = 'week-label';
      label.textContent = day.isToday ? '今天' : `周${day.label}`;

      column.append(value, track, label);
      bars.append(column);
    }
  }

  const activeDays = week.filter((day) => day.minutes > 0).length;
  writeLeafNote(
    '[data-week-note]',
    weekTotal === 0
      ? '还没有记录，今天从 25 分钟开始吧。'
      : activeDays >= 5
        ? '这一周几乎每天都在，节奏真稳。'
        : weekTotal >= 150
          ? '这一周很扎实，记得给休息留位置。'
          : '节奏比强度更重要，明天见。',
  );
}

function renderGarden(state: StudyState, counts: { mastered: number; lit: number }): void {
  writeText('[data-map-lit]', String(counts.lit));
  const names = new Map(allSkills.map((skill) => [skill.id, skill.name]));
  document.querySelectorAll<SVGCircleElement>('[data-mini-skill]').forEach((node) => {
    const id = node.dataset.miniSkill ?? '';
    const level = state.skills[id] ?? 0;
    node.classList.toggle('is-lit', level > 0);
    node.classList.toggle('is-mastered', level === 2);
    node.dataset.level = String(level);
    const label = names.get(id) ?? id;
    node.setAttribute(
      'aria-label',
      `${label}：${level === 2 ? '已掌握' : level === 1 ? '正在生长' : '尚未点亮'}`,
    );
    const title = node.querySelector('title');
    if (title) title.textContent = label;
  });
}

function renderDuePreview(due: ReturnType<typeof getDueCards>): void {
  writeText('[data-due-count]', String(due.length));
  writeText(
    '[data-due-question]',
    due.length > 0 ? due[0].front : '今天没有到期卡片，去学点新的吧。',
  );
}

/* ─────────────────────────── Goals ─────────────────────────── */

function renderGoals(state: StudyState): void {
  const list = query<HTMLUListElement>('[data-goals-list]');
  if (!list) return;
  const items = state.dailyGoals.items;
  const done = items.filter((item) => item.done).length;
  writeText('[data-goals-count]', String(done));
  writeText('[data-goals-total]', String(items.length));
  const bar = query<HTMLElement>('[data-goals-bar]');
  if (bar) bar.style.width = `${items.length > 0 ? Math.round((done / items.length) * 100) : 0}%`;

  list.textContent = '';
  if (items.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'goals-empty';
    empty.textContent = '今天还没有小目标，先写一件最容易开始的。';
    list.append(empty);
    return;
  }

  for (const goal of items) {
    const li = document.createElement('li');
    li.className = `goal-item${goal.done ? ' is-done' : ''}`;
    li.dataset.goalId = goal.id;

    const label = document.createElement('label');
    label.className = 'goal-label';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.className = 'goal-input';
    input.checked = goal.done;
    input.setAttribute('aria-label', `${goal.done ? '标记为未完成' : '标记为已完成'}：${goal.text}`);
    const box = document.createElement('span');
    box.className = 'goal-box';
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML = CHECK_SVG;
    const text = document.createElement('span');
    text.className = 'goal-text';
    text.textContent = goal.text;
    label.append(input, box, text);

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'goal-remove';
    remove.dataset.goalRemove = goal.id;
    remove.setAttribute('aria-label', `移除小目标：${goal.text}`);
    remove.title = '移除';
    remove.innerHTML = X_SVG;

    li.append(label, remove);
    list.append(li);
  }
}

function initGoals(state: StudyState): void {
  const form = query<HTMLFormElement>('[data-goal-form]');
  const list = query<HTMLUListElement>('[data-goals-list]');

  form?.addEventListener('submit', (event) => {
    event.preventDefault();
    const input = form.elements.namedItem('goal') as HTMLInputElement | null;
    if (!input) return;
    const text = input.value.trim().replace(/\s+/g, ' ');
    if (!text) {
      showToast('写下一件具体的小事吧。');
      input.focus();
      return;
    }
    if (state.dailyGoals.items.length >= 10) {
      showToast('今天已经列了 10 件，少即是多。');
      return;
    }
    ensureToday(state);
    state.dailyGoals.items.push({
      id: `goal-${Date.now().toString(36)}`,
      text: text.slice(0, 40),
      done: false,
    });
    input.value = '';
    saveState(state);
    renderGoals(state);
    input.focus();
  });

  list?.addEventListener('change', (event) => {
    const input = (event.target as HTMLElement).closest<HTMLInputElement>('input[type="checkbox"]');
    if (!input) return;
    const id = input.closest<HTMLLIElement>('.goal-item')?.dataset.goalId;
    const goal = state.dailyGoals.items.find((item) => item.id === id);
    if (!goal) return;
    ensureToday(state);
    goal.done = input.checked;
    saveState(state);
    renderGoals(state);
    const items = state.dailyGoals.items;
    if (items.length > 0 && items.every((item) => item.done)) {
      showToast('今日的小事都完成了，给自己一点掌声。');
    }
  });

  list?.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-goal-remove]');
    if (!button) return;
    const id = button.dataset.goalRemove;
    if (!id) return;
    ensureToday(state);
    state.dailyGoals.items = state.dailyGoals.items.filter((item) => item.id !== id);
    saveState(state);
    renderGoals(state);
    showToast('已从今日清单移除。', 1900);
  });
}

/* ─────────────────────────── Focus timer ─────────────────────────── */

function initFocusTimer(state: StudyState): void {
  const card = query<HTMLElement>('#focus');
  const ring = query<SVGCircleElement>('[data-timer-ring]');
  const display = query<HTMLElement>('[data-timer-display]');
  const caption = query<HTMLElement>('[data-timer-caption]');
  const stateWrap = query<HTMLElement>('[data-timer-state]');
  const stateText = query<HTMLElement>('[data-timer-state-text]');
  const startLabel = query<HTMLElement>('[data-timer-start-label]');
  const summary = query<HTMLElement>('[data-preset-summary]');
  const presets = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-preset]'));
  if (!card || !ring || !display) return;

  let ticker: number | null = null;
  let finishing = false;

  const stopTicker = (): void => {
    if (ticker !== null) {
      window.clearInterval(ticker);
      ticker = null;
    }
  };

  const creditElapsed = (now: number): boolean => {
    const timer = state.timer;
    if (timer.endAt === null) return false;
    const remainingMs = Math.max(0, timer.endAt - now);
    const elapsedSec = Math.max(0, timer.preset * 60 - remainingMs / 1000);
    const earned = Math.min(timer.preset, Math.floor(elapsedSec / 60 + 1e-9));
    if (earned > timer.committedMin) {
      addFocusMinutes(state, earned - timer.committedMin);
      timer.committedMin = earned;
      return true;
    }
    return false;
  };

  const announceDone = (): void => {
    if (finishing) return;
    finishing = true;
    showToast(`这一段 ${state.timer.preset} 分钟，稳稳完成了。起身喝口水吧。`, 4200);
    card.classList.add('is-celebrating');
    window.setTimeout(() => card.classList.remove('is-celebrating'), 1800);
    window.setTimeout(() => {
      finishing = false;
    }, 600);
  };

  function renderTimer(now = Date.now()): void {
    const timer = state.timer;
    const total = timer.preset * 60;
    const running = timer.endAt !== null;
    const rawRemaining = running
      ? Math.max(0, (timer.endAt as number - now) / 1000)
      : Math.max(0, timer.remainingSec);
    const remaining = Math.max(0, Math.min(total, rawRemaining));
    const shown = Math.ceil(remaining);
    const minutes = Math.floor(shown / 60);
    const seconds = shown % 60;

    display.textContent = `${pad2(minutes)}:${pad2(seconds)}`;

    const progress = Math.max(0, Math.min(1, 1 - remaining / total));
    ring.style.strokeDasharray = '100';
    ring.style.strokeDashoffset = String(Math.round((1 - progress) * 10000) / 100);

    const done = shown === 0 && !running;
    const paused =
      !running && !done && (timer.committedMin > 0 || timer.remainingSec < total);
    card.classList.toggle('is-running', running && shown > 0);
    card.classList.toggle('is-paused', paused);
    card.classList.toggle('is-done', done);

    if (stateText) {
      stateText.textContent = running && shown > 0 ? '专注中' : done ? '已完成' : paused ? '已暂停' : '准备就绪';
    }
    if (stateWrap) {
      stateWrap.classList.toggle('is-live', running && shown > 0);
    }
    if (caption) {
      caption.textContent =
        running && shown > 0
          ? '只做眼前这一件事'
          : done
            ? '这一段，完成得很踏实'
            : paused
              ? '按下继续，接着来'
              : '准备好，就开始吧';
    }
    if (startLabel) {
      startLabel.textContent =
        running && shown > 0 ? '暂停一下' : done ? '再来一段' : paused ? '继续专注' : '开始专注';
    }
    if (summary) summary.textContent = String(timer.preset);

    presets.forEach((button) => {
      const active = Number(button.dataset.preset) === timer.preset;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
      button.disabled = running;
    });
  }

  function tick(): void {
    const timer = state.timer;
    if (timer.endAt === null) {
      stopTicker();
      return;
    }
    const now = Date.now();
    if (timer.endAt - now <= 0) {
      creditElapsed(now);
      timer.remainingSec = 0;
      timer.endAt = null;
      stopTicker();
      saveState(state);
      renderTimer(now);
      renderDashboard(state);
      announceDone();
      return;
    }
    if (creditElapsed(now)) {
      saveState(state);
      renderDashboard(state);
    }
    renderTimer(now);
  }

  const startTicker = (): void => {
    stopTicker();
    ticker = window.setInterval(tick, 250);
  };

  const handleStart = (): void => {
    const timer = state.timer;
    const now = Date.now();
    if (timer.endAt !== null) {
      // Pause: keep every full minute already earned.
      creditElapsed(now);
      const remainingMs = Math.max(0, timer.endAt - now);
      timer.endAt = null;
      timer.remainingSec = Math.ceil(remainingMs / 1000);
      stopTicker();
      if (remainingMs <= 0 || timer.remainingSec <= 0) {
        timer.remainingSec = 0;
        saveState(state);
        renderTimer(now);
        renderDashboard(state);
        announceDone();
        return;
      }
      saveState(state);
      renderTimer(now);
      renderDashboard(state);
      return;
    }

    ensureToday(state);
    if (timer.remainingSec <= 0) {
      // Start a fresh session after a completed one.
      timer.remainingSec = timer.preset * 60;
      timer.committedMin = 0;
    }
    timer.endAt = now + timer.remainingSec * 1000;
    saveState(state);
    renderTimer(now);
    startTicker();
  };

  query<HTMLButtonElement>('[data-timer-start]')?.addEventListener('click', handleStart);

  query<HTMLButtonElement>('[data-timer-reset]')?.addEventListener('click', () => {
    const timer = state.timer;
    if (timer.endAt !== null) creditElapsed(Date.now());
    stopTicker();
    timer.endAt = null;
    timer.remainingSec = timer.preset * 60;
    timer.committedMin = 0;
    saveState(state);
    renderTimer();
    renderDashboard(state);
    showToast('计时器已重置。', 1800);
  });

  presets.forEach((button) => {
    button.addEventListener('click', () => {
      const timer = state.timer;
      if (timer.endAt !== null) return;
      const next = Number(button.dataset.preset) === 50 ? 50 : 25;
      if (next === timer.preset) return;
      timer.preset = next;
      timer.remainingSec = next * 60;
      timer.committedMin = 0;
      timer.endAt = null;
      stopTicker();
      saveState(state);
      renderTimer();
      showToast(`已切换到 ${next} 分钟专注。`, 1900);
    });
  });

  // Returning to a finished timer: credit any earned minutes and close it cleanly.
  if (state.timer.endAt !== null && state.timer.endAt <= Date.now()) {
    creditElapsed(Date.now());
    state.timer.remainingSec = 0;
    state.timer.endAt = null;
    saveState(state);
    renderTimer();
    renderDashboard(state);
    // Only celebrate if this visit is the one that completed the session.
    if (state.timer.committedMin >= state.timer.preset) announceDone();
  } else {
    renderTimer();
    if (state.timer.endAt !== null) startTicker();
  }

  window.addEventListener('pagehide', () => {
    if (state.timer.endAt !== null) {
      creditElapsed(Date.now());
      saveState(state);
    }
  });
}
