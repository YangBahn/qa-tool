import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ResultsService } from '../../core/services/results.service';
import { StateService } from '../../core/services/state.service';

@Component({
  selector: 'app-results-viewer',
  standalone: true,
  imports: [MatButtonModule, MatProgressSpinnerModule],
  template: `
    <div class="section-header">
      <span>4. Results</span>
      <div class="header-controls">
        <button mat-stroked-button class="btn-sm" [disabled]="!state.blastId()" (click)="loadOutput()">Load Output</button>
        <button mat-stroked-button class="btn-sm" [disabled]="!state.outputCsv()" (click)="download()">Download</button>
      </div>
    </div>
    @if (results.loading()) {
      <div class="empty"><mat-spinner diameter="20"></mat-spinner> Loading output...</div>
    } @else if (results.rows().length === 0) {
      <div class="empty">{{ state.blastId() ? 'Click Load Output to view results' : 'Submit and run a blast first' }}</div>
    } @else {
      <div class="summary">
        Total: {{ results.rows().length }} rows | Valid: {{ results.validCount() }} | Errors: {{ results.errorCount() }}
      </div>
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              @for (h of results.headers(); track h) {
                <th>{{ h }}</th>
              }
            </tr>
          </thead>
          <tbody>
            @for (row of results.rows(); track $index) {
              <tr [class.error-row]="row.isError">
                @for (cell of row.cells; track $index) {
                  <td>{{ cell }}</td>
                }
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styles: [`
    :host { display: flex; flex-direction: column; height: 100%; }
    .section-header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 6px 10px; background: #f6f8fa; border-bottom: 1px solid #d0d7de;
      font-weight: 600; font-size: 13px;
    }
    .header-controls { display: flex; gap: 4px; }
    .btn-sm { font-size: 11px !important; padding: 2px 8px !important; min-height: 24px !important; }
    .summary { padding: 6px 10px; font-size: 11px; color: #656d76; border-bottom: 1px solid #eaeef2; }
    .empty { padding: 20px; text-align: center; color: #656d76; display: flex; align-items: center; justify-content: center; gap: 8px; }
    .table-scroll { overflow: auto; flex: 1; }
    .data-table { width: 100%; border-collapse: collapse; font-size: 11px; }
    .data-table th { position: sticky; top: 0; background: #f6f8fa; border-bottom: 1px solid #d0d7de; padding: 4px 8px; text-align: left; font-weight: 600; font-size: 10px; white-space: nowrap; }
    .data-table td { padding: 3px 8px; border-bottom: 1px solid #eaeef2; font-family: 'SF Mono', monospace; font-size: 10px; }
    .error-row { background: #ffebe9 !important; }
    .error-row:hover { background: #ffd7d5 !important; }
  `],
})
export class ResultsViewerComponent {
  results = inject(ResultsService);
  state = inject(StateService);

  loadOutput(): void {
    this.results.loadOutput();
  }

  download(): void {
    this.results.downloadOutput();
  }
}
