import { Component, inject, computed, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { StateService } from '../../core/services/state.service';
import { ExplorerService } from '../../core/services/explorer.service';
import { UuidResolvePipe } from '../../shared/pipes/uuid-resolve.pipe';
import { Contract } from '../../core/models/contract.model';

@Component({
  selector: 'app-contracts-tab',
  standalone: true,
  imports: [FormsModule, MatTableModule, MatCheckboxModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatProgressSpinnerModule, UuidResolvePipe],
  template: `
    <div class="controls">
      <input type="text" placeholder="Filter by contract #..." [ngModel]="filter" (ngModelChange)="filter = $event" class="filter-input">
      <button mat-stroked-button (click)="load()">Load</button>
      <span class="count">{{ filtered().length }} contracts</span>
    </div>
    @if (loading) {
      <div class="empty"><mat-spinner diameter="20"></mat-spinner> Loading...</div>
    } @else if (filtered().length === 0) {
      <div class="empty">{{ state.contracts().length === 0 ? 'Select a division and click Load' : 'No contracts match filter' }}</div>
    } @else {
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th class="check-col"><input type="checkbox" (change)="toggleAll($any($event.target).checked)"></th>
              <th>Sunrise #</th>
              <th>Contract #</th>
              <th>Level</th>
              <th>Division</th>
            </tr>
          </thead>
          <tbody>
            @for (c of filtered(); track contractKey(c)) {
              <tr [class.selected]="isSelected(c)" (click)="select(c)">
                <td class="check-col"><input type="checkbox" [checked]="isChecked(c)" (click)="$event.stopPropagation()" (change)="toggleCheck(c, $any($event.target).checked)"></td>
                <td class="mono"><a (click)="$event.stopPropagation(); navAssignments.emit(navId(c))">{{ c.sunriseContractNumber || c.contractNumber || c.id }}</a></td>
                <td class="mono">{{ c.contractNumber }}</td>
                <td>{{ c.contractLevelCode | uuidResolve:'contractLevel' }}</td>
                <td>{{ c.divisionCode || state.division() }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styles: [`
    .controls { display: flex; align-items: center; gap: 6px; padding: 4px 0; }
    .filter-input { font-size: 11px; padding: 4px 8px; border: 1px solid #d0d7de; border-radius: 4px; width: 140px; }
    .count { font-size: 11px; color: #656d76; }
    .empty { padding: 20px; text-align: center; color: #656d76; display: flex; align-items: center; justify-content: center; gap: 8px; }
    .table-scroll { overflow: auto; flex: 1; }
    .data-table { width: 100%; border-collapse: collapse; font-size: 12px; }
    .data-table th { position: sticky; top: 0; background: #f6f8fa; border-bottom: 1px solid #d0d7de; padding: 4px 8px; text-align: left; font-weight: 600; font-size: 11px; }
    .data-table td { padding: 3px 8px; border-bottom: 1px solid #eaeef2; }
    .data-table tr:hover { background: #f6f8fa; cursor: pointer; }
    .data-table tr.selected { background: #ddf4ff; }
    .check-col { width: 25px; }
    .mono { font-family: 'SF Mono', monospace; font-size: 11px; }
    a { color: #0969da; cursor: pointer; text-decoration: none; }
    a:hover { text-decoration: underline; }
  `],
})
export class ContractsTabComponent {
  state = inject(StateService);
  private explorer = inject(ExplorerService);

  navAssignments = output<string>();

  filter = '';
  loading = false;
  error = '';

  filtered = computed(() => {
    const f = this.filter.toLowerCase();
    return this.state.contracts().filter(c => {
      const num = String(c.contractNumber || c.number || c.id || '');
      return !f || num.includes(f);
    });
  });

  contractKey(c: Contract): string { return this.explorer.contractKey(c); }

  navId(c: Contract): string {
    return String(c.contractHeaderRecordId || c.sunriseContractNumber || c.contractNumber || c.id || '');
  }

  isSelected(c: Contract): boolean {
    const sel = this.state.selectedContract();
    if (!sel) return false;
    return String(sel.contractHeaderRecordId || sel.id) === String(c.contractHeaderRecordId || c.id);
  }

  isChecked(c: Contract): boolean {
    return this.state.checkedContracts().has(this.explorer.contractKey(c));
  }

  select(c: Contract): void {
    this.state.selectedContract.set(c);
    this.state.itemsContractId.set(this.navId(c));
    this.state.assignContractId.set(this.navId(c));
  }

  toggleCheck(c: Contract, checked: boolean): void {
    this.state.toggleInSet(this.state.checkedContracts, this.explorer.contractKey(c), checked);
  }

  toggleAll(checked: boolean): void {
    if (checked) {
      const keys = new Set(this.state.contracts().map(c => this.explorer.contractKey(c)));
      this.state.checkedContracts.set(keys);
    } else {
      this.state.clearSet(this.state.checkedContracts);
    }
  }

  async load(): Promise<void> {
    this.loading = true;
    this.error = '';
    try {
      await this.explorer.loadContracts();
    } catch (e: unknown) {
      this.error = (e as Error).message;
    } finally {
      this.loading = false;
    }
  }
}
