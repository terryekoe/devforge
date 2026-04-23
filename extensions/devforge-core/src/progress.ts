import * as fs from 'node:fs';
import * as path from 'node:path';
import * as vscode from 'vscode';
import { ProgressState } from './types';

const emptyProgress = (): ProgressState => ({
  encounteredConcepts: {},
  dismissedConcepts: {},
  completedProjects: {},
  suggestedProjects: {}
});

export class ProgressStore {
  private readonly filePath: string;
  private state: ProgressState;

  private constructor(filePath: string, state: ProgressState) {
    this.filePath = filePath;
    this.state = state;
  }

  static load(context: vscode.ExtensionContext): ProgressStore {
    const storagePath = context.globalStorageUri.fsPath;
    fs.mkdirSync(storagePath, { recursive: true });

    const filePath = path.join(storagePath, 'progress.json');
    if (!fs.existsSync(filePath)) {
      const state = emptyProgress();
      fs.writeFileSync(filePath, JSON.stringify(state, null, 2));
      return new ProgressStore(filePath, state);
    }

    const state = JSON.parse(fs.readFileSync(filePath, 'utf8')) as ProgressState;
    return new ProgressStore(filePath, {
      ...emptyProgress(),
      ...state
    });
  }

  snapshot(): ProgressState {
    return {
      encounteredConcepts: { ...this.state.encounteredConcepts },
      dismissedConcepts: { ...this.state.dismissedConcepts },
      completedProjects: { ...this.state.completedProjects },
      suggestedProjects: { ...this.state.suggestedProjects }
    };
  }

  hasEncountered(conceptId: string): boolean {
    return Boolean(this.state.encounteredConcepts[conceptId]);
  }

  hasDismissed(conceptId: string): boolean {
    return Boolean(this.state.dismissedConcepts[conceptId]);
  }

  hasCompletedProject(projectId: string): boolean {
    return Boolean(this.state.completedProjects[projectId]);
  }

  markEncountered(conceptId: string): void {
    if (!this.state.encounteredConcepts[conceptId]) {
      this.state.encounteredConcepts[conceptId] = new Date().toISOString();
      this.save();
    }
  }

  markDismissed(conceptId: string): void {
    this.state.dismissedConcepts[conceptId] = new Date().toISOString();
    this.save();
  }

  markProjectComplete(projectId: string): void {
    if (!this.state.completedProjects[projectId]) {
      this.state.completedProjects[projectId] = new Date().toISOString();
      this.save();
    }
  }

  markProjectIncomplete(projectId: string): void {
    let changed = false;
    if (this.state.completedProjects[projectId]) {
      delete this.state.completedProjects[projectId];
      changed = true;
    }
    if (this.state.suggestedProjects[projectId]) {
      delete this.state.suggestedProjects[projectId];
      changed = true;
    }
    if (changed) {
      this.save();
    }
  }

  hasSuggestedProject(projectId: string): boolean {
    return Boolean(this.state.suggestedProjects[projectId]);
  }

  markProjectSuggested(projectId: string): void {
    if (!this.state.suggestedProjects[projectId]) {
      this.state.suggestedProjects[projectId] = new Date().toISOString();
      this.save();
    }
  }

  reset(): void {
    this.state = emptyProgress();
    this.save();
  }

  private save(): void {
    fs.writeFileSync(this.filePath, JSON.stringify(this.state, null, 2));
  }
}
