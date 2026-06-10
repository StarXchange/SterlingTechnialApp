// @ts-nocheck
// slices/debitNoteSlice.ts
import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { debitNoteService } from "../../../services/debitNote.services";
import { 
  DebitNote, 
  DebitNoteState, 
  DebitNoteFilters,
  ProcessDebitNoteDto,
  BulkProcessResult 
} from '../../../types/debitNote.types';

const initialState: DebitNoteState = {
  items: [],
  selectedItem: null,
  loading: false,
  error: null,
  filters: {
    page: 1,
    pageSize: 10,
  },
  pagination: {
    page: 1,
    pageSize: 10,
    totalItems: 0,
    totalPages: 0,
  },
};

// Async Thunks
export const fetchDebitNotes = createAsyncThunk(
  'debitNote/fetchDebitNotes',
  async (filters: DebitNoteFilters, { rejectWithValue }) => {
    try {
      const response = await debitNoteService.getDebitNotes(filters);
      return response;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch debit notes');
    }
  }
);

export const fetchDebitNoteById = createAsyncThunk(
  'debitNote/fetchDebitNoteById',
  async (id: number, { rejectWithValue }) => {
    try {
      const response = await debitNoteService.getDebitNoteById(id);
      return response;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch debit note');
    }
  }
);

export const processDebitNote = createAsyncThunk(
  'debitNote/processDebitNote',
  async ({ id, data }: { id: number; data: ProcessDebitNoteDto }, { rejectWithValue, dispatch }) => {
    try {
      const response = await debitNoteService.processDebitNote(id, data);
      // Refresh the list after processing
      await dispatch(fetchDebitNotes({ page: 1, pageSize: 10 }));
      return response;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to process debit note');
    }
  }
);

export const bulkProcessDebitNotes = createAsyncThunk(
  'debitNote/bulkProcessDebitNotes',
  async ({ ids, notes }: { ids: number[]; notes?: string }, { rejectWithValue, dispatch }) => {
    try {
      const response = await debitNoteService.bulkProcessDebitNotes(ids, notes);
      // Refresh the list after bulk processing
      await dispatch(fetchDebitNotes({ page: 1, pageSize: 10 }));
      return response;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to bulk process debit notes');
    }
  }
);

const debitNoteSlice = createSlice({
  name: 'debitNote',
  initialState,
  reducers: {
    clearSelectedItem: (state) => {
      state.selectedItem = null;
    },
    clearError: (state) => {
      state.error = null;
    },
    setFilters: (state, action: PayloadAction<Partial<DebitNoteFilters>>) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    resetFilters: (state) => {
      state.filters = {
        page: 1,
        pageSize: 10,
      };
    },
    setPage: (state, action: PayloadAction<number>) => {
      state.filters.page = action.payload;
    },
    setPageSize: (state, action: PayloadAction<number>) => {
      state.filters.pageSize = action.payload;
      state.filters.page = 1;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Debit Notes
      .addCase(fetchDebitNotes.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDebitNotes.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.pagination = {
          page: action.payload.page,
          pageSize: action.payload.pageSize,
          totalItems: action.payload.totalItems,
          totalPages: action.payload.totalPages,
        };
      })
      .addCase(fetchDebitNotes.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Fetch Debit Note By ID
      .addCase(fetchDebitNoteById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDebitNoteById.fulfilled, (state, action) => {
        state.loading = false;
        state.selectedItem = action.payload;
      })
      .addCase(fetchDebitNoteById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Process Debit Note
      .addCase(processDebitNote.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(processDebitNote.fulfilled, (state, action) => {
        state.loading = false;
        // Update the item in the list
        const index = state.items.findIndex(item => item.id === action.payload.id);
        if (index !== -1) {
          state.items[index] = action.payload;
        }
      })
      .addCase(processDebitNote.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Bulk Process Debit Notes
      .addCase(bulkProcessDebitNotes.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(bulkProcessDebitNotes.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(bulkProcessDebitNotes.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { 
  clearSelectedItem, 
  clearError, 
  setFilters, 
  resetFilters,
  setPage,
  setPageSize,
} = debitNoteSlice.actions;

export default debitNoteSlice.reducer;