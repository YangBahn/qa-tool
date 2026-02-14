import { Injectable, inject } from '@angular/core';
import { ApiService, REST_BASE, API_BASE } from './api.service';
import { StateService } from './state.service';
import { Contract, Customer, Assignment, ContractItem } from '../models/contract.model';

export interface CustomerTreeGroup {
  masters: Customer[];
  billTos: Map<string, { customers: Customer[]; shipTos: Customer[] }>;
  shipTos: Customer[];
}

@Injectable({ providedIn: 'root' })
export class ExplorerService {
  private api = inject(ApiService);
  private state = inject(StateService);

  async loadContracts(): Promise<void> {
    const division = this.state.division();
    if (!division) throw new Error('Select a division first');

    const { data } = await this.api.apiFetch('GET',
      `${REST_BASE}/v1/contracts?division=${division}&perPage=100&traceId=qa-tool`);
    const d = data as Record<string, unknown>;
    const items = (d['contracts'] || d['content'] || d['items'] || d || []) as Contract[];
    this.state.contracts.set(Array.isArray(items) ? items : []);
    this.state.clearSet(this.state.checkedContracts);
  }

  async loadCustomers(): Promise<void> {
    const division = this.state.division();
    if (!division) throw new Error('Select a division first');
    const page = this.state.customerPage();

    const { data } = await this.api.apiFetch('GET',
      `${REST_BASE}/v1/customers?division=${division}&page=${page}&perPage=50&contractAssignments=Y&traceId=qa-tool`);
    const d = data as Record<string, unknown>;
    const items = (d['customers'] || d['content'] || d['items'] || d || []) as Customer[];
    this.state.customers.set(Array.isArray(items) ? items : []);
    this.state.clearSet(this.state.checkedCustomers);

    const pageInfo = d['pageInfo'] as Record<string, unknown> | undefined;
    const totalPages = (pageInfo?.['totalPages'] as number) || (d['totalPages'] as number) || 1;
    this.state.customerTotalPages.set(Math.min(totalPages, 20));
  }

  async loadAssignments(): Promise<void> {
    const contractNum = this.state.assignContractId();
    const master = this.state.assignMaster();
    const billTo = this.state.assignBillTo();
    const shipTo = this.state.assignShipTo();
    const division = this.state.division();

    if (!contractNum && !master) throw new Error('Enter a contract # or customer #');

    const contractId = contractNum || 'any';
    const params: string[] = [];
    if (division) params.push(`division=${division}`);
    if (master) params.push(`master=${encodeURIComponent(master)}`);
    if (billTo) params.push(`billTo=${encodeURIComponent(billTo)}`);
    if (shipTo) params.push(`shipTo=${encodeURIComponent(shipTo)}`);
    params.push('perPage=100');
    const url = `${REST_BASE}/v1/contracts/${encodeURIComponent(contractId)}/assignments?${params.join('&')}`;

    const { data } = await this.api.apiFetch('GET', url, {
      headers: { principal: 'qa-tool', traceId: 'qa-' + Date.now() },
    });
    const d = data as Record<string, unknown>;
    const items = (d['content'] || d['items'] || d['assignments'] || d || []) as Assignment[];
    this.state.assignments.set(Array.isArray(items) ? items : []);
    this.state.clearSet(this.state.checkedAssignments);
  }

  async loadItems(): Promise<void> {
    const contractId = this.state.itemsContractId();
    if (!contractId) throw new Error('Enter a contract # or ID');

    const { data } = await this.api.apiFetch('GET',
      `${API_BASE}/v1/contracts/${encodeURIComponent(contractId)}/items?page=1&perPage=100`);
    const d = data as Record<string, unknown>;
    if ((d['errors'] as unknown[])?.length > 0) {
      const errors = d['errors'] as { message?: string }[];
      throw new Error(errors[0]?.message || 'Error');
    }
    const innerData = d['data'] as Record<string, unknown> | undefined;
    const itemsData = (innerData?.['contractItems'] || d['contractItems'] || d['items'] || d || []) as ContractItem[];
    this.state.items.set(Array.isArray(itemsData) ? itemsData : []);
    this.state.clearSet(this.state.checkedItems);
  }

  // Key helpers
  contractKey(c: Contract): string {
    return String(c.contractHeaderRecordId || c.contractNumber || c.id || '');
  }

  customerKey(c: Customer): string {
    return [
      c.masterCustomerNumber || c.master || c.customerNumber || c.id || '',
      c.billTo || c.billToId || '',
      c.shipTo || c.shipToId || '',
    ].join('|');
  }

  assignmentKey(a: Assignment, idx: number): string {
    return a.assignmentRecordId ||
      `${a.masterCustomerNumber || a.master || a.customerNumber || ''}_${a.billTo || a.billToId || ''}_${a.shipTo || a.shipToId || ''}_${idx}`;
  }

  itemKey(item: ContractItem): string {
    return item.id || `${item.sku || ''}_${item.customUomConv || 1}`;
  }

  buildCustomerTree(items: Customer[]): Map<string, CustomerTreeGroup> {
    const tree = new Map<string, CustomerTreeGroup>();
    for (const c of items) {
      const master = String(c.masterCustomerNumber || c.master || c.customerNumber || c.id || '');
      const bt = String(c.billTo || c.billToId || '');
      const st = String(c.shipTo || c.shipToId || '');

      if (!tree.has(master)) {
        tree.set(master, { masters: [], billTos: new Map(), shipTos: [] });
      }
      const group = tree.get(master)!;

      if (!bt && !st) {
        group.masters.push(c);
      } else if (bt && st) {
        if (!group.billTos.has(bt)) group.billTos.set(bt, { customers: [], shipTos: [] });
        group.billTos.get(bt)!.shipTos.push(c);
      } else if (bt && !st) {
        if (!group.billTos.has(bt)) group.billTos.set(bt, { customers: [], shipTos: [] });
        group.billTos.get(bt)!.customers.push(c);
      } else {
        group.shipTos.push(c);
      }
    }
    for (const [masterNum, group] of tree) {
      if (group.masters.length === 0 && items.length > 0) {
        const first = items.find(c =>
          String(c.masterCustomerNumber || c.master || c.customerNumber || c.id || '') === masterNum);
        if (first) group.masters.push(first);
      }
    }
    return tree;
  }
}
