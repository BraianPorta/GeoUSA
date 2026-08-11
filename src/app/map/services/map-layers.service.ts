import { Injectable, signal } from '@angular/core';

export type MapLayerId = string;

export type MapLayerVisibility = Record<MapLayerId, boolean>;

export type MapLayerRow = {
  id: MapLayerId;
  label: string;
};

@Injectable({ providedIn: 'root' })
export class MapLayersService {
  readonly layerVisibility = signal<MapLayerVisibility>({
    states: true,
    draw: true,
    lines: true,
  });

  readonly layerRows = signal<MapLayerRow[]>([
    { id: 'states', label: 'States Layer' },
    { id: 'draw', label: 'Drawn Geometry Layer' },
  ]);

  toggleLayer(layerId: MapLayerId, visible: boolean): void {
    this.layerVisibility.update((visibility) => ({
      ...visibility,
      [layerId]: visible,
    }));
  }

  registerLayer(layer: MapLayerRow, visible = true): void {
    this.layerRows.update((rows) => {
      if (rows.some((row) => row.id === layer.id)) {
        return rows.map((row) => (row.id === layer.id ? layer : row));
      }

      return [...rows, layer];
    });
    this.toggleLayer(layer.id, visible);
  }
}
