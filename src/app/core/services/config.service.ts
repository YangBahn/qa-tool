import { Injectable, signal } from '@angular/core';
import { BlastTypeConfig, BlastTypeKey } from '../models/blast-type.model';
import { Contract, Customer, Assignment, ContractItem } from '../models/contract.model';

// UUID → human-readable maps (from Constants.java)
export const CONTRACT_LEVEL_MAP: Record<string, string> = {
  '42190d13-89ae-4bf9-8843-5169500e284e': 'Standard',
  '8cfe4094-29c5-11eb-adc1-0242ac120002': 'Shared',
  '20594712-433e-4273-8d89-42832236a98f': 'Consortia',
};

export const DIVISION_MAP: Record<string, string> = {
  '5a754e86-b8f1-41e1-a789-fcfb67c5b00d': 'ATL',
  'b8b07229-d282-4aef-9082-1b13afd7c4a1': 'BOS',
  'e4de95e9-4cff-4051-81ce-bd75b7b31957': 'CHI',
  'f1da24ad-9f62-4298-b13c-69ce7853d30a': 'DAL',
  '7eac4aec-70c4-4233-8f90-e7df504d8cf7': 'DC',
  'a08e3241-b938-4111-ab7d-4a970b7b5713': 'DET',
  'ef25e5ac-299a-4196-9da5-939ba633199f': 'HOU',
  '34aba07f-c1bf-4403-895c-3a18f714603e': 'LA',
  '8ff6825d-96a6-4de5-8f23-0fd5b1e67a7b': 'NAT',
  '3ebe0de4-e3a0-4261-98a1-dce25e289ea3': 'NYC',
  'fa9544f2-337c-40f9-9ff1-bbb6bf21a856': 'PHL',
  '33c96304-7d04-4742-8dcb-094c24532634': 'RCH',
};

export const CUSTOMER_STATUS_MAP: Record<string, string> = {
  'effd4e7c-90a6-4cb1-80af-f69fe907fb52': 'ACT',
  '5b804117-7fcd-4807-958e-5f69ebf6624e': 'WIP',
  '50d99f3c-8069-4e8f-afc1-6e511f8778a2': 'INA',
  '78e2e488-7520-4dae-9267-c7850c5755ac': 'GLO',
};

export function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function oneYearStr(): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function resolveUuid(map: Record<string, string>, value: string | undefined | null): string {
  if (!value) return '';
  return map[value] || value;
}

