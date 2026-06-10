// types/treaty-proportion.types.ts
export interface TreatyProportion {
    propID: number;
    subriskID: string;
    partyID: string;
    underYr: number;
    premRate: number;
    comRate: number;
    profitComm: number;
    mgtExpenseRate: string;
    losslimitRate: string;
    portfolioPrem: string;
    portfolioLoss: string;
    a1: number;
    a2: string;
    tag: string;
    submitBy: string;
    submitOn: string;
    modifiedBy: string;
    modifiedOn: string;
  }

  

export interface NewTreatyProportionDto {
    underYr: string;
    mainClass: string;
    reInsuranceCo: string;
    portfolioPremiumProportion: number;
    commissionRate: number;
    profitCommissionProportion: number;
    mgtExpensesRate: number;
    lossExtinctionLimit: string;
    portfolioLossesProportion: number;
    businessShare: number;
  }
  
  export interface TreatyProportionFormData {
    subriskID: string;
    partyID: string;
    underYr: number;
    premRate: number;
    comRate: number;
    profitComm: number;
    mgtExpenseRate: string;
    losslimitRate: string;
    portfolioPrem: string;
    portfolioLoss: string;
    a1: number;
    a2: string;
    tag: string;
    submitBy: string;
  }
  
  export type TreatyProportionFilterOperator = 'contains' | 'equals' | 'startsWith' | 'endsWith';
  
  export interface TreatyProportionFilter {
    field: keyof TreatyProportion;
    operator: TreatyProportionFilterOperator;
    value: string;
    enabled: boolean;
  }
  
  export interface TreatyProportionPagination {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  }
  
  export interface TreatyProportionApiError {
    code: string;
    message: string;
    details?: Record<string, unknown>;
    status: number;
    timestamp: string;
  }
  
  export type TreatyProportionApiResult<T> = 
    | { success: true; data: T; status: number; timestamp: string }
    | { success: false; error: TreatyProportionApiError; status: number; timestamp: string };
  
  export interface TreatyProportionBulkOperationResult {
    success: boolean;
    message: string;
    affectedIds: number[];
    failedIds?: number[];
    errors?: TreatyProportionApiError[];
  }