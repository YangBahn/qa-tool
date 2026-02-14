export interface Contract {
  contractHeaderRecordId?: string;
  sunriseContractNumber?: string;
  contractNumber?: string | number;
  number?: string | number;
  id?: string;
  contractLevelCode?: string;
  divisionCode?: string;
  division?: string;
  [key: string]: unknown;
}

export interface Customer {
  masterCustomerNumber?: string | number;
  master?: string | number;
  customerNumber?: string | number;
  id?: string;
  billTo?: string | number;
  billToId?: string | number;
  shipTo?: string | number;
  shipToId?: string | number;
  division?: string;
  divisionCode?: string;
  status?: string;
  customerStatusCode?: string;
  customerStatus?: string;
  [key: string]: unknown;
}

export interface Assignment {
  assignmentRecordId?: string;
  masterCustomerNumber?: string | number;
  master?: string | number;
  customerNumber?: string | number;
  sunriseContractNumber?: string;
  billTo?: string | number;
  billToId?: string | number;
  shipTo?: string | number;
  shipToId?: string | number;
  customerDivision?: string;
  division?: string;
  divisionCode?: string;
  effectiveStartDate?: string;
  effectiveStartTime?: string;
  startDate?: string;
  effectiveEndDate?: string;
  effectiveEndTime?: string;
  endDate?: string;
  status?: string;
  customerStatus?: string;
  [key: string]: unknown;
}

export interface ContractItem {
  id?: string;
  sku?: string | number;
  priceMethodCode?: string;
  priceConstant?: number;
  fixedPrice?: number;
  onContractIndicatorCode?: string;
  useMarginFloor?: boolean;
  marginFloorValue?: number;
  priceSource?: string;
  customDescription?: string;
  customUomConv?: number;
  customUomCode?: string;
  reasonCode?: string;
  cins?: CinMeta[];
  [key: string]: unknown;
}

export interface CinMeta {
  cin?: string;
  hardSubNotificationTypeCode?: string;
  hardSubValuePropCode?: string;
  hardSubValuePropDescription?: string;
}
