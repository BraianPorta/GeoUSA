import { Injectable, computed, signal } from '@angular/core';

import { StateSelectionChange, StateSummary } from './state.model';

@Injectable()
export class StateSelectionStore {
  private readonly statesSource = signal<readonly StateSummary[]>([]);
  private readonly selectedCodesSource = signal<readonly string[]>([]);
  private readonly activeCodeSource = signal<string | null>(null);

  readonly states = this.statesSource.asReadonly();
  readonly selectedCodes = this.selectedCodesSource.asReadonly();
  readonly activeCode = this.activeCodeSource.asReadonly();

  readonly selectedState = computed(() => {
    const activeCode = this.activeCodeSource();

    if (!activeCode) {
      return null;
    }

    return this.statesSource().find((state) => state.code === activeCode) ?? null;
  });

  readonly tableStates = computed(() => {
    const selected = new Set(this.selectedCodesSource());
    const states = this.statesSource();

    if (!selected.size) {
      return states;
    }

    return [
      ...states.filter((state) => selected.has(state.code)),
      ...states.filter((state) => !selected.has(state.code)),
    ];
  });

  readonly comparisonStates = computed(() => {
    const selected = new Set(this.selectedCodesSource());
    return this.statesSource().filter((state) => selected.has(state.code));
  });

  setStates(states: readonly StateSummary[]): void {
    this.statesSource.set([...states]);
  }

  activateState(state: StateSummary): void {
    this.selectCode(state.code);
    this.activeCodeSource.set(state.code);
  }

  toggleState(state: StateSummary): void {
    if (this.selectedCodesSource().includes(state.code)) {
      this.unselectCode(state.code);
      return;
    }

    this.selectCode(state.code);
    this.activeCodeSource.set(state.code);
  }

  onSelectionChange(change: StateSelectionChange): void {
    if (change.checked) {
      this.selectCode(change.code);
      this.activeCodeSource.set(change.code);
      return;
    }

    this.unselectCode(change.code);
  }

  replaceSelectedCodes(codes: readonly string[]): void {
    const uniqueCodes = [...new Set(codes)];

    this.selectedCodesSource.set(uniqueCodes);
    this.activeCodeSource.set(uniqueCodes[0] ?? null);
  }

  private selectCode(code: string): void {
    this.selectedCodesSource.update((codes) => (codes.includes(code) ? codes : [...codes, code]));
  }

  private unselectCode(code: string): void {
    const selectedCodes = this.selectedCodesSource().filter(
      (selectedCode) => selectedCode !== code,
    );

    this.selectedCodesSource.set(selectedCodes);

    if (this.activeCodeSource() === code) {
      this.activeCodeSource.set(selectedCodes[0] ?? null);
    }
  }
}
