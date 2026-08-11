import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-search',
  templateUrl: './search.html',
  styleUrl: './search.css',
})
export class Search {
  @Input() searchTerm = '';

  @Output() searchFocused = new EventEmitter<void>();
  @Output() searchInput = new EventEmitter<string>();

  onSearchInput(value: string): void {
    this.searchInput.emit(value);
  }
}
