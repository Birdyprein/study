import { ensureToday, getSkillCounts, loadState, setSkillLevel } from '../lib/storage';
import { allSkills, SKILL_TOTAL } from '../data/skills';
import { showToast } from '../lib/ui';

const stagesRoot = document.querySelector<HTMLElement>('.map-stages');
const overview = document.querySelector<HTMLElement>('.map-overview');
if (stagesRoot && overview) initMap(stagesRoot);

function initMap(stagesRoot: HTMLElement): void {
  const state = loadState();
  ensureToday(state);
  const names = new Map(allSkills.map((skill) => [skill.id, skill.title]));
  const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-skill-card]'));
  const stages = Array.from(document.querySelectorAll<HTMLElement>('.map-stage'));

  const LEVEL_LABELS: Record<number, string> = { 0: '未点亮', 1: '生长中', 2: '已掌握' };

  function render(): void {
    const { mastered, lit } = getSkillCounts(state);
    const growing = Math.max(0, lit - mastered);
    const unlit = Math.max(0, SKILL_TOTAL - lit);

    const setNum = (selector: string, value: number): void => {
      document.querySelectorAll<HTMLElement>(selector).forEach((el) => {
        el.textContent = String(value);
      });
    };
    setNum('[data-map-lit]', lit);
    setNum('[data-map-growing]', growing);
    setNum('[data-map-mastered]', mastered);
    setNum('[data-map-unlit]', unlit);

    const bar = document.querySelector<HTMLElement>('[data-map-bar]');
    if (bar) bar.style.width = `${Math.round((lit / SKILL_TOTAL) * 100)}%`;
    const progress = document.querySelector<HTMLElement>('[data-map-progress]');
    if (progress) {
      progress.setAttribute('aria-valuenow', String(lit));
      progress.setAttribute('aria-valuetext', `${SKILL_TOTAL} 项中已点亮 ${lit} 项`);
    }

    const summary = document.querySelector<HTMLElement>('[data-map-summary]');
    if (summary) {
      summary.textContent =
        lit === 0
          ? '花园还空着。从「元认知」或「费曼技巧」开始，都是很好的第一步。'
          : mastered === SKILL_TOTAL
            ? '十二项都已掌握。现在，去教给另一个人吧。'
            : mastered > 0
              ? `已经有 ${mastered} 项长成了习惯，${growing} 项还在生长。慢慢来，比较快。`
              : `已经有 ${lit} 项开始生长。不必贪多，这一周先试一次就很好。`;
    }

    cards.forEach((card) => {
      const id = card.dataset.skillId ?? '';
      const level = state.skills[id] ?? 0;
      const label = LEVEL_LABELS[level] ?? '未点亮';
      card.dataset.level = String(level);
      card.classList.toggle('is-growing', level === 1);
      card.classList.toggle('is-mastered', level === 2);
      const stateEl = card.querySelector<HTMLElement>('[data-skill-state]');
      if (stateEl) stateEl.textContent = label;
      card.querySelectorAll<HTMLButtonElement>('[data-level]').forEach((button) => {
        const active = Number(button.dataset.level) === level;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', String(active));
      });
    });

    stages.forEach((stage) => {
      const stageCards = Array.from(stage.querySelectorAll<HTMLElement>('[data-skill-card]'));
      const litHere = stageCards.filter((card) => card.dataset.level !== '0').length;
      const count = stage.querySelector<HTMLElement>('[data-stage-lit]');
      if (count) count.textContent = String(litHere);
    });
  }

  stagesRoot.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>('[data-skill-set]');
    if (!button) return;
    const id = button.dataset.skillSet ?? '';
    const level = Number(button.dataset.level);
    if (!names.has(id) || ![0, 1, 2].includes(level)) return;
    const previous = state.skills[id] ?? 0;
    if (previous === level) return;

    ensureToday(state);
    setSkillLevel(state, id, level as 0 | 1 | 2);
    render();

    const name = names.get(id) ?? '这项技能';
    if (level === 2) showToast(`「${name}」已掌握，真扎实。`);
    else if (level === 1) showToast(`「${name}」开始生长了，这周试它一次吧。`);
    else showToast(`已把「${name}」收回到未点亮。`, 2000);
  });

  render();
}
