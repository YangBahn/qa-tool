import { Component, inject, computed } from '@angular/core';
import { MatTabsModule } from '@angular/material/tabs';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { StateService } from '../../core/services/state.service';
import { ConfigService } from '../../core/services/config.service';
import { ContractsTabComponent } from './contracts-tab.component';
import { CustomersTabComponent } from './customers-tab.component';
import { AssignmentsTabComponent } from './assignments-tab.component';
import { ItemsTabComponent } from './items-tab.component';

@Component({
  selector: 'app-data-explorer',
  standalone: true,
  imports: [
    MatTabsModule, MatSelectModule, MatFormFieldModule,
    ContractsTabComponent, CustomersTabComponent,
    AssignmentsTabComponent, ItemsTabComponent,
  ],
  template: `
    <div class="section-header">
      <span>1. Data Explorer</span>
      <div class="header-controls">
        <label class="label">Division:</label>
        <select [value]="state.division()" (change)="onDivisionChange($any($event.target).value)" class="div-select">
          <option value="">--</option>
          @for (d of config.divisions; track d) {
            <option [value]="d">{{ d }}</option>
          }
        </select>
      </div>
    </div>
    <mat-tab-group [(selectedIndex)]="selectedTabIndex" class="explorer-tabs">
      @if (tabs().includes('contracts')) {
        <mat-tab label="Contracts">
          <app-contracts-tab (navAssignments)="navToAssignments($event)" />
        </mat-tab>
      }
      @if (tabs().includes('customers')) {
        <mat-tab label="Customers">
          <app-customers-tab (navAssignmentsByCustomer)="navToAssignmentsByCustomer($event)" />
        </mat-tab>
      }
      @if (tabs().includes('assignments')) {
        <mat-tab label="Assignments">
          <app-assignments-tab
            (navContract)="navToContract($event)"
            (navCustomer)="navToCustomer($event)" />
        </mat-tab>
      }
      @if (tabs().includes('items')) {
        <mat-tab label="Items">
          <app-items-tab />
        </mat-tab>
      }
    </mat-tab-group>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; height: 100%; }
    .section-header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 6px 10px; background: #f6f8fa; border-bottom: 1px solid #d0d7de;
      font-weight: 600; font-size: 13px;
    }
    .header-controls { display: flex; align-items: center; gap: 6px; }
    .label { font-size: 11px; color: #656d76; font-weight: normal; }
    .div-select { font-size: 11px; padding: 2px; width: 70px; }
    .explorer-tabs { flex: 1; overflow: hidden; }
    ::ng-deep .explorer-tabs .mat-mdc-tab-body-wrapper { flex: 1; overflow: hidden; }
    ::ng-deep .explorer-tabs .mat-mdc-tab-body-content { display: flex; flex-direction: column; height: 100%; overflow: hidden; }
  `],
})
export class DataExplorerComponent {
  state = inject(StateService);
  config = inject(ConfigService);

  selectedTabIndex = 0;

  tabs = computed(() => this.config.activeBlastType.explorerTabs);

  onDivisionChange(div: string): void {
    this.state.setDivision(div);
  }

  navToAssignments(contractId: string): void {
    this.state.assignContractId.set(contractId);
    this.state.assignMaster.set('');
    this.state.assignBillTo.set('');
    this.state.assignShipTo.set('');
    // Switch to assignments tab
    const tabs = this.tabs();
    const idx = tabs.indexOf('assignments');
    if (idx >= 0) this.selectedTabIndex = idx;
  }

  navToAssignmentsByCustomer(ev: { master: string; billTo?: string; shipTo?: string; div: string }): void {
    this.state.assignContractId.set('');
    this.state.assignMaster.set(ev.master);
    this.state.assignBillTo.set(ev.billTo || '');
    this.state.assignShipTo.set(ev.shipTo || '');
    if (ev.div) this.state.setDivision(ev.div);
    const tabs = this.tabs();
    const idx = tabs.indexOf('assignments');
    if (idx >= 0) this.selectedTabIndex = idx;
  }

  navToContract(contractNum: string): void {
    const tabs = this.tabs();
    const idx = tabs.indexOf('contracts');
    if (idx >= 0) this.selectedTabIndex = idx;
  }

  navToCustomer(customerNum: string): void {
    const tabs = this.tabs();
    const idx = tabs.indexOf('customers');
    if (idx >= 0) this.selectedTabIndex = idx;
  }
}
