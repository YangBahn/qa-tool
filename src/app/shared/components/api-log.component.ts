import { Component, inject, ElementRef, viewChild, effect } from '@angular/core';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-api-log',
  standalone: true,
  template: `
    <div class="api-log" #logContainer>
      @for (entry of api.logEntries(); track entry.timestamp) {
        <span [class]="entry.type">{{ entry.message }}</span>
      }
    </div>
  `,
  styles: [`
    .api-log {
      font-family: 'SF Mono', 'Cascadia Code', 'Consolas', monospace;
      font-size: 11px;
      line-height: 1.5;
      background: #0d1117;
      color: #c9d1d9;
      padding: 8px;
      overflow: auto;
      height: 100%;
      white-space: pre-wrap;
      word-break: break-all;
    }
    .api-log span { display: block; }
    .req { color: #58a6ff; }
    .res { color: #3fb950; }
    .hdr { color: #d2a8ff; }
    .err { color: #f85149; }
  `],
})
export class ApiLogComponent {
  api = inject(ApiService);
  private logContainer = viewChild<ElementRef>('logContainer');

  constructor() {
    effect(() => {
      this.api.logEntries();
      const el = this.logContainer()?.nativeElement;
      if (el) {
        setTimeout(() => el.scrollTop = el.scrollHeight);
      }
    });
  }
}
