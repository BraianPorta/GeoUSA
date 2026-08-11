import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { MapLayerId, MapLayersService } from '../../map/services/map-layers.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-layers',
  imports: [],
  templateUrl: './layers.html',
  styleUrl: './layers.css',
})
export class Layers {
  private readonly mapLayers = inject(MapLayersService);

  readonly layerVisibility = this.mapLayers.layerVisibility;
  readonly layerRows = this.mapLayers.layerRows;

  toggleLayer(layerId: MapLayerId, visible: boolean): void {
    this.mapLayers.toggleLayer(layerId, visible);
  }

  toggleLayerSelection(layerId: MapLayerId): void {
    this.toggleLayer(layerId, !this.layerVisibility()[layerId]);
  }
}
