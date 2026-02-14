import { Component, inject, computed, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { StateService } from '../../core/services/state.service';
import { ExplorerService } from '../../core/services/explorer.service';
import { Assignment } from '../../core/models/contract.model';

@Component({
  selector: 'app-assignments-tab',
  standalone: true,
  imports: [FormsModule, MatButtonModule, MatProgressSpinnerModule],
  template: `
    <div class="controls">
      <input type="text" placeholder="Contract #" [ngModel]="state.assignContractId()" (ngModelChange)="state.assignContractId.set($event)" class="filter-input" style="width:90px">
      <input type="text" placeholder="Master #" [ngModel]="state.assignMaster()" (ngModelChange)="state.assignMaster.set($event)" class="filter-input" style="width:80px">
      <input type="text" placeholder="BillTo" [ngModel]="state.assignBillTo()" (ngModelChange)="state.assignBillTo.set($event)" class="filter-input" style="width:70px">
      <input type="text" placeholder="ShipTo" [ngModel]="state.assignShipTo()" (ngModelChange)="state.assignShipTo.set($event)" class="filter-input" style="width:70px">
      <button mat-stroked-button (click)="load()">Load</button>
      <span class="count">{{ state.assignments().length }} assignments</span>
    </div>
    @if (loading) {
      <div class="empty"><mat-spinner diameter="20"></mat-spinner> Loading...</div>
    } @else if (state.assignments().length === 0) {
      <div class="empty">{{ error || 'Enter a contract # or customer # above' }}</div>
    } @else {
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th class="check-col"><input type="checkbox" (change)="toggleAll($any($event.target).checked)"></th>
              <th>Contract</th>
              <th>Master</th>
              <th>BillTo</th>
              <th>ShipTo</th>
              <th>Start</th>
              <th>End</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            @for (row of groupedRows(); track row.key) {
              @if (row.isGroupHeader) {
                <tr class="group-header" (click)="toggleGroup(row.contractNum)">
                  <td></td>
                  <td class="mono" colspan="2">
                    <span class="tree-toggle">{{ isGroupExpanded(row.contractNum) ? '\u25BE' : '\u25B8' }}</span>
                    <a (click)="$event.stopPropagation(); navContract.emit(row.contractNum)"><strong>{{ row.contractNum }}</strong></a>
                    <span class="sub-count">{{ row.memberCount }} assignments</span>
                  </td>
                  <td colspan="5"></td>
                </tr>
              } @else if (row.visible) {
                <tr [class.selected]="row.selected" (click)="selectAssignment(row.assignment!)">
                  <td class="check-col"><input type="checkbox" [checked]="row.checked" (click)="$event.stopPropagation()" (change)="toggleCheck(row.assignment!, row.index!, $any($event.target).checked)"></td>
                  <td>
                    @if (!row.multiGroup) {
                      <a (click)="$event.stopPropagation(); navContract.emit(row.contractNum)">{{ row.contractNum }}</a>
                    }
                  </td>
                  <td>
                    @if (row.custNum) {
                      <a (click)="$event.stopPropagation(); navCustomer.emit(row.custNum)">{{ row.custNum }}</a>
                    }
                  </td>
                  <td>{{ row.assignment!.billTo || row.assignment!.billToId || '' }}</td>
                  <td>{{ row.assignment!.shipTo || row.assignment!.shipToId || '' }}</td>
                  <td>{{ row.assignment!.effectiveStartDate || row.assignment!.effectiveStartTime || row.assignment!.startDate || '' }}</td>
                  <td>{{ row.assignment!.effectiveEndDate || row.assignment!.effectiveEndTime || row.assignment!.endDate || '' }}</td>
                  <td>{{ row.assignment!.status || row.assignment!.customerStatus || '' }}</td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styles: [`
    .controls { display: flex; align-items: center; gap: 4px; padding: 4px 0; flex-wrap: wrap; }
    .filter-input { font-size: 11px; padding: 4px 6px; border: 1px solid #d0d7de; border-radius: 4px; }
    .count { font-size: 11px; color: #656d76; }
    .empty { padding: 20px; text-align: center; color: #656d76; display: flex; align-items: center; justify-content: center; gap: 8px; }
    .table-scroll { overflow: auto; flex: 1; }
    .data-table { width: 100%; border-collapse: collapse; font-size: 12px; }
    .data-table th { position: sticky; top: 0; background: #f6f8fa; border-bottom: 1px solid #d0d7de; padding: 4px 8px; text-align: left; font-weight: 600; font-size: 11px; }
    .data-table td { padding: 3px 8px; border-bottom: 1px solid #eaeef2; }
    .data-table tr:hover { background: #f6f8fa; cursor: pointer; }
    .data-table tr.selected { background: #ddf4ff; }
    .group-header { background: #f6f8fa; }
    .check-col { width: 25px; }
    .mono { font-family: 'SF Mono', monospace; font-size: 11px; }
    .tree-toggle { cursor: pointer; margin-right: 4px; }
    .sub-count { font-size: 10px; color: #656d76; margin-left: 8px; }
    a { color: #0969da; cursor: pointer; text-decoration: none; }
    a:hover { text-decoration: underline; }
  `],
})
export class AssignmentsTabComponent {
  state = inject(StateService);
  private explorer = inject(ExplorerService);

  navContract = output<string>();
  navCustomer = output<string>();

  loading = false;
  error = '';

  groupedRows = computed(() => {
    const items = this.state.assignments();
    const contractId = this.state.assignContractId();
    const expanded = this.state.expandedAssignContracts();

    // Group by contract
    const groups = new Map<string, { assignment: Assignment; index: number }[]>();
    for (let i = 0; i < items.length; i++) {
      const a = items[i];
      const scn = a.sunriseContractNumber || contractId || '(unknown)';
      if (!groups.has(scn)) groups.set(scn, []);
      groups.get(scn)!.push({ assignment: a, index: i });
    }

    const multiGroup = groups.size > 1;
    const rows: AssignmentRow[] = [];

    for (const [scn, members] of groups) {
      const isExpanded = !multiGroup || expanded.has(scn);

      if (multiGroup) {
        rows.push({
          key: 'group-' + scn,
          isGroupHeader: true,
          contractNum: scn,
          memberCount: members.length,
          visible: true,
          selected: false,
          checked: false,
          multiGroup,
          custNum: '',
        });
      }

      for (const { assignment, index } of members) {
        const custNum = String(assignment.masterCustomerNumber || assignment.master || assignment.customerNumber || '');
        rows.push({
          key: this.explorer.assignmentKey(assignment, index),
          isGroupHeader: false,
          contractNum: scn,
          visible: isExpanded,
          selected: this.state.selectedAssignment() === assignment,
          checked: this.state.checkedAssignments().has(this.explorer.assignmentKey(assignment, index)),
          multiGroup,
          custNum,
          assignment,
          index,
        });
      }
    }
    return rows;
  });

  isGroupExpanded(scn: string): boolean {
    return this.state.expandedAssignContracts().has(scn);
  }

  toggleGroup(scn: string): void {
    this.state.toggleExpanded(this.state.expandedAssignContracts, scn);
  }

  selectAssignment(a: Assignment): void {
    this.state.selectedAssignment.set(a);
  }

  toggleCheck(a: Assignment, idx: number, checked: boolean): void {
    this.state.toggleInSet(this.state.checkedAssignments, this.explorer.assignmentKey(a, idx), checked);
  }

  toggleAll(checked: boolean): void {
    if (checked) {
      const keys = new Set(this.state.assignments().map((a, i) => this.explorer.assignmentKey(a, i)));
      this.state.checkedAssignments.set(keys);
    } else {
      this.state.clearSet(this.state.checkedAssignments);
    }
  }

  async load(): Promise<void> {
    this.loading = true;
    this.error = '';
    try {
      await this.explorer.loadAssignments();
    } catch (e: unknown) {
      this.error = (e as Error).message;
    } finally {
      this.loading = false;
    }
  }
}

interface AssignmentRow {
  key: string;
  isGroupHeader: boolean;
  contractNum: string;
  memberCount?: number;
  visible: boolean;
  selected: boolean;
  checked: boolean;
  multiGroup: boolean;
  custNum: string;
  assignment?: Assignment;
  index?: number;
}
