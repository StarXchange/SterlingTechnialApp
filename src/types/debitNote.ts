// types/debitNote.types.ts

export interface DebitNote {
  id: number;
  debitNoteNumber: string;
  riskClass: string;
  treatyNumber: string;
  cedingCompany: string;
  premiumAmount: number;
  commissionAmount: number;
  netAmount: number;
  debitNoteDate: string;
  dueDate: string;
  status: 'Pending' | 'Processed' | 'Approved' | 'Rejected';
  processedBy?: string;
  processedOn?: string;
  notes?: string;
  submitBy: string;
  submitOn: string;
  modifiedBy: string | null;
  modifiedOn: string | null;
}

export interface DebitNoteFilters {
  riskClass?: string;
  date1?: string;
  date2?: string;
  searchText?: string;
  searchField?: string;
  page: number;
  pageSize: number;
}

export interface DebitNoteApiResponse {
  items: DebitNote[];
  totalItems: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ProcessDebitNoteDto {
  notes?: string;
  processedBy: string;
}

export interface DebitNoteState {
  items: DebitNote[];
  selectedItem: DebitNote | null;
  loading: boolean;
  error: string | null;
  filters: DebitNoteFilters;
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
}

export interface BulkProcessResult {
  success: boolean;
  message: string;
  processedCount: number;
  failedIds?: number[];
}