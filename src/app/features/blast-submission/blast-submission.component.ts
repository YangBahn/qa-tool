import { Component, inject, computed } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatSnackBar } from '@angular/material/snack-bar';
import { StateService } from '../../core/services/state.service';
import { BlastService } from '../../core/services/blast.service';
import { ApiLogComponent } from '../../shared/components/api-log.component';

@Component({
  selector: 'app-blast-submission',
  standalone: true,
  imports: [MatButtonModule, MatChipsModule, ApiLogComponent],
  template: `
    <div class="section-header">
      <span>3. Blast Submission</span>
    </div>
    <div class="button-bar">
      <button mat-flat-button color="primary" [disabled]="submitting || state.csvRows().length === 0" (click)="submit()">
        {{ submitting ? 'Submitting...' : 'Submit CSV' }}
      </button>
      <button mat-stroked-button [disabled]="runningDry || !state.blastSetId()" (click)="runDry()">
        {{ runningDry ? 'DRY...' : 'Run DRY' }}
      </button>
      <button mat-stroked-button color="warn" [disabled]="runningWet || !state.blastSetId()" (click)="runWet()">
        {{ runningWet ? 'WET...' : 'Run WET' }}
      </button>
    </div>
    <div class="id-bar">
      <div class="id-item">
        <span class="id-label">Blast Set:</span>
        <span class="id-value mono">{{ state.blastSetId() || '—' }}</span>
      </div>
      <div class="id-item">
        <span class="id-label">Blast:</span>
        <span class="id-value mono">{{ state.blastId() || '—' }}</span>
      </div>
      <div class="id-item">
        <span class="id-label">Job:</span>
        <span class="id-value mono">{{ state.jobId() || '—' }}</span>
      </div>
      <div class="id-item">
        <span class="id-label">Status:</span>
        <mat-chip-set>
          <mat-chip [class]="'status-' + (state.jobStatus() || 'none')">{{ state.jobStatus() || '—' }}</mat-chip>
        </mat-chip-set>
      </div>
      @if (state.uploadStats()) {
        <div class="id-item">
          <span class="id-label">Upload:</span>
          <span class="id-value">{{ state.uploadStats() }}</span>
        </div>
      }
    </div>
    <div class="log-container">
      <app-api-log />
    </div>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; height: 100%; }
    .section-header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 6px 10px; background: #f6f8fa; border-bottom: 1px solid #d0d7de;
      font-weight: 600; font-size: 13px;
    }
    .button-bar { display: flex; gap: 8px; padding: 8px 10px; border-bottom: 1px solid #eaeef2; }
    .id-bar { display: flex; flex-wrap: wrap; gap: 8px; padding: 6px 10px; border-bottom: 1px solid #eaeef2; font-size: 11px; }
    .id-item { display: flex; align-items: center; gap: 4px; }
    .id-label { color: #656d76; font-weight: 600; }
    .id-value { color: #1f2328; }
    .mono { font-family: 'SF Mono', monospace; font-size: 10px; }
    .log-container { flex: 1; overflow: hidden; }
    app-api-log { display: block; height: 100%; }
    .status-success { --mdc-chip-label-text-color: #1a7f37; }
    .status-failed { --mdc-chip-label-text-color: #cf222e; }
    .status-in_progress { --mdc-chip-label-text-color: #0969da; }
    .status-scheduled { --mdc-chip-label-text-color: #656d76; }
  `],
})
export class BlastSubmissionComponent {
  state = inject(StateService);
  private blast = inject(BlastService);
  private snackBar = inject(MatSnackBar);

  submitting = false;
  runningDry = false;
  runningWet = false;

  async submit(): Promise<void> {
    this.submitting = true;
    try {
      await this.blast.submitCsv();
      this.snackBar.open('CSV uploaded successfully', '', { duration: 3000 });
    } catch (e: unknown) {
      this.snackBar.open('Submission failed: ' + (e as Error).message, '', { duration: 5000 });
    } finally {
      this.submitting = false;
    }
  }

  async runDry(): Promise<void> {
    this.runningDry = true;
    try {
      await this.blast.runJob('dry');
      this.snackBar.open('DRY job scheduled', '', { duration: 3000 });
    } catch (e: unknown) {
      this.snackBar.open('DRY failed: ' + (e as Error).message, '', { duration: 5000 });
    } finally {
      this.runningDry = false;
    }
  }

  async runWet(): Promise<void> {
    this.runningWet = true;
    try {
      await this.blast.runJob('wet');
      this.snackBar.open('WET job scheduled', '', { duration: 3000 });
    } catch (e: unknown) {
      this.snackBar.open('WET failed: ' + (e as Error).message, '', { duration: 5000 });
    } finally {
      this.runningWet = false;
    }
  }
}
