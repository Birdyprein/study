import {
  STATE_KEY,
  THEME_KEY,
  createBlankState,
  createDemoState,
  ensureToday,
  getStreak,
  loadState,
  saveState,
  todayKey,
} from '../lib/storage';
import { showToast } from '../lib/ui';

type Theme = 'light' | 'dark';

function applyTheme(theme: Theme, persist: boolean): void {
  document.documentElement.dataset.theme = theme;
  if (persist) {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* ignore storage restrictions */
    }
  }
  document.querySelectorAll<HTMLElement>('[data-theme-toggle]').forEach((button) => {
    const label = button.querySelector<HTMLElement>('[data-theme-label]');
    const next = theme === 'dark' ? '日间' : '夜间';
    if (label) label.textContent = next;
    button.setAttribute('aria-label', theme === 'dark' ? '切换到日间模式' : '切换到夜间模式');
    button.setAttribute('title', theme === 'dark' ? '切换到日间模式' : '切换到夜间模式');
  });
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = theme === 'dark' ? '#121815' : '#F4EFE4';
}

function initTheme(): void {
  const current: Theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  applyTheme(current, false);
  document.querySelectorAll<HTMLElement>('[data-theme-toggle]').forEach((button) => {
    button.addEventListener('click', () => {
      const next: Theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next, true);
      showToast(next === 'dark' ? '夜色已铺开，留一盏灯给思考。' : '纸页已翻开，回到温暖的米白。');
    });
  });
}

function downloadBackup(): void {
  let raw: string;
  try {
    raw = localStorage.getItem(STATE_KEY) ?? JSON.stringify(loadState());
  } catch {
    raw = JSON.stringify(loadState());
  }
  const blob = new Blob([raw], { type: 'application/json' });
  const href = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = href;
  link.download = `study-backup-${todayKey()}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(href), 1500);
  showToast('学习备份已导出为 JSON 文件。');
}

function initSettings(): void {
  const dialog = document.querySelector<HTMLDialogElement>('#settings-dialog');
  if (!dialog) return;

  document.querySelectorAll<HTMLElement>('[data-open-settings]').forEach((button) => {
    button.addEventListener('click', () => {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    });
  });

  document.querySelectorAll<HTMLElement>('[data-close-settings]').forEach((button) => {
    button.addEventListener('click', () => dialog.close());
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });

  dialog.querySelector<HTMLElement>('[data-export-state]')?.addEventListener('click', downloadBackup);

  dialog.querySelector<HTMLElement>('[data-reset-demo]')?.addEventListener('click', () => {
    const ok = window.confirm('把当前学习进度换成示例数据吗？当前的目标、专注记录、技能和复习安排会被替换。');
    if (!ok) return;
    saveState(ensureFresh(createDemoState()));
    window.location.reload();
  });

  dialog.querySelector<HTMLElement>('[data-reset-blank]')?.addEventListener('click', () => {
    const ok = window.confirm('清空全部学习进度，开始一座全新的花园吗？此操作无法撤销，建议先导出备份。');
    if (!ok) return;
    saveState(ensureFresh(createBlankState()));
    window.location.reload();
  });
}

function ensureFresh<T extends ReturnType<typeof loadState>>(state: T): T {
  ensureToday(state);
  return state;
}

function updateSideMetrics(): void {
  try {
    const streak = getStreak(loadState());
    document.querySelectorAll<HTMLElement>('[data-side-streak]').forEach((node) => {
      node.textContent = String(streak);
    });
  } catch {
    /* harmless */
  }
}

function init(): void {
  initTheme();
  initSettings();
  updateSideMetrics();
  window.addEventListener('study:state', updateSideMetrics);

  // If the tab stays open past midnight, refresh the checklist on the next visit.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      const state = loadState();
      ensureToday(state);
    }
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