function buildAssignContractConfig(): BlastTypeConfig {
  return {
    label: 'Assign Contract',
    templateId: 'seed-tmpl-assign-ctr-000000000001',
    templateType: 'TARGETED_ASSIGN_CONTRACT',
    csvColumns: [
      { key: 'master', header: 'Customer Number', placeholder: 'e.g. 5001001' },
      { key: 'contractNumber', header: 'Contract#', placeholder: 'e.g. 200100' },
      { key: 'customerDiv', header: 'CustDiv', width: '50px' },
      { key: 'divisionCode', header: 'Div', width: '50px' },
      { key: 'billTo', header: 'Bill To', placeholder: '* = wildcard' },
      { key: 'shipTo', header: 'Ship To', placeholder: '* = wildcard' },
      { key: 'startDate', header: 'Start Date', type: 'date' },
      { key: 'endDate', header: 'End Date', type: 'date' },
      { key: 'action', header: 'Action', type: 'select', options: ['REPLACE', 'ACTIVATE', 'EXPIRE'] },
    ],
    csvHeader: 'Customer Number,Contract#,CustomerDivision,Div,Bill To,Ship To,Effective Start Date,Effective End Date,Action',
    csvFileName: 'assign_contract',
    explorerTabs: ['contracts', 'customers', 'assignments'],
    blastSetNamePrefix: 'QA-AssignContract',
    buildBlankRow(division: string) {
      return {
        master: '', contractNumber: '',
        customerDiv: division || '', divisionCode: division || '',
        billTo: '', shipTo: '',
        startDate: todayStr(), endDate: oneYearStr(),
        action: 'REPLACE',
      };
    },
    buildRowFromSelection(contract: Contract, customer: Customer, division: string) {
      return {
        master: String(customer.masterCustomerNumber || customer.master || customer.customerNumber || customer.id || ''),
        contractNumber: String(contract.contractNumber || contract.number || contract.id || ''),
        customerDiv: (customer.division as string) || (customer.divisionCode as string) || division || '',
        divisionCode: (contract.division as string) || (contract.divisionCode as string) || division || '',
        billTo: String(customer.billTo || customer.billToId || ''),
        shipTo: String(customer.shipTo || customer.shipToId || ''),
        startDate: todayStr(), endDate: oneYearStr(),
        action: 'REPLACE',
      };
    },
    buildRowFromAssignment(assignment: Assignment, contractNum: string, division: string) {
      return {
        master: String(assignment.masterCustomerNumber || assignment.master || assignment.customerNumber || ''),
        contractNumber: contractNum,
        customerDiv: assignment.customerDivision || assignment.division || division || '',
        divisionCode: assignment.divisionCode || division || '',
        billTo: String(assignment.billTo || assignment.billToId || ''),
        shipTo: String(assignment.shipTo || assignment.shipToId || ''),
        startDate: assignment.effectiveStartDate || assignment.startDate || todayStr(),
        endDate: assignment.effectiveEndDate || assignment.endDate || oneYearStr(),
        action: 'REPLACE',
      };
    },
    buildRowFromCheckedContract(contract: Contract, customer: Customer, division: string) {
      return {
        master: String(customer.masterCustomerNumber || customer.master || customer.customerNumber || customer.id || ''),
        contractNumber: String(contract.contractNumber || contract.number || contract.id || ''),
        customerDiv: resolveUuid(DIVISION_MAP, (customer.division as string) || (customer.divisionCode as string)) || division || '',
        divisionCode: (contract.divisionCode as string) || division || '',
        billTo: String(customer.billTo || customer.billToId || ''),
        shipTo: String(customer.shipTo || customer.shipToId || ''),
        startDate: todayStr(), endDate: oneYearStr(),
        action: 'REPLACE',
      };
    },
    buildRowFromCheckedAssignment(assignment: Assignment, contractNum: string, division: string) {
      return {
        master: String(assignment.masterCustomerNumber || assignment.master || assignment.customerNumber || ''),
        contractNumber: assignment.sunriseContractNumber || contractNum,
        customerDiv: assignment.customerDivision || assignment.division || division || '',
        divisionCode: assignment.divisionCode || division || '',
        billTo: String(assignment.billTo || assignment.billToId || ''),
        shipTo: String(assignment.shipTo || assignment.shipToId || ''),
        startDate: assignment.effectiveStartDate || assignment.effectiveStartTime || todayStr(),
        endDate: assignment.effectiveEndDate || assignment.effectiveEndTime || oneYearStr(),
        action: 'REPLACE',
      };
    },
    buildCsvLine(row: Record<string, string>) {
      return [row['master'], row['contractNumber'], row['customerDiv'], row['divisionCode'], row['billTo'], row['shipTo'], row['startDate'], row['endDate'], row['action']].join(',');
    },
  };
}

