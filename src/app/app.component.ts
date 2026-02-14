import { Component, inject, computed } from '@angular/core';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { ConfigService } from './core/services/config.service';
import { ApiService } from './core/services/api.service';
import { BlastTypeKey } from './core/models/blast-type.model';
import { DataExplorerComponent } from './features/data-explorer/data-explorer.component';
import { CsvBuilderComponent } from './features/csv-builder/csv-builder.component';
import { BlastSubmissionComponent } from './features/blast-submission/blast-submission.component';
import { ResultsViewerComponent } from './features/results-viewer/results-viewer.component';
import { SettingsDialogComponent } from './shared/components/settings-dialog.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    MatSelectModule, MatButtonModule, MatIconModule,
    DataExplorerComponent, CsvBuilderComponent,
    BlastSubmissionComponent, ResultsViewerComponent,
  ],
  template: `
    <div class="app-header">
      <h1>QA Tool &mdash; {{ config.activeBlastType.label }}</h1>
      <div class="header-actions">
        <select [value]="config.activeBlastTypeKey()" (change)="onBlastTypeChange($any($event.target).value)" class="blast-select">
          @for (key of config.blastTypeKeys; track key) {
            <option [value]="key">{{ config.BLAST_TYPES[key].label }}</option>
          }
        </select>
        <span class="divider">|</span>
        <button mat-icon-button (click)="openSettings()" title="Settings">
          <mat-icon>settings</mat-icon>
        </button>
        <span class="divider">|</span>
        <span class="backend-url">{{ backendDisplay() }}</span>
      </div>
    </div>
    <div class="main-grid">
      <div class="section">
        <app-data-explorer />
      </div>
      <div class="section">
        <app-csv-builder />
      </div>
      <div class="section">
        <app-blast-submission />
      </div>
      <div class="section">
        <app-results-viewer />
      </div>
    </div>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; height: 100vh; overflow: hidden; }
    .app-header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 6px 12px; background: #24292f; color: white;
      flex-shrink: 0;
    }
    .app-header h1 { font-size: 14px; margin: 0; font-weight: 600; }
    .header-actions { display: flex; align-items: center; gap: 8px; }
    .blast-select { font-size: 11px; padding: 2px 4px; background: #2d333b; color: #e6edf3; border: 1px solid #444c56; border-radius: 4px; }
    .divider { color: #484f58; }
    .backend-url { font-size: 11px; color: #8b949e; max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    button[mat-icon-button] { color: #e6edf3; width: 28px; height: 28px; line-height: 28px; }
    button[mat-icon-button] mat-icon { font-size: 18px; width: 18px; height: 18px; }

    .main-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      grid-template-rows: 1fr 1fr;
      flex: 1;
      overflow: hidden;
      gap: 1px;
      background: #d0d7de;
    }
    .section {
      background: white;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }
  `],
})
export class AppComponent {
  config = inject(ConfigService);
  private api = inject(ApiService);
  private dialog = inject(MatDialog);

  backendDisplay = computed(() => {
    const url = this.api.backendUrl();
    return url || '(same-origin)';
  });

  onBlastTypeChange(key: string): void {
    this.config.setActiveBlastType(key as BlastTypeKey);
  }

  openSettings(): void {
    this.dialog.open(SettingsDialogComponent, { width: '450px' });
  }
}
