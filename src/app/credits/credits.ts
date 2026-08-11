import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-credits',
  templateUrl: './credits.html',
  styleUrl: './credits.css',
})
export class Credits {}
