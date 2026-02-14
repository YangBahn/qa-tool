import { Component, inject, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar } from '@angular/material/snack-bar';
import { StateService } from '../../core/services/state.service';
import { ConfigService } from '../../core/services/config.service';
import { CsvBuilderService } from '../../core/services/csv-builder.service';
import { CsvRow, CsvColumn } from '../../core/models/blast-type.model';

@Component({
  selector: 'app-csv-builder',
  standalone: true,
  imports: [FormsModule, MatButtonModule],
  template: `
    <div class="section-header">
      <span>2. CSV Builder</span>
      <div class="header-controls">
        <button mat-stroked-button class="btn-sm" [disabled]="state.csvCursor() <= 0" (click)="cursorMove(-1)">&larr;</button>
        <span class="count">{{ state.csvRows().length }} rows</span>
        <button mat-stroked-button class="btn-sm" [disabled]="state.csvCursor() >= state.csvRows().length - 1" (click)="cursorMove(1)">&rarr;</button>
      </div>
    </div>
    <div class="button-bar">
      <button mat-stroked-button class="btn-sm" (click)="addBlank()">+ Blank</button>
      <button mat-stroked-button class="btn-sm" [disabled]="!canAddFromSelection()" (click)="addFromSel()">+ From Selection</button>
      @if (!isAddItem()) {
        <button mat-stroked-button class="btn-sm" [disabled]="!state.selectedAssignment()" (click)="addFromAssign()">+ From Assignment</button>
      }
      @if (isAddItem()) {
        <button mat-stroked-button class="btn-sm" [disabled]="!state.selectedItem()" (click)="addFromItem()">+ From Item</button>
      }
      <button mat-stroked-button class="btn-sm" [disabled]="state.totalChecked() === 0" (click)="addChecked()">+ Checked</button>
      <span class="spacer"></span>
      <button mat-stroked-button class="btn-sm" (click)="download()" [disabled]="state.csvRows().length === 0">Download</button>
      <button mat-stroked-button class="btn-sm btn-danger" (click)="clear()" [disabled]="state.csvRows().length === 0">Clear</button>
    </div>
    <div class="table-scroll">
      <table class="data-table csv-table">
        <thead>
          <tr>
            <th class="row-num">#</th>
            @for (col of columns(); track col.key) {
              <th [style.width]="col.width || 'auto'">{{ col.header }}</th>
            }
            <th class="actions"></th>
          </tr>
        </thead>
        <tbody>
          @if (state.csvRows().length === 0) {
            <tr>
              <td [attr.colspan]="columns().length + 2" class="empty">Add rows using the buttons above or from the Data Explorer</td>
            </tr>
          }
          @for (row of state.csvRows(); track row.id; let i = $index) {
            <tr [class.csv-cursor]="i === state.csvCursor()" (click)="state.csvCursor.set(i)">
              <td class="row-num">{{ i + 1 }}</td>
              @for (col of columns(); track col.key) {
                <td>
                  @if (col.type === 'select') {
                    <select [value]="row[col.key]" (change)="updateRow(row.id, col.key, $any($event.target).value)">
                      @for (opt of col.options!; track opt) {
                        <option [value]="opt" [selected]="row[col.key] === opt">{{ opt }}</option>
                      }
                    </select>
                  } @else if (col.type === 'date') {
                    <input type="date" [value]="row[col.key]" (change)="updateRow(row.id, col.key, $any($event.target).value)">
                  } @else {
                    <input type="text" [value]="row[col.key]"
                           [placeholder]="col.placeholder || ''"
                           [style.width]="col.width || 'auto'"
                           (change)="updateRow(row.id, col.key, $any($event.target).value)">
                  }
                </td>
              }
              <td class="actions">
                <button class="icon-btn" [disabled]="i === 0" (click)="$event.stopPropagation(); move(row.id, -1)" title="Move up">&uarr;</button>
                <button class="icon-btn" [disabled]="i === state.csvRows().length - 1" (click)="$event.stopPropagation(); move(row.id, 1)" title="Move down">&darr;</button>
                <button class="icon-btn danger" (click)="$event.stopPropagation(); remove(row.id)" title="Delete">x</button>
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; height: 100%; }
    .section-header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 6px 10px; background: #f6f8fa; border-bottom: 1px solid #d0d7de;
      font-weight: 600; font-size: 13px;
    }
    .header-controls { display: flex; align-items: center; gap: 6px; }
    .count { font-size: 11px; color: #656d76; min-width: 50px; text-align: center; }
    .button-bar { display: flex; align-items: center; gap: 4px; padding: 4px 8px; flex-wrap: wrap; border-bottom: 1px solid #eaeef2; }
    .btn-sm { font-size: 11px !important; padding: 2px 8px !important; min-height: 24px !important; line-height: 20px !important; }
    .btn-danger { color: #cf222e !important; }
    .spacer { flex: 1; }
    .table-scroll { overflow: auto; flex: 1; }
    .data-table { width: 100%; border-collapse: collapse; font-size: 11px; }
    .data-table th { position: sticky; top: 0; background: #f6f8fa; border-bottom: 1px solid #d0d7de; padding: 3px 4px; text-align: left; font-weight: 600; font-size: 10px; white-space: nowrap; }
    .data-table td { padding: 2px 4px; border-bottom: 1px solid #eaeef2; }
    .data-table input[type="text"], .data-table input[type="date"] { font-size: 11px; padding: 2px 4px; border: 1px solid #d0d7de; border-radius: 3px; width: 100%; box-sizing: border-box; }
    .data-table select { font-size: 11px; padding: 1px 2px; }
    .row-num { width: 25px; color: #656d76; font-size: 10px; text-align: center; }
    .actions { width: 60px; white-space: nowrap; }
    .icon-btn { font-size: 11px; padding: 1px 4px; border: 1px solid #d0d7de; border-radius: 3px; background: white; cursor: pointer; }
    .icon-btn:hover { background: #f6f8fa; }
    .icon-btn:disabled { opacity: 0.4; cursor: default; }
    .icon-btn.danger { color: #cf222e; }
    .csv-cursor { background: #fff8c5 !important; }
    .empty { text-align: center; color: #656d76; padding: 20px; }
  `],
})
export class CsvBuilderComponent {
  state = inject(StateService);
  private config = inject(ConfigService);
  private csvBuilder = inject(CsvBuilderService);
  private snackBar = inject(MatSnackBar);

