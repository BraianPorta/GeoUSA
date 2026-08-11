import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  ViewChild,
} from '@angular/core';

import { StateSelectionChange, StateSummary } from '../../../shared/state.model';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-state-list',
  imports: [],
  templateUrl: './state-list.html',
  styleUrl: './state-list.css',
})
export class StateList implements AfterViewInit, OnChanges, OnDestroy {
  @ViewChild('stateList') private readonly stateList?: ElementRef<HTMLElement>;
  @ViewChild('tableHead') private readonly tableHead?: ElementRef<HTMLElement>;
  @ViewChild('tableBody') private readonly tableBody?: ElementRef<HTMLElement>;
  @ViewChild('paginator') private readonly paginator?: ElementRef<HTMLElement>;

  @Input({ required: true }) states: readonly StateSummary[] = [];
  @Input() activeCode: string | null | undefined;
  @Input() selectedCodes: readonly string[] = [];

  @Output() activateState = new EventEmitter<StateSummary>();
  @Output() detailState = new EventEmitter<StateSummary>();
  @Output() selectionChange = new EventEmitter<StateSelectionChange>();

  pageIndex = 0;
  pageSize = 1;

  private resizeObserver?: ResizeObserver;

  constructor(private readonly changeDetector: ChangeDetectorRef) {}

  ngOnChanges(): void {
    this.clampPage();
    queueMicrotask(() => this.recalculatePageSize());
  }

  ngAfterViewInit(): void {
    if (typeof ResizeObserver === 'function' && this.stateList?.nativeElement) {
      this.resizeObserver = new ResizeObserver(() => this.recalculatePageSize());
      this.resizeObserver.observe(this.stateList.nativeElement);
    }

    this.schedulePageSizeRecalculation();
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.states.length / this.pageSize));
  }

  get firstVisibleItem(): number {
    return this.states.length ? this.pageIndex * this.pageSize + 1 : 0;
  }

  get lastVisibleItem(): number {
    return Math.min((this.pageIndex + 1) * this.pageSize, this.states.length);
  }

  get paginatedStates(): StateSummary[] {
    const start = this.pageIndex * this.pageSize;
    return this.states.slice(start, start + this.pageSize);
  }

  isChecked(code: string): boolean {
    return this.selectedCodes.includes(code);
  }

  onChecked(code: string, checked: boolean): void {
    this.selectionChange.emit({ code, checked });
  }

  toggleStateSelection(state: StateSummary): void {
    const checked = !this.isChecked(state.code);
    this.selectionChange.emit({ code: state.code, checked });

    if (checked) {
      this.activateState.emit(state);
    }
  }

  firstPage(): void {
    this.pageIndex = 0;
  }

  previousPage(): void {
    this.pageIndex = Math.max(0, this.pageIndex - 1);
  }

  nextPage(): void {
    this.pageIndex = Math.min(this.totalPages - 1, this.pageIndex + 1);
  }

  lastPage(): void {
    this.pageIndex = this.totalPages - 1;
  }

  private clampPage(): void {
    this.pageIndex = Math.min(this.pageIndex, this.totalPages - 1);
  }

  private recalculatePageSize(): void {
    const containerHeight = this.stateList?.nativeElement.clientHeight ?? 0;
    const headerHeight = this.tableHead?.nativeElement.offsetHeight ?? 38;
    const footerHeight = this.paginator?.nativeElement.offsetHeight ?? 48;
    const firstRow = this.tableBody?.nativeElement.querySelector('tr');
    const rowHeight = firstRow?.getBoundingClientRect().height || 44;
    const availableRowsHeight = containerHeight - headerHeight - footerHeight;
    const nextPageSize = Math.max(1, Math.floor(availableRowsHeight / rowHeight));

    if (nextPageSize !== this.pageSize) {
      this.pageSize = nextPageSize;
      this.clampPage();
      this.changeDetector.detectChanges();
    }
  }

  private schedulePageSizeRecalculation(): void {
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => this.recalculatePageSize());
      return;
    }

    queueMicrotask(() => this.recalculatePageSize());
  }
}
