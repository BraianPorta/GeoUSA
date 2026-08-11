import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-transform-polygon',
  imports: [],
  templateUrl: './transform-polygon.html',
})
export class TransformPolygon {
  @Input() active = false;
  @Output() toggled = new EventEmitter<boolean>();

  toggle(): void {
    this.toggled.emit(!this.active);
  }
}
