import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-polygon-cut-by-line',
  imports: [],
  templateUrl: './polygon-cut-by-line.html',
})
export class PolygonCutByLine {
  @Input() active = false;
  @Output() toggled = new EventEmitter<boolean>();

  toggle(): void {
    this.toggled.emit(!this.active);
  }
}
