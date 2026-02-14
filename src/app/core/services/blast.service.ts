import { Injectable, inject } from '@angular/core';
import { ApiService, API_BASE } from './api.service';
import { StateService } from './state.service';
import { ConfigService, todayStr } from './config.service';
import { CsvBuilderService } from './csv-builder.service';
import { ResultsService } from './results.service';

@Injectable({ providedIn: 'root' })
export class BlastService {
  private api = inject(ApiService);
  private state = inject(StateService);
  private config = inject(ConfigService);
  private csvBuilder = inject(CsvBuilderService);
  private results = inject(ResultsService);

  private pollTimer: ReturnType<typeof setInterval> | null = null;

  async submitCsv(): Promise<void> {
    if (this.state.csvRows().length === 0) throw new Error('Add rows first');

    const cfg = this.config.activeBlastType;
    this.api.clearLog();

    // Step 1: Create blast set
    this.api.log('req', '--- Step 1: Create Blast Set ---');
    const setBody = {
      name: `${cfg.blastSetNamePrefix}-${todayStr()}-${Date.now().toString(36)}`,
      description: 'Created by QA tool',
    };
    const { data: setData } = await this.api.apiFetch('POST', `${API_BASE}/v1/blast_sets`, {
      headers: {
        'Content-Type': 'application/json',
        requestId: crypto.randomUUID(),
        principal: 'qa-tool',
      },
      body: JSON.stringify(setBody),
    });
    const sd = setData as Record<string, string>;
    const blastSetId = sd['id'] || sd['recordId'] || sd['blastSetId'];
    this.state.blastSetId.set(blastSetId);
    this.api.log('res', `  Blast Set ID: ${blastSetId}`);

    // Step 2: Upload CSV as multipart
    this.api.log('req', '--- Step 2: Upload CSV ---');
    const csvString = this.csvBuilder.buildCsvString();
    const csvBlob = new Blob([csvString], { type: 'text/csv' });
    const formData = new FormData();
    formData.append('blastSetId', blastSetId);
    if (cfg.templateId) {
      formData.append('templateId', cfg.templateId);
    }
    formData.append('templateType', cfg.templateType);
    formData.append('data', csvBlob, `${cfg.csvFileName}.csv`);

    const { data: blastData, headers: blastHeaders } = await this.api.apiFetch('POST', `${API_BASE}/v1/blasts`, {
      body: formData,
    });
    const bd = blastData as Record<string, string> | string;
    const blastId = typeof bd === 'string' ? bd.replace(/"/g, '') : (bd['recordId'] || bd['id'] || bd['blastId']);
    this.state.blastId.set(blastId);

    // Upload stats from headers
    const totalRows = blastHeaders.get('x-total-row-count');
    const validRows = blastHeaders.get('x-valid-row-count');
    const hasInvalid = blastHeaders.get('x-has-invalid-rows');
    const stats: string[] = [];
    if (totalRows) stats.push(`Total: ${totalRows}`);
    if (validRows) stats.push(`Valid: ${validRows}`);
    if (hasInvalid) stats.push(`Has Invalid: ${hasInvalid}`);
    this.state.uploadStats.set(stats.join(' | '));
  }

  async runJob(mode: 'dry' | 'wet'): Promise<void> {
    const blastSetId = this.state.blastSetId();
    if (!blastSetId) throw new Error('Submit a CSV first');

    this.api.log('req', `--- Step 3: Run ${mode.toUpperCase()} ---`);
    const jobBody = { executionMode: mode, schedule: 'NOW' };
    const { data: jobData } = await this.api.apiFetch('POST', `${API_BASE}/v1/blast_sets/${blastSetId}/jobs`, {
      headers: {
        'Content-Type': 'application/json',
        requestId: crypto.randomUUID(),
        principal: 'qa-tool',
      },
      body: JSON.stringify(jobBody),
    });
    const jd = jobData as Record<string, string>;
    const jobId = jd['blastSetInstanceId'] || jd['id'] || jd['recordId'];
    this.state.jobId.set(jobId);
    this.state.jobStatus.set('scheduled');

    this.startPolling();
  }

  private startPolling(): void {
    this.stopPolling();
    this.pollTimer = setInterval(() => this.pollJobStatus(), 3000);
    this.pollJobStatus();
  }

  stopPolling(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  private async pollJobStatus(): Promise<void> {
    const blastSetId = this.state.blastSetId();
    const jobId = this.state.jobId();
    if (!blastSetId || !jobId) return;

    try {
      const traceId = 'qa-poll-' + Date.now();
      const { data } = await this.api.apiFetch('GET',
        `${API_BASE}/v1/blast_sets/jobs?traceId=${traceId}&page=1&perPage=50&blastSetId=${blastSetId}`);
      const d = data as Record<string, unknown>;
      const jobs = (d['content'] || d['items'] || d || []) as Record<string, string>[];
      const arr = Array.isArray(jobs) ? jobs : [];
      const job = arr.find(j => (j['recordId'] || j['id']) === jobId);

      if (job) {
        const status = job['status'] || 'unknown';
        this.state.jobStatus.set(status);

        if (['success', 'failed', 'partial_success', 'cancelled'].includes(status)) {
          this.stopPolling();
          this.api.log('res', `Job ${jobId} completed: ${status}`);
          this.results.loadOutput();
        }
      }
    } catch {
      // Silently ignore poll errors
    }
  }
}
