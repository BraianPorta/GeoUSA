import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-holed-joined-by-polygon',
  imports: [],
  templateUrl: './holed-joined-by-polygon.html',
})
export class HoledJoinedByPolygon {
  @Input() active = false;
  @Output() toggled = new EventEmitter<boolean>();

  toggle(): void {
    this.toggled.emit(!this.active);
  }
}