function buildAddItemConfig(): BlastTypeConfig {
  const config: BlastTypeConfig = {
    label: 'Add Item',
    templateId: 'seed-tmpl-add-item-0000-000000000001',
    templateType: 'TARGETED_ADD_ITEM',
    csvColumns: [
      { key: 'co', header: 'Co', width: '30px', placeholder: '' },
      { key: 'divisionCode', header: 'Div', width: '50px', placeholder: 'ATL' },
      { key: 'contractNumber', header: 'Contract#', placeholder: 'e.g. 149677' },
      { key: 'sku', header: 'SKU', placeholder: 'e.g. 135848' },
      { key: 'cin', header: 'CIN', width: '60px' },
      { key: 'customItemDescription', header: 'Cust Item Desc', width: '80px' },
      { key: 'priceMethod', header: 'Price Meth', type: 'select', options: ['FX', 'MC', 'MR'] },
      { key: 'price', header: 'Price Const1', placeholder: 'e.g. 10.00', width: '70px' },
      { key: 'fixedPrice', header: 'Fixed Price', width: '70px' },
      { key: 'marginFlag', header: 'Margin Flag', type: 'select', options: ['', 'Y', 'N'] },
      { key: 'marginValue', header: 'Margin Value', width: '60px' },
      { key: 'onContractIndicator', header: 'On-Contract', type: 'select', options: ['C', 'O'] },
      { key: 'pricingSource', header: 'Pricing Src', type: 'select', options: ['', 'CRD', 'GEN', 'REG'] },
      { key: 'alternateSku', header: 'Alt SKU', width: '60px' },
      { key: 'uomConversion', header: 'UOM Conv', width: '50px', placeholder: '1' },
      { key: 'customUom', header: 'Cust UOM', width: '50px' },
      { key: 'hardSubType', header: 'Hard Sub Type', width: '60px' },
      { key: 'hardSubValueProp', header: 'Hard Sub Val#', width: '60px' },
      { key: 'reasonCode', header: 'Reason Code', type: 'select', options: ['GEN', 'PRICE', 'TERM'] },
      { key: 'action', header: 'Action', type: 'select', options: ['ADD', 'CHANGE', 'DELETE', 'ADD_CHANGE'] },
    ],
    csvHeader: 'Co,Div,Contract#,SKU,CIN,Cust Item Desc,Price Meth,Price Const1,Fixed Price,Margin Flag,Margin Value,On-Contract Indicator,Pricing Source,Alternate SKU,UOM Conv,Cust UOM,Hard Sub Type,Hard Sub Val Prop #,Reason Code,Action',
    csvFileName: 'add_item',
    explorerTabs: ['contracts', 'items'],
    blastSetNamePrefix: 'QA-AddItem',
    buildBlankRow(division: string) {
      return {
        co: '', divisionCode: division || '', contractNumber: '',
        sku: '', cin: '', customItemDescription: '',
        priceMethod: 'FX', price: '', fixedPrice: '',
        marginFlag: 'N', marginValue: '',
        onContractIndicator: 'C', pricingSource: 'REG',
        alternateSku: '', uomConversion: '1', customUom: '',
        hardSubType: '', hardSubValueProp: '',
        reasonCode: 'GEN', action: 'ADD',
      };
    },
    buildRowFromSelection(contract: Contract, _customer: Customer, division: string) {
      return {
        co: '', divisionCode: (contract.divisionCode as string) || division || '',
        contractNumber: String(contract.contractNumber || contract.number || contract.id || ''),
        sku: '', cin: '', customItemDescription: '',
        priceMethod: 'FX', price: '', fixedPrice: '',
        marginFlag: 'N', marginValue: '',
        onContractIndicator: 'C', pricingSource: 'REG',
        alternateSku: '', uomConversion: '1', customUom: '',
        hardSubType: '', hardSubValueProp: '',
        reasonCode: 'GEN', action: 'ADD',
      };
    },
    buildRowFromAssignment(_assignment: Assignment, _contractNum: string, division: string) {
      return config.buildBlankRow(division);
    },
    buildRowFromCheckedContract(contract: Contract, _customer: Customer, division: string) {
      return {
        co: '', divisionCode: (contract.divisionCode as string) || division || '',
        contractNumber: String(contract.contractNumber || contract.number || contract.id || ''),
        sku: '', cin: '', customItemDescription: '',
        priceMethod: 'FX', price: '', fixedPrice: '',
        marginFlag: 'N', marginValue: '',
        onContractIndicator: 'C', pricingSource: 'REG',
        alternateSku: '', uomConversion: '1', customUom: '',
        hardSubType: '', hardSubValueProp: '',
        reasonCode: 'GEN', action: 'ADD',
      };
    },
    buildRowFromCheckedAssignment(_assignment: Assignment, _contractNum: string, division: string) {
      return config.buildBlankRow(division);
    },
    buildRowFromItem(item: ContractItem, contractNum: string, division: string) {
      return {
        co: '', divisionCode: division || '',
        contractNumber: contractNum || '',
        sku: String(item.sku || ''), cin: '', customItemDescription: item.customDescription || '',
        priceMethod: item.priceMethodCode || 'FX',
        price: item.priceConstant != null ? String(item.priceConstant) : '',
        fixedPrice: item.fixedPrice != null ? String(item.fixedPrice) : '',
        marginFlag: item.useMarginFloor ? 'Y' : 'N',
        marginValue: item.marginFloorValue != null ? String(item.marginFloorValue) : '',
        onContractIndicator: item.onContractIndicatorCode || 'C',
        pricingSource: item.priceSource || 'REG',
        alternateSku: '', uomConversion: String(item.customUomConv || 1), customUom: item.customUomCode || '',
        hardSubType: '', hardSubValueProp: '',
        reasonCode: item.reasonCode || 'GEN', action: 'CHANGE',
      };
    },
    buildCsvLine(row: Record<string, string>) {
      return [row['co'], row['divisionCode'], row['contractNumber'], row['sku'], row['cin'], row['customItemDescription'],
        row['priceMethod'], row['price'], row['fixedPrice'], row['marginFlag'], row['marginValue'],
        row['onContractIndicator'], row['pricingSource'], row['alternateSku'], row['uomConversion'],
        row['customUom'], row['hardSubType'], row['hardSubValueProp'], row['reasonCode'], row['action']].join(',');
    },
  };
  return config;
}

