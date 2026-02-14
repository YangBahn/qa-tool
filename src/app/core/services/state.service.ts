import { Injectable, signal, computed } from '@angular/core';
import { Contract, Customer, Assignment, ContractItem } from '../models/contract.model';
import { CsvRow } from '../models/blast-type.model';

@Injectable({ providedIn: 'root' })
export class StateService {
  // Division
  division = signal<string>(localStorage.getItem('qa-tool-division') || 'ATL');

  // Data Explorer
  contracts = signal<Contract[]>([]);
  customers = signal<Customer[]>([]);
  assignments = signal<Assignment[]>([]);
  items = signal<ContractItem[]>([]);

  selectedContract = signal<Contract | null>(null);
  selectedCustomer = signal<Customer | null>(null);
  selectedAssignment = signal<Assignment | null>(null);
  selectedItem = signal<ContractItem | null>(null);

  checkedContracts = signal<Set<string>>(new Set());
  checkedCustomers = signal<Set<string>>(new Set());
  checkedAssignments = signal<Set<string>>(new Set());
  checkedItems = signal<Set<string>>(new Set());

  // Tree expansion state
  expandedMasters = signal<Set<string>>(new Set());
  expandedBillTos = signal<Set<string>>(new Set());
  expandedItems = signal<Set<string>>(new Set());
  expandedAssignContracts = signal<Set<string>>(new Set());

  // CSV Builder
  csvRows = signal<CsvRow[]>([]);
  csvCursor = signal<number>(-1);
  private _csvRowId = 0;

  // Blast state
  blastSetId = signal<string | null>(null);
  blastId = signal<string | null>(null);
  jobId = signal<string | null>(null);
  jobStatus = signal<string | null>(null);
  uploadStats = signal<string>('');

  // Results
  outputCsv = signal<string | null>(null);

  // Customer pagination
  customerPage = signal<number>(1);
  customerTotalPages = signal<number>(1);

  // Assignment filter fields
  assignContractId = signal<string>('');
  assignMaster = signal<string>('');
  assignBillTo = signal<string>('');
  assignShipTo = signal<string>('');

  // Items contract ID
  itemsContractId = signal<string>('');

  // Computed: total checked count
  totalChecked = computed(() =>
    this.checkedContracts().size +
    this.checkedCustomers().size +
    this.checkedAssignments().size +
    this.checkedItems().size
  );

  nextCsvRowId(): number {
    return ++this._csvRowId;
  }

  setDivision(div: string): void {
    this.division.set(div);
    if (div) localStorage.setItem('qa-tool-division', div);
  }

  // Helpers to mutate sets (signals need new refs)
  toggleInSet(setSignal: ReturnType<typeof signal<Set<string>>>, key: string, checked: boolean): void {
    const s = new Set(setSignal());
    if (checked) s.add(key); else s.delete(key);
    setSignal.set(s);
  }

  clearSet(setSignal: ReturnType<typeof signal<Set<string>>>): void {
    setSignal.set(new Set());
  }

  toggleExpanded(setSignal: ReturnType<typeof signal<Set<string>>>, key: string): void {
    const s = new Set(setSignal());
    if (s.has(key)) s.delete(key); else s.add(key);
    setSignal.set(s);
  }
}
