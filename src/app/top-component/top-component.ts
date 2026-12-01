import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  Output,
  computed,
  inject,
  signal,
} from '@angular/core';

import { StateSummary } from '../shared/state.model';
import { StateSelectionStore } from '../shared/state-selection.store';
import { Search } from './search/search';
import { SidePanelToggle } from './side-panel-toggle/side-panel-toggle';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-top-component',
  imports: [SidePanelToggle, Search],
  templateUrl: './top-component.html',
  styleUrl: './top-component.css',
})
export class TopComponent {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly stateSelectionStore = inject(StateSelectionStore);

  @Input() sidePanelOpen = true;
  @Output() sidePanelToggle = new EventEmitter<void>();
  @Output() searchStarted = new EventEmitter<void>();

  readonly searchTerm = signal('');
  readonly searchOpen = signal(false);
  readonly searchResults = computed(() => {
    const term = this.normalizeName(this.searchTerm());
    const states = this.stateSelectionStore.states();

    if (!term) {
      return states.slice(0, 8);
    }

    return states
      .filter((state) => this.normalizeName(`${state.name} ${state.code}`).includes(term))
      .slice(0, 8);
  });

  onSearchInput(value: string): void {
    this.searchTerm.set(value);
    this.searchOpen.set(true);
  }

  openSearch(): void {
    this.searchOpen.set(true);
    this.searchStarted.emit();
  }

  onSidePanelToggle(): void {
    this.searchOpen.set(false);
    this.sidePanelToggle.emit();
  }

  selectFromSearch(state: StateSummary): void {
    this.searchTerm.set(state.name);
    this.searchOpen.set(false);
    this.searchStarted.emit();
    this.stateSelectionStore.activateState(state);
  }

  @HostListener('document:mousedown', ['$event'])
  closeSearchWhenClickingOutside(event: MouseEvent): void {
    const target = event.target;

    if (target instanceof Node && this.host.nativeElement.contains(target)) {
      return;
    }

    this.searchOpen.set(false);
  }

  private normalizeName(name: string): string {
    return name.trim().toLowerCase();
  }
}
