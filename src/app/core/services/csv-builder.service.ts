import { Injectable, inject } from '@angular/core';
import { StateService } from './state.service';
import { ConfigService, todayStr } from './config.service';
import { ExplorerService } from './explorer.service';
import { CsvRow } from '../models/blast-type.model';
import { Contract, Customer } from '../models/contract.model';

@Injectable({ providedIn: 'root' })
export class CsvBuilderService {
  private state = inject(StateService);
  private config = inject(ConfigService);
  private explorer = inject(ExplorerService);

  addBlankRow(): void {
    const cfg = this.config.activeBlastType;
    const rows = [...this.state.csvRows()];
    rows.push({ id: this.state.nextCsvRowId(), ...cfg.buildBlankRow(this.state.division()) } as CsvRow);
    this.state.csvRows.set(rows);
    this.state.csvCursor.set(rows.length - 1);
  }

  addFromSelection(): void {
    const c = this.state.selectedContract();
    const cu = this.state.selectedCustomer();
    if (!c) return;
    const cfg = this.config.activeBlastType;
    const rows = [...this.state.csvRows()];
    rows.push({ id: this.state.nextCsvRowId(), ...cfg.buildRowFromSelection(c, cu || {} as Customer, this.state.division()) } as CsvRow);
    this.state.csvRows.set(rows);
  }

  addFromAssignment(): void {
    const a = this.state.selectedAssignment();
    if (!a) return;
    const contractNum = this.state.assignContractId();
    const cfg = this.config.activeBlastType;
    const rows = [...this.state.csvRows()];
    rows.push({ id: this.state.nextCsvRowId(), ...cfg.buildRowFromAssignment(a, contractNum, this.state.division()) } as CsvRow);
    this.state.csvRows.set(rows);
  }

  addFromItem(): void {
    const item = this.state.selectedItem();
    if (!item) return;
    const cfg = this.config.activeBlastType;
    if (!cfg.buildRowFromItem) return;
    const contractNum = this.state.itemsContractId();
    const rows = [...this.state.csvRows()];
    rows.push({ id: this.state.nextCsvRowId(), ...cfg.buildRowFromItem(item, contractNum, this.state.division()) } as CsvRow);
    this.state.csvRows.set(rows);
  }

  addCheckedToCSV(): number {
    const cfg = this.config.activeBlastType;
    const division = this.state.division();
    let added = 0;
    const rows = [...this.state.csvRows()];

    const checkedContractObjs = this.state.contracts().filter(c =>
      this.state.checkedContracts().has(this.explorer.contractKey(c)));
    const checkedCustomerObjs = this.state.customers().filter(c =>
      this.state.checkedCustomers().has(this.explorer.customerKey(c)));

    // Cross-product of checked contracts × customers
    if (checkedContractObjs.length > 0 && checkedCustomerObjs.length > 0) {
      for (const ct of checkedContractObjs) {
        for (const cu of checkedCustomerObjs) {
          rows.push({ id: this.state.nextCsvRowId(), ...cfg.buildRowFromCheckedContract(ct, cu, division) } as CsvRow);
          added++;
        }
      }
    }

    // Checked assignments
    const contractNum = this.state.assignContractId();
    this.state.assignments().forEach((a, i) => {
      if (!this.state.checkedAssignments().has(this.explorer.assignmentKey(a, i))) return;
      rows.push({ id: this.state.nextCsvRowId(), ...cfg.buildRowFromCheckedAssignment(a, contractNum, division) } as CsvRow);
      added++;
    });

    // Checked items (Add Item blast type)
    if (cfg.buildRowFromItem && this.state.checkedItems().size > 0) {
      const itemContractNum = this.state.itemsContractId();
      this.state.items().forEach(item => {
        if (!this.state.checkedItems().has(this.explorer.itemKey(item))) return;
        rows.push({ id: this.state.nextCsvRowId(), ...cfg.buildRowFromItem!(item, itemContractNum, division) } as CsvRow);
        added++;
      });
    }

    this.state.csvRows.set(rows);
    return added;
  }

  removeRow(id: number): void {
    this.state.csvRows.update(rows => rows.filter(r => r.id !== id));
  }

  moveRow(id: number, direction: number): void {
    const rows = [...this.state.csvRows()];
    const idx = rows.findIndex(r => r.id === id);
    const swapIdx = idx + direction;
    if (idx < 0 || swapIdx < 0 || swapIdx >= rows.length) return;
    [rows[idx], rows[swapIdx]] = [rows[swapIdx], rows[idx]];
    this.state.csvRows.set(rows);
  }

  updateRow(id: number, field: string, value: string): void {
    this.state.csvRows.update(rows =>
      rows.map(r => r.id === id ? { ...r, [field]: value } : r)
    );
  }

  clearCsv(): void {
    this.state.csvRows.set([]);
    this.state.csvCursor.set(-1);
  }

  buildCsvString(): string {
    const cfg = this.config.activeBlastType;
    const lines = [cfg.csvHeader];
    for (const r of this.state.csvRows()) {
      lines.push(cfg.buildCsvLine(r as unknown as Record<string, string>));
    }
    return lines.join('\n');
  }

  downloadCsv(): void {
    const rows = this.state.csvRows();
    if (rows.length === 0) return;
    const cfg = this.config.activeBlastType;
    const csv = this.buildCsvString();
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${cfg.csvFileName}_${todayStr()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
