import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class MapSelectionService {
  readonly selectedGeometryAreaSqM = signal<number | null>(null);

  setSelectedGeometryArea(areaSqM: number | null): void {
    this.selectedGeometryAreaSqM.set(areaSqM);
  }
}
