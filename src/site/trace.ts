import { Html, html } from './html.ts';

const BEAT_WIDTH = 24;
const HEIGHT = 60;
const BASELINE = 38;
/** Quiet months stay visible beside busy ones; only a month without commits is flat. */
const MIN_STRENGTH = 0.22;

/** One heartbeat as offsets from its start and the baseline, for a month at full strength. */
const BEAT: [x: number, y: number][] = [
  [5, 0],
  [7, -4],
  [9, 0],
  [10.5, 4],
  [12.5, -34],
  [14.5, 16],
  [16, 0],
  [18.5, -6],
  [21, 0],
];

/** Draws monthly commits as a heart trace: one beat a month, flat when nothing happened. */
export function trace(monthlyCommits: readonly number[]): Html {
  const width = monthlyCommits.length * BEAT_WIDTH;
  return html`<svg class="trace" viewBox="0 0 ${width} ${HEIGHT}" role="img" aria-label="${describe(monthlyCommits)}"><path d="${tracePath(monthlyCommits)}"/></svg>`;
}

export function tracePath(monthlyCommits: readonly number[]): string {
  const busiest = Math.max(...monthlyCommits);
  const beats = monthlyCommits.map((commits, month) => {
    const start = month * BEAT_WIDTH;
    if (commits === 0) return `H${start + BEAT_WIDTH}`;
    const strength = MIN_STRENGTH + (1 - MIN_STRENGTH) * (Math.log1p(commits) / Math.log1p(busiest));
    const points = BEAT.map(([x, y]) => `L${start + x} ${(BASELINE + y * strength).toFixed(1)}`);
    return `${points.join('')}H${start + BEAT_WIDTH}`;
  });
  return `M0 ${BASELINE}${beats.join('')}`;
}

function describe(monthlyCommits: readonly number[]): string {
  const total = monthlyCommits.reduce((sum, commits) => sum + commits, 0);
  if (total === 0) return 'No commits in two years';
  const quietMonths = monthlyCommits.length - 1 - monthlyCommits.findLastIndex((commits) => commits > 0);
  const ending = quietMonths > 0 ? `, none in the last ${quietMonths === 1 ? 'month' : `${quietMonths} months`}` : '';
  return `${total.toLocaleString('en')} commits in two years${ending}`;
}
