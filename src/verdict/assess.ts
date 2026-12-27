import type { Notice, Project } from '../catalog/catalog.ts';
import type { ProjectSignals } from '../signals/types.ts';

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
const DOMINANT_AUTHOR_SHARE = 0.8;
/** Below this many commits, authorship shares say very little. */
const MIN_COMMIT_SAMPLE = 20;

const NOTICE_EFFECT: Record<Notice['kind'], Finding['effect']> = {
  discontinued: 'dead',
  'restrictive-license': 'caution',
  'license-note': 'note',
};

/** Judges a project from curated notices and observed signals, always citing evidence. */
export function assess(project: Project, signals: ProjectSignals | undefined, now: Date): Verdict {
  const findings: Finding[] = (project.notices ?? []).map(({ kind, summary, source }) => ({
    effect: NOTICE_EFFECT[kind],
    message: summary,
    source,
  }));
  if (signals) findings.push(...judgeSignals(project, signals, now));

  return { level: levelOf(findings, signals !== undefined), findings };
}

function judgeSignals(project: Project, signals: ProjectSignals, now: Date): Finding[] {
  const repoUrl = `https://github.com/${project.repo}`;
  if (signals.archivedAt) {
    return [{ effect: 'dead', message: `Repository archived on ${day(signals.archivedAt)}`, source: repoUrl }];
  }

  const findings: Finding[] = [];
  const quietDays = (now.getTime() - Date.parse(signals.lastCommitAt)) / DAY_MS;
  if (quietDays > QUIET_AFTER_DAYS) {
    // Silence alone can't tell an abandoned project from a finished one.
    const message = `No commits since ${day(signals.lastCommitAt)}; it may be abandoned or simply finished`;
    findings.push({ effect: 'caution', message, source: `${repoUrl}/commits` });
  }

  const { sampled, byTopAuthor } = signals.recentCommits;
  if (sampled >= MIN_COMMIT_SAMPLE && byTopAuthor / sampled >= DOMINANT_AUTHOR_SHARE) {
    const message = `One person wrote ${byTopAuthor} of the last ${sampled} human commits`;
    findings.push({ effect: 'note', message, source: `${repoUrl}/graphs/contributors` });
  }
  return findings;
}

function levelOf(findings: Finding[], hasSignals: boolean): Level {
  const has = (effect: Finding['effect']) => findings.some((finding) => finding.effect === effect);
  if (has('dead')) return 'dead';
  if (has('caution')) return 'caution';
  return hasSignals ? 'healthy' : 'unknown';
}

const day = (timestamp: string) => timestamp.slice(0, 10);
