export type Timer = ReturnType<typeof setTimeout>;

export interface ScanDocument {
  uri: {
    toString(): string;
  };
}

export class ScanScheduler<TDocument extends ScanDocument> {
  private readonly scheduledScans = new Map<string, Timer>();
  private scanSequence = 0;

  constructor(private readonly scan: (document: TDocument, sequence: number) => Promise<void> | void) {}

  schedule(document: TDocument, delayMs: number): void {
    const key = document.uri.toString();
    const existing = this.scheduledScans.get(key);
    if (existing) {
      clearTimeout(existing);
      this.scheduledScans.delete(key);
    }

    const run = () => {
      this.scheduledScans.delete(key);
      void this.runCurrent(document);
    };

    if (delayMs <= 0) {
      run();
      return;
    }

    this.scheduledScans.set(key, setTimeout(run, delayMs));
  }

  dispose(): void {
    for (const timer of this.scheduledScans.values()) {
      clearTimeout(timer);
    }
    this.scheduledScans.clear();
  }

  async runCurrent(document: TDocument): Promise<void> {
    const sequence = ++this.scanSequence;
    await this.scan(document, sequence);
  }

  isCurrent(sequence: number): boolean {
    return sequence === this.scanSequence;
  }

}
