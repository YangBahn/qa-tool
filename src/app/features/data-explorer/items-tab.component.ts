import { Component, inject, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { StateService } from '../../core/services/state.service';
import { ExplorerService } from '../../core/services/explorer.service';
import { ContractItem } from '../../core/models/contract.model';

@Component({
  selector: 'app-items-tab',
  standalone: true,
  imports: [FormsModule, MatButtonModule, MatProgressSpinnerModule],
  template: `
    <div class="controls">
      <input type="text" placeholder="Contract # or ID" [ngModel]="state.itemsContractId()" (ngModelChange)="state.itemsContractId.set($event)" class="filter-input" style="width:140px">
      <input type="text" placeholder="Filter SKU..." [ngModel]="skuFilter" (ngModelChange)="skuFilter = $event" class="filter-input" style="width:100px">
      <button mat-stroked-button (click)="load()">Load</button>
      <span class="count">{{ filteredItems().length }} items</span>
    </div>
    @if (loading) {
      <div class="empty"><mat-spinner diameter="20"></mat-spinner> Loading...</div>
    } @else if (filteredItems().length === 0) {
      <div class="empty">{{ error || 'Enter a contract # and click Load' }}</div>
    } @else {
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th class="check-col"><input type="checkbox" (change)="toggleAll($any($event.target).checked)"></th>
              <th>SKU</th>
              <th>Price Meth</th>
              <th>Price</th>
              <th>On-Ctr</th>
              <th>Margin</th>
              <th>Reason</th>
              <th>CINs</th>
            </tr>
          </thead>
          <tbody>
            @for (item of filteredItems(); track itemKey(item)) {
              <tr [class.selected]="isSelected(item)" (click)="selectItem(item)">
                <td class="check-col"><input type="checkbox" [checked]="isChecked(item)" (click)="$event.stopPropagation()" (change)="toggleCheck(item, $any($event.target).checked)"></td>
                <td class="mono">
                  @if (item.cins && item.cins.length > 0) {
                    <span class="tree-toggle" (click)="$event.stopPropagation(); toggleExpand(item)">{{ isExpanded(item) ? '\u25BE' : '\u25B8' }}</span>
                  }
                  {{ item.sku }}
                </td>
                <td>{{ item.priceMethodCode || '' }}</td>
                <td>{{ item.priceConstant != null ? item.priceConstant : '' }}</td>
                <td>{{ item.onContractIndicatorCode || '' }}</td>
                <td>{{ item.useMarginFloor ? (item.marginFloorValue || '') : '' }}</td>
                <td>{{ item.reasonCode || '' }}</td>
                <td class="sub-count">{{ item.cins && item.cins.length > 0 ? item.cins.length : '' }}</td>
              </tr>
              @if (isExpanded(item) && item.cins) {
                @for (cin of item.cins; track cin.cin) {
                  <tr class="cin-row">
                    <td></td>
                    <td class="mono cin-text">{{ cin.cin }}</td>
                    <td class="cin-text" colspan="2">{{ cin.hardSubNotificationTypeCode ? 'HardSub: ' + cin.hardSubNotificationTypeCode : 'CIN' }}</td>
                    <td class="cin-text" colspan="2">{{ cin.hardSubValuePropCode ? 'ValProp: ' + cin.hardSubValuePropCode : '' }}</td>
                    <td class="cin-text" colspan="2">{{ cin.hardSubValuePropDescription || '' }}</td>
                  </tr>
                }
              }
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styles: [`
    .controls { display: flex; align-items: center; gap: 6px; padding: 4px 0; }
    .filter-input { font-size: 11px; padding: 4px 8px; border: 1px solid #d0d7de; border-radius: 4px; }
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
    .tree-toggle { cursor: pointer; margin-right: 4px; }
    .sub-count { font-size: 10px; color: #656d76; }
    .cin-row { background: #f6f8fa; }
    .cin-text { font-size: 10px; color: #656d76; }
  `],
})
export class ItemsTabComponent {
  state = inject(StateService);
  private explorer = inject(ExplorerService);

  skuFilter = '';
  loading = false;
  error = '';

  filteredItems = computed(() => {
    const f = this.skuFilter.toLowerCase();
    return this.state.items().filter(item => {
      const sku = String(item.sku || '');
      return !f || sku.toLowerCase().includes(f);
    });
  });

  itemKey(item: ContractItem): string { return this.explorer.itemKey(item); }

  isSelected(item: ContractItem): boolean {
    const sel = this.state.selectedItem();
    return sel !== null && sel?.id === item.id;
  }

  isChecked(item: ContractItem): boolean {
    return this.state.checkedItems().has(this.explorer.itemKey(item));
  }

  isExpanded(item: ContractItem): boolean {
    return this.state.expandedItems().has(this.explorer.itemKey(item));
  }

  selectItem(item: ContractItem): void {
    this.state.selectedItem.set(item);
  }

  toggleCheck(item: ContractItem, checked: boolean): void {
    this.state.toggleInSet(this.state.checkedItems, this.explorer.itemKey(item), checked);
  }

  toggleAll(checked: boolean): void {
    if (checked) {
      const keys = new Set(this.state.items().map(item => this.explorer.itemKey(item)));
      this.state.checkedItems.set(keys);
    } else {
      this.state.clearSet(this.state.checkedItems);
    }
  }

  toggleExpand(item: ContractItem): void {
    this.state.toggleExpanded(this.state.expandedItems, this.explorer.itemKey(item));
  }

  async load(): Promise<void> {
    this.loading = true;
    this.error = '';
    try {
      await this.explorer.loadItems();
    } catch (e: unknown) {
      this.error = (e as Error).message;
    } finally {
      this.loading = false;
    }
  }
}
