import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core';

export type ComparisonErrorPosition = {
  left: number;
  top: number;
  above: boolean;
};

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-comparison-error',
  templateUrl: './comparison-error.html',
  styleUrl: './comparison-error.css',
})
export class ComparisonError {
  @Input({ required: true })
  position!: ComparisonErrorPosition;

  @Output()
  readonly closed = new EventEmitter<void>();

  close(): void {
    this.closed.emit();
  }
}