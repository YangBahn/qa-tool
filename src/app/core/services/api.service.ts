import { Injectable, signal } from '@angular/core';
import { HttpClient, HttpHeaders, HttpResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { LogEntry } from '../models/blast-type.model';

export const API_BASE = '/scpp-contract-management-service';
export const REST_BASE = '';

@Injectable({ providedIn: 'root' })
export class ApiService {
  backendUrl = signal<string>(localStorage.getItem('qa-tool-backend') || '');
  logEntries = signal<LogEntry[]>([]);

  constructor(private http: HttpClient) {}

  setBackendUrl(url: string): void {
    this.backendUrl.set(url);
    localStorage.setItem('qa-tool-backend', url);
  }

  clearLog(): void {
    this.logEntries.set([]);
  }

  log(type: LogEntry['type'], message: string): void {
    this.logEntries.update(entries => [
      ...entries,
      { type, message, timestamp: new Date() },
    ]);
  }

  private resolveUrl(path: string): string {
    const base = this.backendUrl();
    if (base) {
      return base.replace(/\/$/, '') + path;
    }
    return path;
  }

  async apiFetch(
    method: string,
    path: string,
    opts: { headers?: Record<string, string>; body?: unknown; isFormData?: boolean } = {}
  ): Promise<{ data: unknown; headers: Map<string, string | null>; status: number }> {
    const url = this.resolveUrl(path);
    this.log('req', `${method} ${url}`);

    let headers = new HttpHeaders();
    if (opts.headers) {
      for (const [k, v] of Object.entries(opts.headers)) {
        headers = headers.set(k, v);
      }
    }

    const options: Record<string, unknown> = {
      headers,
      observe: 'response' as const,
      responseType: 'text' as const,
    };

    let request$;
    if (method === 'GET') {
      request$ = this.http.get<string>(url, options);
    } else if (method === 'POST') {
      request$ = this.http.post<string>(url, opts.body, options);
    } else if (method === 'PUT') {
      request$ = this.http.put<string>(url, opts.body, options);
    } else if (method === 'DELETE') {
      request$ = this.http.delete<string>(url, options);
    } else {
      throw new Error(`Unsupported method: ${method}`);
    }

    try {
      const resp = await firstValueFrom(request$) as unknown as HttpResponse<string>;
      const headerMap = new Map<string, string | null>();
      const interesting = ['x-has-invalid-rows', 'x-total-row-count', 'x-valid-row-count', 'location'];
      for (const h of interesting) {
        const v = resp.headers.get(h);
        if (v) {
          headerMap.set(h, v);
          this.log('hdr', `  ${h}: ${v}`);
        }
      }

      const text = resp.body || '';
      const contentType = resp.headers.get('content-type') || '';
      let data: unknown;
      if (contentType.includes('application/json')) {
        try {
          data = JSON.parse(text);
        } catch {
          data = text;
        }
        this.log('res', `  ${resp.status} OK (json, ${text.length} chars)`);
      } else {
        data = text;
        this.log('res', `  ${resp.status} OK (${contentType}, ${text.length} chars)`);
      }

      return { data, headers: headerMap, status: resp.status ?? 200 };
    } catch (e: unknown) {
      const err = e as { status?: number; statusText?: string; error?: string; message?: string };
      const errText = err.error || err.message || 'Unknown error';
      const status = err.status || 0;
      this.log('err', `  ${status} ${err.statusText || 'Error'}: ${String(errText).substring(0, 200)}`);
      throw new Error(`HTTP ${status}: ${String(errText).substring(0, 200)}`);
    }
  }
}
