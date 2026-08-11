import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-insert-geojson',
  imports: [],
  templateUrl: './insert-geojson.html',
})
export class InsertGeojson {
  @Input() active = false;
  @Output() toggled = new EventEmitter<boolean>();

  toggle(): void {
    this.toggled.emit(!this.active);
  }
}
