import { Component, inject, computed, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { StateService } from '../../core/services/state.service';
import { ExplorerService, CustomerTreeGroup } from '../../core/services/explorer.service';
import { UuidResolvePipe } from '../../shared/pipes/uuid-resolve.pipe';
import { Customer } from '../../core/models/contract.model';

@Component({
  selector: 'app-customers-tab',
  standalone: true,
  imports: [FormsModule, MatButtonModule, MatSelectModule, MatProgressSpinnerModule, UuidResolvePipe],
  template: `
    <div class="controls">
      <input type="text" placeholder="Filter master #..." [ngModel]="filter" (ngModelChange)="filter = $event" class="filter-input">
      <button mat-stroked-button (click)="load()">Load</button>
      <select [value]="state.customerPage()" (change)="onPageChange($any($event.target).value)" class="page-select">
        @for (p of pages(); track p) {
          <option [value]="p">Pg {{ p }}</option>
        }
      </select>
      <span class="count">{{ filteredCustomers().length }} customers</span>
    </div>
    @if (loading) {
      <div class="empty"><mat-spinner diameter="20"></mat-spinner> Loading...</div>
    } @else if (filteredCustomers().length === 0) {
      <div class="empty">{{ state.customers().length === 0 ? 'Select a division and click Load' : 'No customers match filter' }}</div>
    } @else {
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th class="check-col"><input type="checkbox" (change)="toggleAll($any($event.target).checked)"></th>
              <th>Customer</th>
              <th>Bill To</th>
              <th>Ship To</th>
              <th>Division</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            @for (row of treeRows(); track row.key) {
              @if (row.visible) {
                <tr [class]="'tree-level-' + row.level + (row.selected ? ' selected' : '')"
                    (click)="selectCustomer(row.customer)">
                  <td class="check-col">
                    @if (row.level === 0) {
                      <input type="checkbox" [checked]="isChecked(row.customer)" (click)="$event.stopPropagation()" (change)="toggleMasterCheck(row.masterNum, $any($event.target).checked)">
                    } @else {
                      <input type="checkbox" [checked]="isChecked(row.customer)" (click)="$event.stopPropagation()" (change)="toggleCheck(row.customer, $any($event.target).checked)">
                    }
                  </td>
                  <td class="mono">
                    @if (row.hasChildren) {
                      <span class="tree-toggle" (click)="$event.stopPropagation(); toggleExpand(row)">{{ row.expanded ? '\u25BE' : '\u25B8' }}</span>
                    }
                    @if (row.level === 0) {
                      <a (click)="$event.stopPropagation(); navAssignmentsByCustomer.emit({master: row.masterNum, div: row.div})">
                        <strong>{{ row.masterNum }}</strong>
                      </a>
                    } @else {
                      {{ row.masterNum }}
                    }
                  </td>
                  <td>
                    @if (row.billTo) {
                      <a (click)="$event.stopPropagation(); navAssignmentsByCustomer.emit({master: row.masterNum, billTo: row.billTo, div: row.div})">{{ row.billTo }}</a>
                    }
                    @if (row.level === 0 && row.btCount > 0) {
                      <span class="sub-count">{{ row.btCount }} billTo</span>
                    }
                  </td>
                  <td>
                    @if (row.shipTo) {
                      <a (click)="$event.stopPropagation(); navAssignmentsByCustomer.emit({master: row.masterNum, billTo: row.billTo, shipTo: row.shipTo, div: row.div})">{{ row.shipTo }}</a>
                    }
                    @if (row.level === 0 && row.stCount > 0) {
                      <span class="sub-count">{{ row.stCount }} shipTo</span>
                    }
                  </td>
                  <td>{{ row.div }}</td>
                  <td>{{ row.customer.status || row.customer.customerStatusCode || row.customer.customerStatus | uuidResolve:'customerStatus' }}</td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styles: [`
    .controls { display: flex; align-items: center; gap: 6px; padding: 4px 0; }
    .filter-input { font-size: 11px; padding: 4px 8px; border: 1px solid #d0d7de; border-radius: 4px; width: 120px; }
    .page-select { font-size: 11px; padding: 2px; width: 60px; }
    .count { font-size: 11px; color: #656d76; }
    .empty { padding: 20px; text-align: center; color: #656d76; display: flex; align-items: center; justify-content: center; gap: 8px; }
    .table-scroll { overflow: auto; flex: 1; }
    .data-table { width: 100%; border-collapse: collapse; font-size: 12px; }
    .data-table th { position: sticky; top: 0; background: #f6f8fa; border-bottom: 1px solid #d0d7de; padding: 4px 8px; text-align: left; font-weight: 600; font-size: 11px; }
    .data-table td { padding: 3px 8px; border-bottom: 1px solid #eaeef2; }
    .data-table tr:hover { background: #f6f8fa; cursor: pointer; }
    .data-table tr.selected { background: #ddf4ff; }
    .tree-level-1 td:first-child { padding-left: 20px; }
    .tree-level-2 td:first-child { padding-left: 36px; }
    .check-col { width: 25px; }
    .mono { font-family: 'SF Mono', monospace; font-size: 11px; }
    .tree-toggle { cursor: pointer; margin-right: 4px; }
    .sub-count { font-size: 10px; color: #656d76; margin-left: 4px; }
    a { color: #0969da; cursor: pointer; text-decoration: none; }
    a:hover { text-decoration: underline; }
  `],
})
export class CustomersTabComponent {
  state = inject(StateService);
  private explorer = inject(ExplorerService);

  navAssignmentsByCustomer = output<{ master: string; billTo?: string; shipTo?: string; div: string }>();

  filter = '';
  loading = false;

  filteredCustomers = computed(() => {
    const f = this.filter.toLowerCase();
    return this.state.customers().filter(c => {
      const master = String(c.masterCustomerNumber || c.master || c.customerNumber || c.id || '');
      return !f || master.includes(f);
    });
  });

  pages = computed(() => {
    const total = this.state.customerTotalPages();
    return Array.from({ length: total }, (_, i) => i + 1);
  });

  treeRows = computed(() => {
    const customers = this.filteredCustomers();
    const tree = this.explorer.buildCustomerTree(customers);
    const expanded = this.state.expandedMasters();
    const expandedBt = this.state.expandedBillTos();
    const division = this.state.division();
    const rows: TreeRow[] = [];

    for (const [masterNum, group] of tree) {
      const masterExpanded = expanded.has(masterNum);
      const hasChildren = group.billTos.size > 0 || group.shipTos.length > 0;

      let stCount = group.shipTos.length;
      for (const [, btg] of group.billTos) stCount += btg.shipTos.length;

      for (const c of group.masters) {
        const div = this.resolveDivision(c, division);
        rows.push({
          key: this.explorer.customerKey(c),
          customer: c, level: 0, masterNum, billTo: '', shipTo: '',
          div, selected: this.isCustomerSelected(c),
          visible: true, expanded: masterExpanded, hasChildren,
          btCount: group.billTos.size, stCount,
        });
      }

      for (const [btId, btGroup] of group.billTos) {
        const btExpanded = expandedBt.has(masterNum + '|' + btId);
        const btHasChildren = btGroup.shipTos.length > 0;

        for (const c of btGroup.customers) {
          const div = this.resolveDivision(c, division);
          rows.push({
            key: this.explorer.customerKey(c),
            customer: c, level: 1, masterNum, billTo: btId, shipTo: '',
            div, selected: this.isCustomerSelected(c),
            visible: masterExpanded, expanded: btExpanded, hasChildren: btHasChildren,
            btCount: 0, stCount: btGroup.shipTos.length,
          });
        }

        for (const c of btGroup.shipTos) {
          const div = this.resolveDivision(c, division);
          const stVal = String(c.shipTo || c.shipToId || '');
          rows.push({
            key: this.explorer.customerKey(c),
            customer: c, level: 2, masterNum, billTo: btId, shipTo: stVal,
            div, selected: this.isCustomerSelected(c),
            visible: masterExpanded && btExpanded, expanded: false, hasChildren: false,
            btCount: 0, stCount: 0,
          });
        }
      }

      for (const c of group.shipTos) {
        const div = this.resolveDivision(c, division);
        const stVal = String(c.shipTo || c.shipToId || '');
        rows.push({
          key: this.explorer.customerKey(c),
          customer: c, level: 1, masterNum, billTo: '', shipTo: stVal,
          div, selected: this.isCustomerSelected(c),
          visible: masterExpanded, expanded: false, hasChildren: false,
          btCount: 0, stCount: 0,
        });
      }
    }
    return rows;
  });

  private resolveDivision(c: Customer, division: string): string {
    const raw = (c.division as string) || (c.divisionCode as string) || '';
    // Simple passthrough — the UUID pipe in template handles resolution if needed
    return raw || division;
  }

  private isCustomerSelected(c: Customer): boolean {
    const sel = this.state.selectedCustomer();
    if (!sel) return false;
    const master = String(c.masterCustomerNumber || c.master || c.customerNumber || c.id || '');
    const selMaster = String(sel.masterCustomerNumber || sel.master || sel.customerNumber || sel.id || '');
    return selMaster === master
      && String(sel.billTo || '') === String(c.billTo || '')
      && String(sel.shipTo || '') === String(c.shipTo || '');
  }

  isChecked(c: Customer): boolean {
    return this.state.checkedCustomers().has(this.explorer.customerKey(c));
  }

  selectCustomer(c: Customer): void {
    this.state.selectedCustomer.set(c);
  }

  toggleCheck(c: Customer, checked: boolean): void {
    this.state.toggleInSet(this.state.checkedCustomers, this.explorer.customerKey(c), checked);
  }

  toggleMasterCheck(masterNum: string, checked: boolean): void {
    const s = new Set(this.state.checkedCustomers());
    this.state.customers().forEach(c => {
      const m = String(c.masterCustomerNumber || c.master || c.customerNumber || c.id || '');
      if (m === masterNum) {
        const key = this.explorer.customerKey(c);
        if (checked) s.add(key); else s.delete(key);
      }
    });
    this.state.checkedCustomers.set(s);
  }

  toggleAll(checked: boolean): void {
    if (checked) {
      const keys = new Set(this.state.customers().map(c => this.explorer.customerKey(c)));
      this.state.checkedCustomers.set(keys);
    } else {
      this.state.clearSet(this.state.checkedCustomers);
    }
  }

  toggleExpand(row: TreeRow): void {
    if (row.level === 0) {
      this.state.toggleExpanded(this.state.expandedMasters, row.masterNum);
    } else if (row.level === 1 && row.billTo) {
      this.state.toggleExpanded(this.state.expandedBillTos, row.masterNum + '|' + row.billTo);
    }
  }

  onPageChange(page: string): void {
    this.state.customerPage.set(Number(page));
    this.load();
  }

  async load(): Promise<void> {
    this.loading = true;
    try {
      await this.explorer.loadCustomers();
    } catch {
      // handled by empty state
    } finally {
      this.loading = false;
    }
  }
}

interface TreeRow {
  key: string;
  customer: Customer;
  level: number;
  masterNum: string;
  billTo: string;
  shipTo: string;
  div: string;
  selected: boolean;
  visible: boolean;
  expanded: boolean;
  hasChildren: boolean;
  btCount: number;
  stCount: number;
}
