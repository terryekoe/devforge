import { CurriculumLevel, ProgressState } from './types';

export interface CurriculumPosition {
  level: { id: string; title: string };
  project: { id: string; title: string; description: string };
  milestone: { id: string; title: string };
}

/**
 * Find the first curriculum position that contains the given concept ID.
 * Used to show the learner where a concept sits in the learning path.
 */
export function findCurriculumPosition(
  curriculum: CurriculumLevel[],
  conceptId: string
): CurriculumPosition | undefined {
  for (const level of curriculum) {
    for (const project of level.projects ?? []) {
      for (const milestone of project.milestones ?? []) {
        if (milestone.concepts?.includes(conceptId)) {
          return {
            level: { id: level.id, title: level.title },
            project: { id: project.id, title: project.title, description: project.description },
            milestone: { id: milestone.id, title: milestone.title }
          };
        }
      }
    }
  }

  return undefined;
}

export interface ProgressSummary {
  encountered: number;
  total: number;
}

export interface LearningConceptNode {
  kind: 'concept';
  id: string;
  label: string;
  description?: string;
  progress: ProgressSummary;
}

export interface LearningMilestoneNode {
  kind: 'milestone';
  id: string;
  label: string;
  description: string;
  progress: ProgressSummary;
  children: LearningConceptNode[];
}

export interface LearningProjectNode {
  kind: 'project';
  id: string;
  label: string;
  /** Curriculum description for tooltips and docs. */
  curriculumDescription: string;
  /** Short status line, e.g. "Concepts 3/20 · Finished". */
  description: string;
  progress: ProgressSummary;
  completed: boolean;
  children: LearningMilestoneNode[];
}

export interface LearningLevelNode {
  kind: 'level';
  id: string;
  label: string;
  description: string;
  progress: ProgressSummary;
  children: LearningProjectNode[];
}

export type LearningNode =
  | LearningLevelNode
  | LearningProjectNode
  | LearningMilestoneNode
  | LearningConceptNode;

export interface ConceptLabelLookup {
  byId(id: string): { name: string } | undefined;
}

export function buildLearningPathNodes(
  levels: CurriculumLevel[],
  concepts: ConceptLabelLookup,
  progress: ProgressState
): LearningLevelNode[] {
  return levels.map((level) => {
    const projects = level.projects.map((project) => {
      const milestones = project.milestones.map((milestone) => {
        const conceptNodes = milestone.concepts.map((conceptId) => {
          const encountered = Boolean(progress.encounteredConcepts[conceptId]);
          return {
            kind: 'concept' as const,
            id: conceptId,
            label: concepts.byId(conceptId)?.name ?? conceptId,
            description: encountered ? 'encountered' : undefined,
            progress: {
              encountered: encountered ? 1 : 0,
              total: 1
            }
          };
        });

        const milestoneProgress = sumProgress(conceptNodes.map((node) => node.progress));
        return {
          kind: 'milestone' as const,
          id: milestone.id,
          label: milestone.title,
          description: formatProgress(milestoneProgress),
          progress: milestoneProgress,
          children: conceptNodes
        };
      });

      const projectProgress = sumProgress(milestones.map((node) => node.progress));
      const completed = Boolean(progress.completedProjects?.[project.id]);
      const statusLabel = completed ? 'Finished' : 'In progress';
      return {
        kind: 'project' as const,
        id: project.id,
        label: project.title,
        curriculumDescription: project.description,
        description: `Concepts ${formatProgress(projectProgress)} · ${statusLabel}`,
        progress: projectProgress,
        completed,
        children: milestones
      };
    });

    const levelProgress = sumProgress(projects.map((node) => node.progress));
    return {
      kind: 'level' as const,
      id: level.id,
      label: level.title,
      description: `${formatProgress(levelProgress)} - ${level.description}`,
      progress: levelProgress,
      children: projects
    };
  });
}

export function formatProgress(progress: ProgressSummary): string {
  if (progress.total === 0) {
    return '0/0';
  }

  return `${progress.encountered}/${progress.total}`;
}

function sumProgress(progress: ProgressSummary[]): ProgressSummary {
  return progress.reduce(
    (total, current) => ({
      encountered: total.encountered + current.encountered,
      total: total.total + current.total
    }),
    { encountered: 0, total: 0 }
  );
}
