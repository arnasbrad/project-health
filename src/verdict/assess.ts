import type { Notice, Project } from '../catalog/catalog.ts';
import type { ChartUse } from '../manifests/types.ts';
import type { ProjectSignals } from '../signals/types.ts';
import { judgeCharts } from './charts.ts';

export type Level = 'dead' | 'caution' | 'healthy' | 'unknown';

export interface Finding {
  /** "note" is worth knowing but doesn't change the verdict. */
  effect: 'dead' | 'caution' | 'note';
  message: string;
  source: string;
}

export interface Verdict {
  level: Level;
  findings: Finding[];
}

const DAY_MS = 24 * 60 * 60 * 1000;
const QUIET_AFTER_DAYS = 365;
/** Fewer commits than this in a year means development has all but stopped. */
const MIN_YEARLY_COMMITS = 5;
const DOMINANT_AUTHOR_SHARE = 0.8;
/** Below this many commits, authorship shares say very little. */
const MIN_COMMIT_SAMPLE = 20;

const NOTICE_EFFECT: Record<Notice['kind'], Finding['effect']> = {
  discontinued: 'dead',
  'limited-maintenance': 'caution',
  moved: 'caution',
  'restrictive-license': 'caution',
  'license-note': 'note',
};

/**
 * Judges a project from curated notices and observed signals, always citing evidence.
 * `chartsUsed` adds findings about the Helm charts someone deployed it with.
 */
export function assess(
  project: Project,
  signals: ProjectSignals | undefined,
  now: Date,
  chartsUsed: readonly ChartUse[] = [],
): Verdict {
  const findings: Finding[] = (project.notices ?? []).map(({ kind, summary, source }) => ({
    effect: NOTICE_EFFECT[kind],
    message: summary,
    source,
  }));
  if (signals) {
    findings.push(...judgeRepository(project, signals, now), ...judgeCharts(project, signals, chartsUsed));
  }

  return { level: levelOf(findings, signals !== undefined), findings };
}

function judgeRepository(project: Project, signals: ProjectSignals, now: Date): Finding[] {
  const repoUrl = `https://github.com/${project.repo}`;
  if (signals.archivedAt) {
    const effect = project.notices?.some(({ kind }) => kind === 'moved') ? 'note' : 'dead';
    return [{ effect, message: `Repository archived on ${day(signals.archivedAt)}`, source: repoUrl }];
  }

  const findings: Finding[] = [];
  if (isQuiet(signals.lastCommitAt, now)) {
    // Silence alone can't tell an abandoned project from a finished one.
    const message = `No commits since ${day(signals.lastCommitAt)}; it may be abandoned or simply finished`;
    findings.push({ effect: 'caution', message, source: `${repoUrl}/commits` });
  } else if (signals.commitsLastYear < MIN_YEARLY_COMMITS) {
    const count = signals.commitsLastYear === 1 ? '1 commit' : `${signals.commitsLastYear} commits`;
    findings.push({ effect: 'caution', message: `Only ${count} in the past year`, source: `${repoUrl}/commits` });
  }

  const { sampled, byTopAuthor } = signals.recentCommits;
  if (sampled >= MIN_COMMIT_SAMPLE && byTopAuthor / sampled >= DOMINANT_AUTHOR_SHARE) {
    const message = `One person wrote ${byTopAuthor} of the last ${sampled} human commits`;
    findings.push({ effect: 'note', message, source: `${repoUrl}/graphs/contributors` });
  }
  return findings;
}

export function isQuiet(lastCommitAt: string, now: Date): boolean {
  return (now.getTime() - Date.parse(lastCommitAt)) / DAY_MS > QUIET_AFTER_DAYS;
}

function levelOf(findings: Finding[], hasSignals: boolean): Level {
  const has = (effect: Finding['effect']) => findings.some((finding) => finding.effect === effect);
  if (has('dead')) return 'dead';
  if (has('caution')) return 'caution';
  return hasSignals ? 'healthy' : 'unknown';
}

const day = (timestamp: string) => timestamp.slice(0, 10);
