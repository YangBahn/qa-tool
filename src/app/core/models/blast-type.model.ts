import { Contract, Customer, Assignment, ContractItem } from './contract.model';

export interface CsvColumn {
  key: string;
  header: string;
  placeholder?: string;
  width?: string;
  type?: 'text' | 'date' | 'select';
  options?: string[];
}

export interface CsvRow {
  id: number;
  [key: string]: string | number;
}

export interface BlastTypeConfig {
  label: string;
  templateId: string | null;
  templateType: string;
  csvColumns: CsvColumn[];
  csvHeader: string;
  csvFileName: string;
  explorerTabs: string[];
  blastSetNamePrefix: string;
  buildBlankRow(division: string): Record<string, string>;
  buildRowFromSelection(contract: Contract, customer: Customer, division: string): Record<string, string>;
  buildRowFromAssignment(assignment: Assignment, contractNum: string, division: string): Record<string, string>;
  buildRowFromCheckedContract(contract: Contract, customer: Customer, division: string): Record<string, string>;
  buildRowFromCheckedAssignment(assignment: Assignment, contractNum: string, division: string): Record<string, string>;
  buildRowFromItem?(item: ContractItem, contractNum: string, division: string): Record<string, string>;
  buildCsvLine(row: Record<string, string>): string;
}

export type BlastTypeKey = 'TARGETED_ASSIGN_CONTRACT' | 'TARGETED_ADD_ITEM' | 'TARGETED_CONTRACT_CREATION';

export interface LogEntry {
  type: 'req' | 'res' | 'hdr' | 'err';
  message: string;
  timestamp: Date;
}
