// @ts-nocheck
// hooks/useDebitNotes.ts
import { useCallback, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../features/store';
import {
  fetchDebitNotes,
  fetchDebitNoteById,
  processDebitNote,
  bulkProcessDebitNotes,
  clearSelectedItem,
  clearError,
  setFilters,
  resetFilters,
  setPage,
  setPageSize,
} from '../features/reducers/reinsuranceReducers/debitNoteSlice';
import { DebitNoteFilters, ProcessDebitNoteDto } from '../types/debitNote';

export const useDebitNotes = (autoFetch: boolean = true, initialFilters?: Partial<DebitNoteFilters>) => {
  const dispatch = useDispatch();
  const {
    items,
    selectedItem,
    loading,
    error,
    filters,
    pagination,
  } = useSelector((state: RootState) => state.debitNote);

  // Fetch debit notes
  const getDebitNotes = useCallback((newFilters?: DebitNoteFilters) => {
    const finalFilters = newFilters || filters;
    dispatch(fetchDebitNotes(finalFilters));
  }, [dispatch, filters]);

  // Get single debit note by ID
  const getDebitNoteById = useCallback((id: number) => {
    dispatch(fetchDebitNoteById(id));
  }, [dispatch]);

  // Process a single debit note
  const processSingleDebitNote = useCallback((id: number, data: ProcessDebitNoteDto) => {
    return dispatch(processDebitNote({ id, data })).unwrap();
  }, [dispatch]);

  // Bulk process debit notes
  const processMultipleDebitNotes = useCallback((ids: number[], notes?: string) => {
    return dispatch(bulkProcessDebitNotes({ ids, notes })).unwrap();
  }, [dispatch]);

  // Update filters
  const updateFilters = useCallback((newFilters: Partial<DebitNoteFilters>) => {
    dispatch(setFilters(newFilters));
    // Fetch with new filters
    dispatch(fetchDebitNotes({ ...filters, ...newFilters }));
  }, [dispatch, filters]);

  // Reset all filters
  const clearFilters = useCallback(() => {
    dispatch(resetFilters());
    dispatch(fetchDebitNotes({ page: 1, pageSize: 10 }));
  }, [dispatch]);

  // Change page
  const changePage = useCallback((page: number) => {
    dispatch(setPage(page));
    dispatch(fetchDebitNotes({ ...filters, page }));
  }, [dispatch, filters]);

  // Change page size
  const changePageSize = useCallback((pageSize: number) => {
    dispatch(setPageSize(pageSize));
    dispatch(fetchDebitNotes({ ...filters, pageSize, page: 1 }));
  }, [dispatch, filters]);

  // Clear selected item
  const clearSelected = useCallback(() => {
    dispatch(clearSelectedItem());
  }, [dispatch]);

  // Clear error
  const resetError = useCallback(() => {
    dispatch(clearError());
  }, [dispatch]);

  // Auto-fetch on mount
  useEffect(() => {
    if (autoFetch) {
      const initialFilter = { ...filters, ...initialFilters };
      dispatch(fetchDebitNotes(initialFilter));
    }
  }, [autoFetch, dispatch, initialFilters]);

  return {
    // Data
    debitNotes: items,
    selectedDebitNote: selectedItem,
    pagination,
    filters,
    
    // Status
    loading,
    error,
    
    // Actions
    getDebitNotes,
    getDebitNoteById,
    processDebitNote: processSingleDebitNote,
    processMultipleDebitNotes,
    updateFilters,
    clearFilters,
    changePage,
    changePageSize,
    clearSelected,
    resetError,
  };
};