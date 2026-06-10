// src/services/reinsurance.service.ts
import axios from 'axios';
import { 
  FacultativeInwardPolicy, 
  PaginatedResponse, 
  ReinsuranceFilterParams,
  CreateFacultativeInwardDto,
  UpdateFacultativeInwardDto 
} from '../types/reinsurance';
import {SERVER_URL} from "../utils/constants"

const API_BASE_URL = SERVER_URL

class ReinsuranceService {
  private readonly baseUrl: string;

  constructor() {
    this.baseUrl = `${API_BASE_URL}/ReinsuranceFacIn`;
  }

  /**
   * Get all Facultative Inward policies with pagination and filtering
   */
  async getAllFacInPolicies(
    params: ReinsuranceFilterParams = {}
  ): Promise<PaginatedResponse<FacultativeInwardPolicy>> {
    try {
      const queryParams = new URLSearchParams();
      
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          queryParams.append(key, value.toString());
        }
      });

      // Set defaults if not provided
      if (!params.page) queryParams.append('page', '1');
      if (!params.pageSize) queryParams.append('pageSize', '50');
      if (!params.sortBy) queryParams.append('sortBy', 'TransDate');
      if (!params.sortDirection) queryParams.append('sortDirection', 'DESC');

      const url = `${this.baseUrl}?${queryParams.toString()}`;
      const response = await axios.get<PaginatedResponse<FacultativeInwardPolicy>>(url, {
        headers: {
          'accept': 'text/plain',
          'Content-Type': 'application/json'
        }
      });
      
      return response.data;
    } catch (error) {
      console.error('Error fetching facultative inward policies:', error);
      throw error;
    }
  }

  /**
   * Get a single Facultative Inward policy by policy number
   */
  async getFacInPolicy(policyNo: string, classType?: string): Promise<FacultativeInwardPolicy> {
    try {
      const queryParams = classType ? `?classType=${classType}` : '';
      const url = `${this.baseUrl}/${policyNo}${queryParams}`;
      const response = await axios.get<FacultativeInwardPolicy>(url, {
        headers: { 'accept': 'text/plain' }
      });
      return response.data;
    } catch (error) {
      console.error(`Error fetching policy ${policyNo}:`, error);
      throw error;
    }
  }

  /**
   * Create a new Facultative Inward policy
   */
  async createFacInPolicy(data: CreateFacultativeInwardDto): Promise<FacultativeInwardPolicy> {
    try {
      const response = await axios.post<FacultativeInwardPolicy>(this.baseUrl, data, {
        headers: {
          'accept': 'text/plain',
          'Content-Type': 'application/json'
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error creating facultative inward policy:', error);
      throw error;
    }
  }

  /**
   * Update an existing Facultative Inward policy
   */
  async updateFacInPolicy(
    policyNo: string, 
    data: UpdateFacultativeInwardDto
  ): Promise<FacultativeInwardPolicy> {
    try {
      const response = await axios.put<FacultativeInwardPolicy>(
        `${this.baseUrl}/${policyNo}`, 
        data,
        {
          headers: {
            'accept': 'text/plain',
            'Content-Type': 'application/json'
          }
        }
      );
      return response.data;
    } catch (error) {
      console.error(`Error updating policy ${policyNo}:`, error);
      throw error;
    }
  }
}

export default new ReinsuranceService();