  columns = computed<CsvColumn[]>(() => this.config.activeBlastType.csvColumns);

  isAddItem = computed(() => this.config.activeBlastTypeKey() === 'TARGETED_ADD_ITEM');

  canAddFromSelection = computed(() => {
    if (this.isAddItem()) return !!this.state.selectedContract();
    return !!(this.state.selectedContract() && this.state.selectedCustomer());
  });

  addBlank(): void { this.csvBuilder.addBlankRow(); }

  addFromSel(): void {
    this.csvBuilder.addFromSelection();
    this.snackBar.open('Row added from selection', '', { duration: 2000 });
  }

  addFromAssign(): void {
    this.csvBuilder.addFromAssignment();
    this.snackBar.open('Row added from assignment', '', { duration: 2000 });
  }

  addFromItem(): void {
    this.csvBuilder.addFromItem();
    this.snackBar.open('Row added from item', '', { duration: 2000 });
  }

  addChecked(): void {
    const count = this.csvBuilder.addCheckedToCSV();
    if (count > 0) {
      this.snackBar.open(`${count} row(s) added from checked items`, '', { duration: 2000 });
    }
  }

  updateRow(id: number, field: string, value: string): void {
    this.csvBuilder.updateRow(id, field, value);
  }

  remove(id: number): void { this.csvBuilder.removeRow(id); }
  move(id: number, dir: number): void { this.csvBuilder.moveRow(id, dir); }

  cursorMove(dir: number): void {
    const newIdx = this.state.csvCursor() + dir;
    if (newIdx >= 0 && newIdx < this.state.csvRows().length) {
      this.state.csvCursor.set(newIdx);
    }
  }

  download(): void { this.csvBuilder.downloadCsv(); }

  clear(): void {
    if (confirm('Clear all CSV rows?')) {
      this.csvBuilder.clearCsv();
    }
  }
}
