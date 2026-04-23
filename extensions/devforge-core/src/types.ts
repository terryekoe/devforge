export type ConceptLevel = 'beginner' | 'intermediate' | 'advanced' | 'engineering';

export interface ConceptEntry {
  id: string;
  name: string;
  level: ConceptLevel;
  languages: string[];
  detection: {
    kind: 'regex';
    pattern: string;
    flags?: string;
  };
  summary: string;
  explanation: string;
  exercises: string[];
  related: string[];
  reference: string;
}

export interface CurriculumMilestone {
  id: string;
  title: string;
  concepts: string[];
}

export interface CurriculumProject {
  id: string;
  title: string;
  description: string;
  milestones: CurriculumMilestone[];
}

export interface CurriculumLevel {
  id: string;
  title: string;
  description: string;
  projects: CurriculumProject[];
}

export interface ProgressState {
  encounteredConcepts: Record<string, string>;
  dismissedConcepts: Record<string, string>;
  /** Project IDs from `learning-path.json` marked complete by the learner. */
  completedProjects: Record<string, string>;
  /**
   * Project IDs for which the learner has already been offered a "mark
   * complete" suggestion. Persisting this avoids re-prompting across sessions
   * once the learner has chosen "Later" or dismissed the prompt.
   */
  suggestedProjects: Record<string, string>;
}
