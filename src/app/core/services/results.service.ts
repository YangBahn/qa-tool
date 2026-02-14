import { Injectable, inject, signal } from '@angular/core';
import { ApiService, API_BASE } from './api.service';
import { StateService } from './state.service';
import { todayStr } from './config.service';

export interface OutputRow {
  cells: string[];
  isError: boolean;
}

@Injectable({ providedIn: 'root' })
export class ResultsService {
  private api = inject(ApiService);
  private state = inject(StateService);

  headers = signal<string[]>([]);
  rows = signal<OutputRow[]>([]);
  errorCount = signal<number>(0);
  validCount = signal<number>(0);
  loading = signal<boolean>(false);

  async loadOutput(): Promise<void> {
    const blastSetId = this.state.blastSetId();
    const jobId = this.state.jobId();
    const blastId = this.state.blastId();
    if (!blastSetId || !jobId || !blastId) return;

    this.loading.set(true);
    try {
      const { data } = await this.api.apiFetch('GET',
        `${API_BASE}/v1/blast_sets/${blastSetId}/jobs/${jobId}/blast_outputs/${blastId}`);
      const csv = typeof data === 'string' ? data : JSON.stringify(data);
      this.state.outputCsv.set(csv);
      this.parseCsv(csv);
    } catch (e) {
      this.headers.set([]);
      this.rows.set([]);
    } finally {
      this.loading.set(false);
    }
  }

  private parseCsv(csv: string): void {
    const lines = csv.trim().split('\n');
    if (lines.length === 0) {
      this.headers.set([]);
      this.rows.set([]);
      return;
    }

    this.headers.set(this.parseCsvLine(lines[0]));
    let errors = 0;
    let valid = 0;
    const rows: OutputRow[] = [];

    for (let i = 1; i < lines.length; i++) {
      if (!lines[i].trim()) continue;
      const cells = this.parseCsvLine(lines[i]);
      const rowStr = lines[i].toLowerCase();
      const isError = rowStr.includes('invalid') || rowStr.includes('error') || rowStr.includes('fail');
      if (isError) errors++;
      else valid++;
      rows.push({ cells, isError });
    }

    this.rows.set(rows);
    this.errorCount.set(errors);
    this.validCount.set(valid);
  }

  private parseCsvLine(line: string): string[] {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        result.push(current);
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current);
    return result;
  }

  downloadOutput(): void {
    const csv = this.state.outputCsv();
    if (!csv) {
      const blastSetId = this.state.blastSetId();
      const jobId = this.state.jobId();
      const blastId = this.state.blastId();
      if (blastSetId && jobId && blastId) {
        window.open(`${API_BASE}/v1/blast_sets/${blastSetId}/jobs/${jobId}/blast_outputs/${blastId}`, '_blank');
      }
      return;
    }
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `output_${todayStr()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
