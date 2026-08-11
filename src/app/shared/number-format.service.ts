import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class NumberFormatService {
  private readonly numberFormatter = new Intl.NumberFormat('en-US');

  format(value: number): string {
    return this.numberFormatter.format(value);
  }
}