function buildCreateContractConfig(): BlastTypeConfig {
  return {
    label: 'Create Contract',
    templateId: null,
    templateType: 'TARGETED_CONTRACT_CREATION',
    csvColumns: [
      { key: 'divisionCode', header: 'Div', width: '50px', placeholder: 'ATL' },
      { key: 'customerNumber', header: 'Customer#', placeholder: 'e.g. 5001001' },
      { key: 'billToId', header: 'Bill To', placeholder: '* = wildcard' },
      { key: 'shipToId', header: 'Ship To', placeholder: '* = wildcard' },
      { key: 'cloneFromDivisionCode', header: 'Clone Div', width: '60px' },
      { key: 'cloneFromContractNumber', header: 'Clone Ctr#', placeholder: 'e.g. 200100' },
      { key: 'copyItemsFromCloneContract', header: 'Copy Items', type: 'select', options: ['', 'Y', 'N'] },
      { key: 'startDate', header: 'Start Date', type: 'date' },
      { key: 'endDate', header: 'End Date', type: 'date' },
      { key: 'copyConsortia', header: 'Copy Consortia', type: 'select', options: ['', 'Y', 'N'] },
      { key: 'copyConsortiaFromDivisionCode', header: 'Consortia Div', width: '60px' },
      { key: 'copyConsortiaFromCustomerNumber', header: 'Consortia Cust#', placeholder: '' },
    ],
    csvHeader: 'Div,Customer Number,Bill To,Ship To,Clone From Div,Clone From Contract#,Copy Items,Start Date,End Date,Copy Consortia,Copy Consortia From Div,Copy Consortia From Customer#',
    csvFileName: 'create_contract',
    explorerTabs: ['contracts', 'customers', 'assignments'],
    blastSetNamePrefix: 'QA-CreateContract',
    buildBlankRow(division: string) {
      return {
        divisionCode: division || '', customerNumber: '',
        billToId: '', shipToId: '',
        cloneFromDivisionCode: '', cloneFromContractNumber: '',
        copyItemsFromCloneContract: '', startDate: todayStr(), endDate: oneYearStr(),
        copyConsortia: '', copyConsortiaFromDivisionCode: '', copyConsortiaFromCustomerNumber: '',
      };
    },
    buildRowFromSelection(contract: Contract, customer: Customer, division: string) {
      return {
        divisionCode: division || '',
        customerNumber: String(customer.masterCustomerNumber || customer.master || customer.customerNumber || customer.id || ''),
        billToId: String(customer.billTo || customer.billToId || ''),
        shipToId: String(customer.shipTo || customer.shipToId || ''),
        cloneFromDivisionCode: (contract.divisionCode as string) || division || '',
        cloneFromContractNumber: String(contract.contractNumber || contract.number || contract.id || ''),
        copyItemsFromCloneContract: 'Y', startDate: todayStr(), endDate: oneYearStr(),
        copyConsortia: '', copyConsortiaFromDivisionCode: '', copyConsortiaFromCustomerNumber: '',
      };
    },
    buildRowFromAssignment(assignment: Assignment, contractNum: string, division: string) {
      return {
        divisionCode: assignment.divisionCode || division || '',
        customerNumber: String(assignment.masterCustomerNumber || assignment.master || assignment.customerNumber || ''),
        billToId: String(assignment.billTo || assignment.billToId || ''),
        shipToId: String(assignment.shipTo || assignment.shipToId || ''),
        cloneFromDivisionCode: '', cloneFromContractNumber: contractNum || '',
        copyItemsFromCloneContract: '', startDate: todayStr(), endDate: oneYearStr(),
        copyConsortia: '', copyConsortiaFromDivisionCode: '', copyConsortiaFromCustomerNumber: '',
      };
    },
    buildRowFromCheckedContract(contract: Contract, customer: Customer, division: string) {
      return {
        divisionCode: resolveUuid(DIVISION_MAP, (customer.division as string) || (customer.divisionCode as string)) || division || '',
        customerNumber: String(customer.masterCustomerNumber || customer.master || customer.customerNumber || customer.id || ''),
        billToId: String(customer.billTo || customer.billToId || ''),
        shipToId: String(customer.shipTo || customer.shipToId || ''),
        cloneFromDivisionCode: (contract.divisionCode as string) || division || '',
        cloneFromContractNumber: String(contract.contractNumber || contract.number || contract.id || ''),
        copyItemsFromCloneContract: 'Y', startDate: todayStr(), endDate: oneYearStr(),
        copyConsortia: '', copyConsortiaFromDivisionCode: '', copyConsortiaFromCustomerNumber: '',
      };
    },
    buildRowFromCheckedAssignment(assignment: Assignment, contractNum: string, division: string) {
      return {
        divisionCode: assignment.divisionCode || division || '',
        customerNumber: String(assignment.masterCustomerNumber || assignment.master || assignment.customerNumber || ''),
        billToId: String(assignment.billTo || assignment.billToId || ''),
        shipToId: String(assignment.shipTo || assignment.shipToId || ''),
        cloneFromDivisionCode: '', cloneFromContractNumber: contractNum || '',
        copyItemsFromCloneContract: '', startDate: todayStr(), endDate: oneYearStr(),
        copyConsortia: '', copyConsortiaFromDivisionCode: '', copyConsortiaFromCustomerNumber: '',
      };
    },
    buildCsvLine(row: Record<string, string>) {
      return [row['divisionCode'], row['customerNumber'], row['billToId'], row['shipToId'],
        row['cloneFromDivisionCode'], row['cloneFromContractNumber'], row['copyItemsFromCloneContract'],
        row['startDate'], row['endDate'], row['copyConsortia'],
        row['copyConsortiaFromDivisionCode'], row['copyConsortiaFromCustomerNumber']].join(',');
    },
  };
}

@Injectable({ providedIn: 'root' })
export class ConfigService {
  readonly BLAST_TYPES: Record<BlastTypeKey, BlastTypeConfig> = {
    TARGETED_ASSIGN_CONTRACT: buildAssignContractConfig(),
    TARGETED_ADD_ITEM: buildAddItemConfig(),
    TARGETED_CONTRACT_CREATION: buildCreateContractConfig(),
  };

  readonly blastTypeKeys: BlastTypeKey[] = [
    'TARGETED_ASSIGN_CONTRACT',
    'TARGETED_ADD_ITEM',
    'TARGETED_CONTRACT_CREATION',
  ];

  activeBlastTypeKey = signal<BlastTypeKey>('TARGETED_ASSIGN_CONTRACT');

  get activeBlastType(): BlastTypeConfig {
    return this.BLAST_TYPES[this.activeBlastTypeKey()];
  }

  setActiveBlastType(key: BlastTypeKey): boolean {
    if (!this.BLAST_TYPES[key]) return false;
    this.activeBlastTypeKey.set(key);
    return true;
  }

  readonly divisions = ['ATL', 'BOS', 'CHI', 'DAL', 'LA', 'NY'];
}
