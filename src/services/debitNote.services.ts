// @ts-nocheck
// services/debitNote.service.ts
import { 
  DebitNote, 
  DebitNoteFilters, 
  DebitNoteApiResponse,
  ProcessDebitNoteDto,
  BulkProcessResult 
} from '../types/debitNote.types';
import { SERVER_URL } from '@/utils/constants';

const API_BASE = `${SERVER_URL}/reinsurance-treaties/debit-notes-treaties`;

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Accept': '*/*',
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` })
  };
};

class DebitNoteService {
  async getDebitNotes(filters: DebitNoteFilters): Promise<DebitNoteApiResponse> {
    try {
      const params = new URLSearchParams();
      
      if (filters.riskClass) params.append('RiskClass', filters.riskClass);
      if (filters.date1) params.append('Date1', filters.date1);
      if (filters.date2) params.append('Date2', filters.date2);
      if (filters.searchText) params.append('SearchText', filters.searchText);
      if (filters.searchField) params.append('SearchField', filters.searchField);
      if (filters.page) params.append('Page', filters.page.toString());
      if (filters.pageSize) params.append('PageSize', filters.pageSize.toString());
      
      const url = `${API_BASE}?${params.toString()}`;
      console.log('Fetching debit notes:', url);
      
      const response = await fetch(url, {
        method: 'GET',
        headers: getAuthHeaders(),
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      
      // Handle both array response and paginated response
      if (Array.isArray(data)) {
        return {
          items: data,
          totalItems: data.length,
          page: filters.page || 1,
          pageSize: filters.pageSize || 10,
          totalPages: Math.ceil(data.length / (filters.pageSize || 10)),
        };
      }
      
      return data;
    } catch (error) {
      console.error('Error fetching debit notes:', error);
      throw error;
    }
  }

  async getDebitNoteById(id: number): Promise<DebitNote> {
    try {
      const response = await fetch(`${API_BASE}/${id}`, {
        method: 'GET',
        headers: getAuthHeaders(),
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error(`Error fetching debit note ${id}:`, error);
      throw error;
    }
  }

  async processDebitNote(id: number, data: ProcessDebitNoteDto): Promise<DebitNote> {
    try {
      const response = await fetch(`${API_BASE}/${id}/process`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error(`Error processing debit note ${id}:`, error);
      throw error;
    }
  }

  async bulkProcessDebitNotes(ids: number[], notes?: string): Promise<BulkProcessResult> {
    try {
      const response = await fetch(`${API_BASE}/bulk-process`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ ids, notes }),
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error bulk processing debit notes:', error);
      throw error;
    }
  }

  async getDebitNotesByRiskClass(riskClass: string, page: number = 1, pageSize: number = 10): Promise<DebitNoteApiResponse> {
    return this.getDebitNotes({
      riskClass,
      page,
      pageSize,
    });
  }
}

export const debitNoteService = new DebitNoteService();