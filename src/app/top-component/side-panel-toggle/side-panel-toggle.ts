import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-side-panel-toggle',
  templateUrl: './side-panel-toggle.html',
  styleUrl: './side-panel-toggle.css',
})
export class SidePanelToggle {
  @Input() active = true;
  @Output() toggled = new EventEmitter<void>();
}
