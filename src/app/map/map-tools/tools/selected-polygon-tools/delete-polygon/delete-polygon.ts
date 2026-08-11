import { ChangeDetectionStrategy, Component, EventEmitter, Output, inject } from '@angular/core';

import { MapToolContextService } from '../../../services/map-tool-context.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-delete-polygon',
  imports: [],
  templateUrl: './delete-polygon.html',
})
export class DeletePolygon {
  @Output() deleted = new EventEmitter<void>();

  private readonly context = inject(MapToolContextService);

  clear(): void {
    this.context.clearSelectedPolygon();
    this.deleted.emit();
  }
}
