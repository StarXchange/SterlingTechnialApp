//@ts-nocheck
//@ts-nocheck
import { createSlice, createAsyncThunk, type PayloadAction } from "@reduxjs/toolkit"
import apiCall from "../../../utils/api-call"
import axios from 'axios'
import type {
  UnderwritingState,
  Policy,
  CreatePolicyRequest,
  UpdatePolicyRequest,
  PolicyPaginationResponse,
  PolicySection,
  CalculatePolicyRiskItemsResponse,
  PolicyAggregateTotals,
  PolicyAdjustments,
  PolicyAdjustmentCalculations,
  ProRataCalculations,
  CompletePolicyCalculationResponse,
  CompletePolicyCalculationRequest,
  PolicyCalculationBreakdown,
  PolicyRiskItemUI,
  PolicySectionsSummary,
  AvailableCalculation,
  RenewalCalculationRequest,
} from "../../../types/underwriting"
import { decryptData } from "../../../utils/encrypt-utils"
import { SERVER_URL } from "../../../utils/constants" // Import SERVER_URL from constants

// Replicating logic from quotationSlice as requested
const API_BASE_URL = SERVER_URL // Use SERVER_URL from constants

const getAuthToken = () => {
  try {
    const encryptedToken = localStorage.getItem("token")
    if (!encryptedToken) return null
    return decryptData(encryptedToken)
  } catch (err) {
    console.warn("Failed to get token", err)
    return null
  }
}

const handleFetchError = async (res: Response) => {
  const text = await res.text().catch(() => "")
  throw new Error(text || `HTTP error! status: ${res.status}`)
}

// Logged fetch wrapper for debugging
const loggedFetch = async (url: string, options: RequestInit = {}) => {

  if (options.body) {

  }

  const response = await fetch(url, options)

  // Clone response to read it without consuming the stream
  const clonedResponse = response.clone()
  try {
    const data = await clonedResponse.json()
   
  } catch (e) {
   
  }

  return response
}

// ============================================================================
// ASYNC THUNKS
// ============================================================================

// Base URL for Underwriting Service
const UNDERWRITING_BASE_URL = SERVER_URL // Use SERVER_URL from constants

// Helper Endpoints
export const getBizShareType = createAsyncThunk<any[], void, { rejectValue: string }>(
  "underwriting/getBizShareType",
  async (_, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/accttype`, {
        method: "GET",
        headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}` },
      })
      if (!response.ok) await handleFetchError(response)
      return await response.json()
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to fetch business share types")
    }
  }
)

export const getPolBizType = createAsyncThunk<any[], void, { rejectValue: string }>(
  "underwriting/getPolBizType",
  async (_, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/biztype`, {
        method: "GET",
        headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}` },
      })
      if (!response.ok) await handleFetchError(response)
      return await response.json()
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to fetch policy business types")
    }
  }
)

// Add getBizSources thunk
export const getBizSources = createAsyncThunk<any[], void, { rejectValue: string }>(
  "underwriting/getBizSources",
  async (_, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/bizSource`, {
        method: "GET",
        headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}` },
      })
      if (!response.ok) await handleFetchError(response)
      const data = await response.json()
      return data
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to fetch business sources")
    }
  }
)

export const getEndorsementTypes = createAsyncThunk<string[], void, { rejectValue: string }>(
  "underwriting/getEndorsementTypes",
  async (_, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/endorsement/types`, {
        method: "GET",
        headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}` },
      })
      if (!response.ok) await handleFetchError(response)
      return await response.json()
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to fetch endorsement types")
    }
  }
)

export const getAdjustmentOptions = createAsyncThunk<any[], void, { rejectValue: string }>(
  "underwriting/getAdjustmentOptions",
  async (_, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/adjustment-options`, {
        method: "GET",
        headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}` },
      })
      if (!response.ok) await handleFetchError(response)
      return await response.json()
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to fetch adjustment options")
    }
  }
)

export const getMotorAdjustmentTypes = createAsyncThunk<any[], void, { rejectValue: string }>(
  "underwriting/getMotorAdjustmentTypes",
  async (_, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/motor/adjustment-types`, {
        method: "GET",
        headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}` },
      })
      if (!response.ok) await handleFetchError(response)
      return await response.json()
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to fetch motor adjustment types")
    }
  }
)

export const getCoinsuranceDistribution = createAsyncThunk<any[], string, { rejectValue: string }>(
  "underwriting/getCoinsuranceDistribution",
  async (policyNo, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      const response = await fetch(`${UNDERWRITING_BASE_URL}/DebitNotes/coinsurance/${encodeURIComponent(policyNo)}`, {
        method: "GET",
        headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}` },
      })
      if (!response.ok) await handleFetchError(response)
      return await response.json()
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to fetch coinsurance distribution")
    }
  }
)

export const getOccupations = createAsyncThunk<any[], void, { rejectValue: string }>(
  "underwriting/getOccupations",
  async (_, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/occupations`, {
        method: "GET",
        headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}` },
      })
      if (!response.ok) await handleFetchError(response)
      return await response.json()
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to fetch occupations")
    }
  }
)

export const getBusinessChannels = createAsyncThunk<any[], void, { rejectValue: string }>(
  "underwriting/getBusinessChannels",
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiCall.get(`${UNDERWRITING_BASE_URL}/PolicyAdmin/Buschannels`)
      return response.data
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to fetch business channels")
    }
  }
)

export const getSubChannels = createAsyncThunk<any[], string | undefined, { rejectValue: string }>(
  "underwriting/getSubChannels",
  async (branchId, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      // If branchId is provided, append it to the query string
      const url = branchId
        ? `${UNDERWRITING_BASE_URL}/PolicyAdmin/Subchannel?branchId=${branchId}`
        : `${UNDERWRITING_BASE_URL}/PolicyAdmin/Subchannel`

      const response = await fetch(url, {
        method: "GET",
        headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}` },
      })
      if (!response.ok) await handleFetchError(response)
      return await response.json()
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to fetch sub channels")
    }
  }
)

export const getSubriskFields = createAsyncThunk<any[], string, { rejectValue: string }>(
  "underwriting/getSubriskFields",
  async (riskID, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
   
      const response = await fetch(`${UNDERWRITING_BASE_URL}/subriskfieldsv2/${riskID}`, {
        method: "GET",
        headers: { accept: "*/*", Authorization: `Bearer ${AUTH_TOKEN}` },
      })

      if (!response.ok) await handleFetchError(response)
      const data = await response.json()
    
      return data
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to fetch sub-risk fields")
    }
  }
)

// Fetch policies
export const fetchPolicies = createAsyncThunk<
  PolicyPaginationResponse,
  {
    page?: number
    pageSize?: number
    sortBy?: string
    sortDirection?: string
    riskClass?: string
  },
  { rejectValue: string }
>("underwriting/fetchPolicies", async (args, { rejectWithValue }) => {
  try {
    const AUTH_TOKEN = getAuthToken();


    const { page = 1, pageSize = 50, sortBy = "TransDate", sortDirection = "DESC", riskClass = "" } = args
    let url = `${UNDERWRITING_BASE_URL}/PolicyAdmin?page=${page}&pageSize=${pageSize}&sortBy=${sortBy}&sortDirection=${sortDirection}`



    const response = await fetch(url, {
      method: "GET",
      headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}` },
    })



    if (!response.ok) await handleFetchError(response)
    const data = await response.json()



    return data as PolicyPaginationResponse
  } catch (error) {

    return rejectWithValue(error instanceof Error ? error.message : "Failed to fetch policies")
  }
})

// Get policy by policy number
export const getPolicyByNumber = createAsyncThunk<Policy, string, { rejectValue: string }>(
  "underwriting/getPolicyByNumber",
  async (policyNo, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/${encodeURIComponent(policyNo)}?proposalNo=${encodeURIComponent(policyNo)}`, {
        method: "GET",
        headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}` },
      })

      if (!response.ok) await handleFetchError(response)
      const data = await response.json()
      return data as Policy
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to fetch policy")
    }
  },
)

// Create new policy
export const createPolicy = createAsyncThunk<Policy, CreatePolicyRequest, { rejectValue: string }>(
  "underwriting/createPolicy",
  async (policyData, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin`, {
        method: "POST",
        headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify(policyData),
      })

      if (!response.ok) await handleFetchError(response)
      const data = await response.json()
      return data as Policy
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to create policy")
    }
  },
)

export const updatePolicy = createAsyncThunk(
  'underwritings/updatePolicy',
  async ({ proposalNo, policyData }: { proposalNo: string; policyData: UpdatePolicyRequest }, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      
      const response = await axios.put(
        `${UNDERWRITING_BASE_URL}/PolicyAdmin/${proposalNo}/renew`,
        {
          branchID: policyData.branchID,
          partyID: policyData.partyID,
          mktStaffID: policyData.mktStaffID,
          surname: policyData.surname,
          firstName: policyData.firstName,
          otherNames: policyData.otherNames,
          insAddress: policyData.insAddress,
          insMobilePhone: policyData.insMobilePhone,
          insEmail: policyData.insEmail,
          insOccupation: policyData.insOccupation,
          startDate: policyData.startDate,
          endDate: policyData.endDate,
          bizSource: policyData.bizSource,
          businessType: policyData.businessType,
          accountType: policyData.accountType,
          busChannel: policyData.busChannel,
          subChannel: policyData.subChannel,
          proportionRate: policyData.proportionRate,
          currency: policyData.currency,
          exRate: policyData.exRate,
          remarks: policyData.remarks,
          modifiedBy: policyData.modifiedBy
        },
        { 
          headers: { 
            'Authorization': `Bearer ${AUTH_TOKEN}`,
            'Content-Type': 'application/json'
          } 
        }
      )
      
      return response.data
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.errorMessage || 'Failed to renew policy')
    }
  }
)

// Delete policy
export const deletePolicy = createAsyncThunk<string, string, { rejectValue: string }>(
  "underwriting/deletePolicy",
  async (policyNo, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/${encodeURIComponent(policyNo)}?proposalNo=${encodeURIComponent(policyNo)}`, {
        method: "DELETE",
        headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}` },
      })

      if (!response.ok) await handleFetchError(response)
      return policyNo
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to delete policy")
    }
  },
)

// Renew policy
export const renewPolicy = createAsyncThunk<any, { policyNo: string; payload: any }, { rejectValue: string }>(
  "underwriting/renewPolicy",
  async ({ policyNo, payload }, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      // PUT /api/PolicyAdmin/{policyNo}/renew
      const response = await loggedFetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/${encodeURIComponent(policyNo)}/renew`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${AUTH_TOKEN}`,
        },
        body: JSON.stringify(payload),
      })
      if (!response.ok) await handleFetchError(response)
      const data = await response.json()
      return data
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to renew policy")
    }
  }
)

// --- CALCULATIONS ---

// 1. Calculate Risk Items
export const calculatePolicyRiskItems = createAsyncThunk<
  CalculatePolicyRiskItemsResponse,
  { subRisk?: string; riskItems: PolicyRiskItemUI[]; proportionRate?: number }, // Adjusted payload type to match likely usage
  { rejectValue: string }
>("underwriting/calculateRiskItems", async (data, { rejectWithValue }) => {
  try {
    const AUTH_TOKEN = getAuthToken()
    const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/calculate/risk-items`, {
      method: "POST",
      headers: { accept: "application/json", Authorization: `Bearer ${AUTH_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })

    if (!response.ok) await handleFetchError(response)
    const resData = await response.json()
    return resData as CalculatePolicyRiskItemsResponse
  } catch (error) {
    return rejectWithValue(error instanceof Error ? error.message : "Failed to calculate risk items")
  }
})

// 2. Calculate Section Aggregate (Single Section)
export const calculatePolicySectionAggregate = createAsyncThunk<
  PolicyAggregateTotals,
  PolicySection,
  { rejectValue: string }
>("underwriting/calculateSectionAggregate", async (section, { rejectWithValue }) => {
  try {
    const AUTH_TOKEN = getAuthToken()
    const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/calculate/section-aggregate`, {
      method: "POST",
      headers: { accept: "text/json", Authorization: `Bearer ${AUTH_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(section),
    })

    if (!response.ok) await handleFetchError(response)
    const data = await response.json()
    return data as PolicyAggregateTotals
  } catch (error) {
    return rejectWithValue(error instanceof Error ? error.message : "Failed to calculate section aggregate")
  }
})

// 3. Calculate Section Adjustment (Policy)
export const calculatePolicySectionAdjustment = createAsyncThunk<
  PolicyAdjustmentCalculations,
  { aggregatePremium: number } & PolicyAdjustments, // Use PolicyAdjustments from types/underwriting
  { rejectValue: string }
>(
  "underwriting/calculateSectionAdjustment",
  async (payload, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/calculate/section-adjustments`, {
        method: "POST",
        headers: { accept: "text/json", Authorization: `Bearer ${AUTH_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (!response.ok) await handleFetchError(response)
      const data = await response.json()
      return data as PolicyAdjustmentCalculations
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to calculate section adjustments")
    }
  },
)



// 6. Complete Calculation & Save
export const calculatePolicyComplete = createAsyncThunk<
  CompletePolicyCalculationResponse,
  { policyNo: string; calculationData: CompletePolicyCalculationRequest },
  { rejectValue: string }
>("underwriting/calculateComplete", async ({ policyNo, calculationData }, { rejectWithValue }) => {
  try {
    const AUTH_TOKEN = getAuthToken()
    const response = await loggedFetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/${encodeURIComponent(policyNo)}/calculate/fire/complete`, {
      method: "POST",
      headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(calculationData),
    })

    if (!response.ok) await handleFetchError(response)
    const data = await response.json()
    return data as CompletePolicyCalculationResponse
  } catch (error) {
    return rejectWithValue(error instanceof Error ? error.message : "Failed to perform complete calculation")
  }
})

// 6b. Complete Additional Calculation
export const calculateAdditionalPolicy = createAsyncThunk<
  CompletePolicyCalculationResponse,
  { policyNo: string; calculationData: CompletePolicyCalculationRequest },
  { rejectValue: string }
>("underwriting/calculateAdditional", async ({ policyNo, calculationData }, { rejectWithValue }) => {
  try {
    const AUTH_TOKEN = getAuthToken()
    // POST /api/PolicyAdmin/{policyNo}/calculations/fire/additional
    const response = await loggedFetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/${encodeURIComponent(policyNo)}/calculations/fire/additional`, {
      method: "POST",
      headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(calculationData),
    })

    if (!response.ok) await handleFetchError(response)
    const data = await response.json()
    return data as CompletePolicyCalculationResponse
  } catch (error) {
    return rejectWithValue(error instanceof Error ? error.message : "Failed to perform additional calculation")
  }
})

export const recalculatePolicyComplete = createAsyncThunk<
  CompletePolicyCalculationResponse,
  { policyNo: string; detailID: string; calculationData: CompletePolicyCalculationRequest },
  { rejectValue: string }
>("underwriting/recalculateComplete", async ({ policyNo, detailID, calculationData }, { rejectWithValue }) => {
  try {
    const AUTH_TOKEN = getAuthToken()
    // PUT /api/PolicyAdmin/calculations/fire/{detailID}
    const response = await loggedFetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/calculations/fire/${detailID}`, {
      method: "PUT",
      headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(calculationData),
    })

    if (!response.ok) await handleFetchError(response)
    const data = await response.json()
    return data as CompletePolicyCalculationResponse
  } catch (error) {
    return rejectWithValue(error instanceof Error ? error.message : "Failed to recalculate")
  }
})

// 7. Get Calculation Breakdown
export const getPolicyCalculationBreakdown = createAsyncThunk<
  PolicyCalculationBreakdown,
  { policyNo: string; detailID: string },
  { rejectValue: string }
>("underwriting/getCalculationBreakdown", async ({ policyNo, detailID }, { rejectWithValue }) => {
  try {
    const AUTH_TOKEN = getAuthToken()
    // GET /api/PolicyAdmin/{policyNo}/calculations/fire/{detailID}/breakdown
    const response = await loggedFetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/${encodeURIComponent(policyNo)}/calculations/fire/${detailID}/breakdown`, {
      method: "GET",
      headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}` },
    })

    if (!response.ok) await handleFetchError(response)
    const data = await response.json()
    return data as PolicyCalculationBreakdown
  } catch (error) {
    return rejectWithValue(error instanceof Error ? error.message : "Failed to get breakdown")
  }
})

// 8. Calculate Multi-Section Aggregate
export const calculatePolicyMultiSectionAggregate = createAsyncThunk<
  PolicyAggregateTotals,
  { adjustedSections: any[] },
  { rejectValue: string }
>(
  "underwriting/calculateMultiSectionAggregate",
  async (payload, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken();
      const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/calculate/aggregate-adjusted-sections`, {
        method: "POST",
        headers: { accept: "text/json", Authorization: `Bearer ${AUTH_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      if (!response.ok) await handleFetchError(response)
      const data = await response.json()
      return data
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : "Failed to calculate aggregate")
    }
  },
)

// 9. Apply Policy Adjustments
export const applyPolicyAdjustments = createAsyncThunk<
  any,
  { totalAggregatePremium: number; otherDiscountsRate: number; otherLoadingsRate: number },
  { rejectValue: string }
>(
  "underwriting/applyPolicyAdjustments",
  async (payload, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken();
      const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/calculate/proposal-adjustments`, {
        method: "POST",
        headers: { accept: "text/json", Authorization: `Bearer ${AUTH_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      if (!response.ok) await handleFetchError(response)
      const data = await response.json()
      return data
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : "Failed to apply adjustments")
    }
  },
)

// 10. Calculate Pro Rata
export const calculatePolicyProRata = createAsyncThunk<
  any,
  { netPremiumDue: number; coverDays: number },
  { rejectValue: string }
>(
  "underwriting/calculateProRata",
  async (payload, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken();
      const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/calculate/pro-rata`, {
        method: "POST",
        headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      if (!response.ok) await handleFetchError(response)
      const data = await response.json()
      return data
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : "Failed to calculate pro-rata")
    }
  },
)

// 11. Reverse Endorsement
export const reverseEndorsement = createAsyncThunk<
  any,
  { policyNo: string; payload: any },
  { rejectValue: string }
>(
  "underwriting/reverseEndorsement",
  async ({ policyNo, payload }, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken();
      // POST /api/PolicyAdmin/{proposalNo}/endorsement/reversal
      const response = await loggedFetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/${encodeURIComponent(policyNo)}/endorsement/reversal`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${AUTH_TOKEN}`,
        },
        body: JSON.stringify(payload),
      })
      if (!response.ok) await handleFetchError(response)
      const data = await response.json()
      return data
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to reverse endorsement")
    }
  }
)

// --- MOTOR CALCULATIONS ---

export const calculateMotorPolicyComplete = createAsyncThunk<
  PolicyMotorCalculationResponse,
  { policyNo: string; calculationData: PolicyMotorCalculationRequest },
  { rejectValue: string }
>("underwriting/calculateMotorComplete", async ({ policyNo, calculationData }, { rejectWithValue }) => {
  try {
    const AUTH_TOKEN = getAuthToken()
    const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/${encodeURIComponent(policyNo)}/calculate/motor/complete`, {
      method: "POST",
      headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(calculationData),
    })
    if (!response.ok) await handleFetchError(response)
    const data = await response.json()
    return data as PolicyMotorCalculationResponse
  } catch (error) {
    return rejectWithValue(error instanceof Error ? error.message : "Failed to calculate motor policy")
  }
})

export const recalculateMotorPolicyComplete = createAsyncThunk<
  PolicyMotorCalculationResponse,
  { policyNo: string; calculationData: PolicyMotorCalculationRequest },
  { rejectValue: string }
>("underwriting/recalculateMotorComplete", async ({ policyNo, calculationData }, { rejectWithValue }) => {
  try {
    const AUTH_TOKEN = getAuthToken()
    const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/${encodeURIComponent(policyNo)}/calculate/motor/complete`, {
      method: "PUT",
      headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(calculationData),
    })
    if (!response.ok) await handleFetchError(response)
    const data = await response.json()
    return data as PolicyMotorCalculationResponse
  } catch (error) {
    return rejectWithValue(error instanceof Error ? error.message : "Failed to recalculate motor policy")
  }
})

export const getMotorPolicyCalculationBreakdown = createAsyncThunk<
  PolicyMotorCalculationBreakdown,
  string,
  { rejectValue: string }
>("underwriting/getMotorCalculationBreakdown", async (policyNo, { rejectWithValue }) => {
  try {
    const AUTH_TOKEN = getAuthToken()
    const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/${encodeURIComponent(policyNo)}/motor/calculation/breakdown`, {
      method: "GET",
      headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}` },
    })
    if (!response.ok) await handleFetchError(response)
    const data = await response.json()
    return data as PolicyMotorCalculationBreakdown
  } catch (error) {
    return rejectWithValue(error instanceof Error ? error.message : "Failed to get motor breakdown")
  }
})

export const calculateMotorBasicPremium = createAsyncThunk(
  "underwriting/calculateMotorBasicPremium",
  async (payload: any, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      // /Quotation/motor/calculate/step1-basic-premium -> /api/PolicyAdmin/motor/calculate/step1-basic-premium
      const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/motor/calculate/step1-basic-premium`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${AUTH_TOKEN}` },
        body: JSON.stringify(payload),
      })
      if (!response.ok) await handleFetchError(response)
      return await response.json()
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to calculate basic premium")
    }
  }
)

export const applyMotorDiscounts = createAsyncThunk(
  "underwriting/applyMotorDiscounts",
  async (payload: any, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/motor/calculate/step2-apply-discounts`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${AUTH_TOKEN}` },
        body: JSON.stringify(payload),
      })
      if (!response.ok) await handleFetchError(response)
      return await response.json()
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to apply discounts")
    }
  }
)

export const applyMotorLoadings = createAsyncThunk(
  "underwriting/applyMotorLoadings",
  async (payload: any, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/motor/calculate/step3-apply-loadings`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${AUTH_TOKEN}` },
        body: JSON.stringify(payload),
      })
      if (!response.ok) await handleFetchError(response)
      return await response.json()
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to apply loadings")
    }
  }
)

export const calculateMotorFinalPremium = createAsyncThunk(
  "underwriting/calculateMotorFinalPremium",
  async (payload: any, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/motor/calculate/step4-final-premium`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${AUTH_TOKEN}` },
        body: JSON.stringify(payload),
      })
      if (!response.ok) await handleFetchError(response)
      return await response.json()
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to calculate final premium")
    }
  }
)

export const aggregateMotorVehicles = createAsyncThunk(
  "underwriting/aggregateMotorVehicles",
  async (payload: any, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/motor/calculate/step5-aggregate-vehicles`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${AUTH_TOKEN}` },
        body: JSON.stringify(payload),
      })
      if (!response.ok) await handleFetchError(response)
      return await response.json()
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to aggregate vehicles")
    }
  }
)

export const applyMotorProposalAdjustments = createAsyncThunk(
  "underwriting/applyMotorProposalAdjustments",
  async (payload: any, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/motor/calculate/step6-proposal-adjustments`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${AUTH_TOKEN}` },
        body: JSON.stringify(payload),
      })
      if (!response.ok) await handleFetchError(response)
      return await response.json()
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to apply proposal adjustments")
    }
  }
)

export const calculateMotorFinal = createAsyncThunk(
  "underwriting/calculateMotorFinal",
  async (payload: any, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/motor/calculate/step7-final-calculation`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${AUTH_TOKEN}` },
        body: JSON.stringify(payload),
      })
      if (!response.ok) await handleFetchError(response)
      return await response.json()
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to calculate final")
    }
  }
)

// Fetch Policy Endorsements
export const getPolicyEndorsements = createAsyncThunk<
  any[],
  string,
  { rejectValue: string }
>("underwriting/getPolicyEndorsements", async (policyNo, { rejectWithValue }) => {
  try {
    const AUTH_TOKEN = getAuthToken()
    const response = await loggedFetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/${encodeURIComponent(policyNo)}/endorsements`, {
      method: "GET",
      headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}` },
    })

    // If 404, return empty array (no endorsements found)
    if (response.status === 404) {
      return []
    }

    if (!response.ok) await handleFetchError(response)
    const data = await response.json()

    // Ensure we always return an array
    return Array.isArray(data) ? data : []
  } catch (error) {
    // Return empty array on error instead of rejecting
    console.warn("Failed to fetch endorsements:", error)
    return []
  }
})

// Calculate Endorsement (Fire)
export const calculateEndorsementFire = createAsyncThunk<
  any,
  { policyNo: string; endorsementData: any },
  { rejectValue: string }
>("underwriting/calculateEndorsementFire", async ({ policyNo, endorsementData }, { rejectWithValue }) => {
  try {
    const AUTH_TOKEN = getAuthToken()
    const response = await loggedFetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/${encodeURIComponent(policyNo)}/endorsement/fire`, {
      method: "POST",
      headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(endorsementData),
    })
    if (!response.ok) await handleFetchError(response)
    const data = await response.json()
    return data
  } catch (error) {
    return rejectWithValue(error instanceof Error ? error.message : "Failed to calculate endorsement")
  }
})



// ============================================================================
// INITIAL STATE & DUMMY DATA
// 11. Get Current Calculation
export const getPolicyCurrentCalculation = createAsyncThunk<
  CompletePolicyCalculationResponse,
  string, // policyNo
  { rejectValue: string }
>(
  "underwriting/getPolicyCurrentCalculation",
  async (policyNo, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken();
      const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/${policyNo}/calculation/current`, {
        method: "GET",
        headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}` },
      })
      if (!response.ok) await handleFetchError(response)
      const data = await response.json()
      return data
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : "Failed to fetch current calculation")
    }
  },
)

// 11.2 Get Sections Summary (missed in original file)
export const getSectionCalculationSummary = createAsyncThunk<
  PolicySectionsSummary,
  string,
  { rejectValue: string }
>(
  "underwriting/getSectionCalculationSummary",
  async (policyNo, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/${encodeURIComponent(policyNo)}/calculation/sections/summary`, {
        method: "GET",
        headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}` },
      })
      if (!response.ok) await handleFetchError(response)
      const data = await response.json()
      return data
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : "Failed to fetch section summary")
    }
  },
)


// 12. Fetch Policy Calculations List
export const fetchPolicyCalculations = createAsyncThunk<
  PolicyCalculationSummary[],
  string, // policyNo
  { rejectValue: string }
>(
  "underwriting/fetchPolicyCalculations",
  async (policyNo, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      // GET /api/PolicyAdmin/{policyNo}/calculations/fire
      const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/${encodeURIComponent(policyNo)}/calculations/fire`, {
        method: "GET",
        headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}` },
      })
      if (!response.ok) await handleFetchError(response)
      const data = await response.json()
      return data as PolicyCalculationSummary[]
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : "Failed to fetch policy calculations")
    }
  },
)


// 12. Fetch Policy Report (Print)
export const fetchPolicyReport = createAsyncThunk<string, string, { rejectValue: string }>(
  "underwriting/fetchPolicyReport",
  async (policyNo, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      // Assuming endpoint is similar to quote logic, possibly /Quotation/print/{policyNo}
      // Or /Quotation/report/{policyNo}
      // Based on typical patterns:
      const response = await fetch(`${API_BASE_URL}/Report/print/${policyNo}`, {
        method: "GET",
        headers: {
          accept: "application/json", // Expecting base64 string or URL
          Authorization: `Bearer ${AUTH_TOKEN}`,
        },
      })

      if (!response.ok) await handleFetchError(response)
      const data = await response.text() // Usually returns base64 string directly
      return data
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to fetch policy report")
    }
  },
)

// ============================================================================
// DEBIT NOTES
// ============================================================================

export const fetchDebitNotes = createAsyncThunk<any[], string, { rejectValue: string }>(
  "underwriting/fetchDebitNotes",
  async (policyNo, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      // TEMPORARY: Fetch all debit notes and filter locally
      const response = await fetch(`${UNDERWRITING_BASE_URL}/DebitNotes?PolicyNo=${encodeURIComponent(policyNo)}`, {
        method: "GET",
        headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}` },
      })
      if (!response.ok) await handleFetchError(response)
      const data = await response.json()

      // Return items from paginated response
      return data.items || [];
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to fetch debit notes")
    }
  }
)

export const getDebitNoteMapping = createAsyncThunk<any, { policyNo: string; detailID: string }, { rejectValue: string }>(
  "underwriting/getDebitNoteMapping",
  async ({ policyNo, detailID }, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      // GET /api/DebitNotes/map-policy/{policyNo}?detailID={detailID}
      const response = await fetch(`${UNDERWRITING_BASE_URL}/DebitNotes/map-policy/${encodeURIComponent(policyNo)}?detailID=${detailID}`, {
        method: "GET",
        headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}` },
      })
      if (!response.ok) await handleFetchError(response)
      return await response.json()
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to fetch debit note mapping")
    }
  }
)

export const createDebitNote = createAsyncThunk<any, any, { rejectValue: string }>(
  "underwriting/createDebitNote",
  async (noteData, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      // POST /api/DebitNotes
      const response = await fetch(`${UNDERWRITING_BASE_URL}/DebitNotes`, {
        method: "POST",
        headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify(noteData),
      })
      if (!response.ok) await handleFetchError(response)
      return await response.json()
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to create debit note")
    }
  }
)

export const fetchDebitNoteById = createAsyncThunk<any, string, { rejectValue: string }>(
  "underwriting/fetchDebitNoteById",
  async (dncnNo, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      const response = await fetch(`${UNDERWRITING_BASE_URL}/DebitNotes/${encodeURIComponent(dncnNo)}`, {
        method: "GET",
        headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}` },
      })
      if (!response.ok) await handleFetchError(response)
      return await response.json()
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to fetch debit note")
    }
  }
)

export const updateDebitNote = createAsyncThunk<any, { dncnNo: string; noteData: any }, { rejectValue: string }>(
  "underwriting/updateDebitNote",
  async ({ dncnNo, noteData }, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      const response = await fetch(`${UNDERWRITING_BASE_URL}/DebitNotes/${encodeURIComponent(dncnNo)}`, {
        method: "PUT",
        headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify(noteData),
      })
      if (!response.ok) await handleFetchError(response)
      return await response.json()
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to update debit note")
    }
  }
)

export const deleteDebitNote = createAsyncThunk<any, string, { rejectValue: string }>(
  "underwriting/deleteDebitNote",
  async (dncnNo, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      const response = await fetch(`${UNDERWRITING_BASE_URL}/DebitNotes/${encodeURIComponent(dncnNo)}`, {
        method: "DELETE",
        headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}` },
      })
      if (!response.ok) await handleFetchError(response)
      return { dncnNo } // Return the deleted ID for state update
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to delete debit note")
    }
  }
)

export const recalculateDebitNote = createAsyncThunk<any, any, { rejectValue: string }>(
  "underwriting/recalculateDebitNote",
  async (noteData, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      // POST /api/DebitNotes/recalculate
      const response = await fetch(`${UNDERWRITING_BASE_URL}/DebitNotes/recalculate`, {
        method: "POST",
        headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify(noteData),
      })
      if (!response.ok) await handleFetchError(response)
      return await response.json()
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to recalculate debit note")
    }
  }
)

export const calculateCoinsurance = createAsyncThunk<
  any,
  any,
  { rejectValue: string }
>(
  "underwriting/calculateCoinsurance",
  async (payload, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken();
      const response = await fetch(`${UNDERWRITING_BASE_URL}/DebitNotes/calculatecoinsurance`, {
        method: "POST",
        headers: {
          accept: "text/plain",
          Authorization: `Bearer ${AUTH_TOKEN}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) await handleFetchError(response);
      return await response.json();
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to calculate coinsurance");
    }
  }
)








export const calculateAndSaveMotor = createAsyncThunk(
  "underwriting/calculateAndSaveMotor",
  async ({ policyNo, calculationData }: { policyNo: string; calculationData: any }, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken();
      const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/${policyNo}/calculate/motor/complete`, {
        method: "POST",
        headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify(calculationData),
      });
      if (!response.ok) await handleFetchError(response);
      return await response.json();
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to calculate and save motor");
    }
  }
);

export const recalculateMotor = createAsyncThunk(
  "underwriting/recalculateMotor",
  async ({ policyNo, calculationData }: { policyNo: string; calculationData: any }, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken();
      const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/${policyNo}/calculate/motor/complete`, {
        method: "PUT",
        headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify(calculationData),
      });
      if (!response.ok) await handleFetchError(response);
      return await response.json();
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to recalculate motor");
    }
  }
);

export const getMotorCalculationBreakdown = createAsyncThunk(
  "underwriting/getMotorCalculationBreakdown",
  async (policyNo: string, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken();
      const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/${policyNo}/motor/calculation/breakdown`, {
        method: "GET",
        headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}` },
      });
      if (!response.ok) await handleFetchError(response);
      return await response.json();
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to get motor breakdown");
    }
  }
);


// ============================================================================
// RENEWALS
// ============================================================================

export const getPreviousPolicyFireCalculationBreakdown = createAsyncThunk<
  PolicyCalculationBreakdown,
  { policyNo: string; detailID?: string },
  { rejectValue: string }
>("underwriting/getPreviousPolicyFireCalculationBreakdown", async ({ policyNo, detailID }, { rejectWithValue }) => {
  try {
    const AUTH_TOKEN = getAuthToken()
    let url = `${UNDERWRITING_BASE_URL}/PolicyAdmin/${encodeURIComponent(policyNo)}/calculations/fire/${detailID}/breakdown`
    // If detailID is not provided, we might fallback or error, but type definition says detailID is optional?
    // Actually, for renewal list item click, detailID IS provided.
    // If detailID is undefined, fallback to standard breakdown?
    if (!detailID) {
      url = `${UNDERWRITING_BASE_URL}/PolicyAdmin/${encodeURIComponent(policyNo)}/calculation/breakdown`
    }

    const response = await fetch(url, {
      method: "GET",
      headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}` },
    })
    if (!response.ok) await handleFetchError(response)
    const data = await response.json()
    return data as PolicyCalculationBreakdown
  } catch (error) {
    return rejectWithValue(error instanceof Error ? error.message : "Failed to fetch previous calculation breakdown")
  }
})

export const getRenewalAvailableCalculations = createAsyncThunk<
  AvailableCalculation[],
  string, // originalPolicyNo
  { rejectValue: string }
>("underwriting/getRenewalAvailableCalculations", async (originalPolicyNo, { rejectWithValue }) => {
  try {
    const AUTH_TOKEN = getAuthToken()
    // GET /api/PolicyAdmin/{originalPolicyNo}/renewal/available-calculations
    const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/${encodeURIComponent(originalPolicyNo)}/renewal/available-calculations`, {
      method: "GET",
      headers: { accept: "text/plain", Authorization: `Bearer ${AUTH_TOKEN}` },
    })
    if (!response.ok) await handleFetchError(response)
    const data = await response.json()
    return data as AvailableCalculation[]
  } catch (error) {
    return rejectWithValue(error instanceof Error ? error.message : "Failed to fetch renewal calculations")
  }
})

export const calculateRenewalFire = createAsyncThunk(
  "underwriting/calculateRenewalFire",
  async ({ proposalNo, calculationData }: { proposalNo: string; calculationData: RenewalCalculationRequest }, { rejectWithValue }) => {
    try {
      const AUTH_TOKEN = getAuthToken()
      // POST /api/PolicyAdmin/{proposalNo}/calculations/fire/renewal
      const response = await fetch(`${UNDERWRITING_BASE_URL}/PolicyAdmin/${encodeURIComponent(proposalNo)}/calculations/fire/renewal`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${AUTH_TOKEN}` },
        body: JSON.stringify(calculationData),
      })
      if (!response.ok) await handleFetchError(response)
      return await response.json()
    } catch (error) {
      return rejectWithValue(error instanceof Error ? error.message : "Failed to calculate renewal")
    }
  }
)

// ============================================================================

const DUMMY_PRODUCTS = [
  { value: "1", label: "STANDARD FIRE POLICY" },
  { value: "2", label: "PRIVATE DWELLING FIRE & SPECIAL PERILS" },
  // ... (keeping shortened for brevity if desired, but good to have)
  { value: "3", label: "PRIVATE DWELLING HOUSE HOLDERS/OWNER BETTER HOME GUARD" },
  { value: "4", label: "BUSINESS FIRE & SPECIAL PERILS" },
  { value: "5", label: "BUSINESS FIRE & SPECIAL PERILS - DECLARATION POLICY" },
  { value: "6", label: "FIRE CONSEQUENTIAL LOSS" },
  { value: "7", label: "COMBINED FIRE & BURGLARY" },
  { value: "8", label: "TERRORISM & POLITICAL RISKS" },
]

const DUMMY_BRANCHES = [
  { value: "ABA", label: "ABA" },
  { value: "ABUJA", label: "ABUJA" },
  { value: "HEAD_OFFICE", label: "HEAD OFFICE" },
  { value: "IKEJA", label: "IKEJA" },
  { value: "LAGOS_ISLAND", label: "LAGOS ISLAND" },
]

const DUMMY_AGENTS = [
  { value: "1", label: "Direct Sales Team" },
]

const DUMMY_BUSINESS_SOURCE = [
  { value: "DIRECT", label: "DIRECT" },
  { value: "BROKERS", label: "BROKERS" },
]

const DUMMY_BUSINESS_TYPE = [
  { value: "DIRECT_NO_COIN", label: "DIRECT With OUT COINSURANCE" },
]

const DUMMY_ACCOUNT_TYPE = [
  { value: "100_PERCENT", label: "100% Accounting" },
]

const DUMMY_BUS_CHANNELS = [
  { value: "LAGOS", label: "LAGOS" },
]

const DUMMY_SUB_CHANNELS = [
  { value: "AGENTS", label: "AGENTS" },
]

const DUMMY_CURRENCY = [
  { value: "NAIRA", label: "NAIRA" },
  { value: "USD", label: "USD" },
]

const DUMMY_OCCUPATIONS = [
  { value: "RESIDENTIAL", label: "Residential buildings" },
  { value: "OFFICE", label: "Office buildings" },
]

const DUMMY_RISK_CLASSIFICATIONS = [
  { value: "RESIDENTIAL", label: "Residential and office buildings" },
]

const DUMMY_SECTIONS = [
  { value: "BUILDING", label: "BUILDING" },
  { value: "CONTENTS", label: "CONTENTS" },
]

const DUMMY_RISK_SMI = [
  { value: "SMI001", label: "Building Structure" },
]

const DUMMY_MARKETING_STAFFS = [
  { id: "1", name: "John Smith", email: "john.smith@company.com" },
]


const initialState: UnderwritingState = {
  policies: [],
  currentPolicy: null,
  currentCalculation: null,
  calculationBreakdown: null,
  sectionsSummary: null,
  calculationHistory: [],
  sections: [],
  selectedRiskFilter: null,


  currentDebitNoteMapping: null,
  availableCalculations: [], // Added for renewal list

  // Motor State
  motorVehicles: [],
  currentMotorCalculation: null,
  motorCalculationBreakdown: null,

  agents: DUMMY_AGENTS,
  businessSource: DUMMY_BUSINESS_SOURCE,
  bizSources: [], // Add this for fetched business sources
  businessType: DUMMY_BUSINESS_TYPE,
  accountType: DUMMY_ACCOUNT_TYPE,
  busChannels: [], // Fetched via API
  subChannels: [], // Fetched via API
  currency: DUMMY_CURRENCY,
  occupations: DUMMY_OCCUPATIONS,
  riskClassifications: DUMMY_RISK_CLASSIFICATIONS,
  sectionsList: DUMMY_SECTIONS,
  riskSMI: DUMMY_RISK_SMI,
  adjustmentOptions: null,
  motorAdjustmentOptions: null,
  endorsementTypes: [],
  loading: {
    fetchPolicies: false,
    fetchPolicy: false,
    createPolicy: false,
    updatePolicy: false,
    deletePolicy: false,
    calculateRiskItems: false,
    calculateSectionAggregate: false,
    calculateSectionAdjustment: false,
    calculateGeneric: false,
    fetchReport: false,

    // Motor Loading
    calculateMotor: false,
    fetchMotorCalculation: false,
  },
  success: {
    createPolicy: false,
    updatePolicy: false,
    deletePolicy: false,
    calculateRiskItems: false,
    calculateGeneric: false,
    fetchReport: false,

    // Motor Success
    calculateMotor: false,
  },
  error: {
    fetchPolicies: null,
    fetchPolicy: null,
    createPolicy: null,
    updatePolicy: null,
    deletePolicy: null,
    calculateRiskItems: null,
    calculateSectionAggregate: null,
    calculateSectionAdjustment: null,
    calculateGeneric: null,
    fetchReport: null,

    // Motor Errors
    calculateMotor: null,
    fetchMotorCalculation: null,
  },
  pagination: {
    page: 1,
    pageSize: 50,
    totalCount: 0,
    totalPages: 0,
    hasNext: false,
    hasPrevious: false,
  },
  searchTerm: "",
  activeTab: "overview",
}


const underwritingSlice = createSlice({
  name: "underwriting",
  initialState,
  reducers: {
    setSearchTerm: (state, action: PayloadAction<string>) => {
      state.searchTerm = action.payload
    },
    setActiveTab: (state, action: PayloadAction<string>) => {
      state.activeTab = action.payload
    },
    setCurrentPolicy: (state, action: PayloadAction<Policy | null>) => {
      state.currentPolicy = action.payload
      // Reset generic and motor states when switching policy
      state.currentCalculation = null
      state.calculationBreakdown = null
      state.currentMotorCalculation = null
      state.motorCalculationBreakdown = null
      state.motorVehicles = []
    },
    setSelectedRiskFilter: (state, action: PayloadAction<string | null>) => {
      state.selectedRiskFilter = action.payload
    },
    setSections: (state, action: PayloadAction<PolicySection[]>) => {
      state.sections = action.payload
    },
    setCurrentCalculation: (state, action: PayloadAction<CompletePolicyCalculationResponse | null>) => {
      state.currentCalculation = action.payload
    },
    setCalculationBreakdown: (state, action: PayloadAction<PolicyCalculationBreakdown | null>) => {
      state.calculationBreakdown = action.payload
    },
    setSectionsSummary: (state, action: PayloadAction<PolicySectionsSummary | null>) => {
      state.sectionsSummary = action.payload
    },
    // Motor Reducers
    setMotorVehicles: (state, action: PayloadAction<PolicyMotorVehicleUI[]>) => {
      state.motorVehicles = action.payload
    },
    addMotorVehicle: (state, action: PayloadAction<PolicyMotorVehicleUI>) => {
      state.motorVehicles.push(action.payload)
      state.currentMotorCalculation = null // Reset calculation on change
    },
    updateMotorVehicle: (state, action: PayloadAction<PolicyMotorVehicleUI>) => {
      const index = state.motorVehicles.findIndex((v) => v.uiId === action.payload.uiId)
      if (index !== -1) {
        state.motorVehicles[index] = action.payload
      }
      state.currentMotorCalculation = null // Reset calculation on change
    },
    removeMotorVehicle: (state, action: PayloadAction<string>) => {
      state.motorVehicles = state.motorVehicles.filter((v) => v.uiId !== action.payload)
      state.currentMotorCalculation = null // Reset calculation on change
    },
    clearMessages: (state) => {
      state.success = {
        createPolicy: false,
        updatePolicy: false,
        deletePolicy: false,
        calculateRiskItems: false,
        calculateGeneric: false,
        fetchReport: false,
        calculateMotor: false,
      }
      state.error = {
        fetchPolicies: null,
        fetchPolicy: null,
        createPolicy: null,
        updatePolicy: null,
        deletePolicy: null,
        calculateRiskItems: null,
        calculateSectionAggregate: null,
        calculateSectionAdjustment: null,
        calculateGeneric: null,
        fetchReport: null,
        calculateMotor: null,
        fetchMotorCalculation: null,
      }
    },
  },
  extraReducers: (builder) => {
    // Fetch Policies
    builder.addCase(fetchPolicies.pending, (state) => {
      state.loading.fetchPolicies = true
      state.error.fetchPolicies = null
    })
    builder.addCase(fetchPolicies.fulfilled, (state, action) => {
      state.loading.fetchPolicies = false
      // Map proposalNo to policyNo since API returns Quotation structure
      state.policies = action.payload.items.map((item: any) => ({
        ...item,
        policyNo: item.proposalNo || item.policyNo,
      }))
      state.pagination = {
        page: action.payload.page,
        pageSize: action.payload.pageSize,
        totalCount: action.payload.totalCount,
        totalPages: action.payload.totalPages,
        hasNext: action.payload.hasNext,
        hasPrevious: action.payload.hasPrevious,
      }
    })
    builder.addCase(fetchPolicies.rejected, (state, action) => {
      state.loading.fetchPolicies = false
      state.error.fetchPolicies = action.payload as string
    })

    // Renewal Available Calculations
    builder.addCase(getRenewalAvailableCalculations.pending, (state) => {
      state.loading.fetchPolicies = true // Reusing policy loading or add specific? Reusing is fine for now
      state.availableCalculations = []
    })
    builder.addCase(getRenewalAvailableCalculations.fulfilled, (state, action) => {
      state.loading.fetchPolicies = false
      state.availableCalculations = action.payload
    })
    builder.addCase(getRenewalAvailableCalculations.rejected, (state, action) => {
      state.loading.fetchPolicies = false
      state.availableCalculations = []
      // console.error("Renewal fetch failed", action.payload)
    })

    // Get Policy
    builder.addCase(getPolicyByNumber.fulfilled, (state, action) => {
      // Map proposalNo to policyNo
      state.currentPolicy = {
        ...action.payload,
        policyNo: action.payload.proposalNo || action.payload.policyNo,
      } as any
    })

    // Create Policy
    builder.addCase(createPolicy.pending, (state) => {
      state.loading.createPolicy = true
      state.success.createPolicy = false
      state.error.createPolicy = null
    })
    builder.addCase(createPolicy.fulfilled, (state, action) => {
      state.loading.createPolicy = false
      state.success.createPolicy = true
      if (!state.policies.find((p) => p.policyNo === action.payload.policyNo)) {
        state.policies.unshift(action.payload)
      }
      state.currentPolicy = action.payload
    })
    builder.addCase(createPolicy.rejected, (state, action) => {
      state.loading.createPolicy = false
      state.error.createPolicy = action.payload as string
    })

    // Update Policy
    builder.addCase(updatePolicy.pending, (state) => {
      state.loading.updatePolicy = true
      state.success.updatePolicy = false
      state.error.updatePolicy = null
    })
    builder.addCase(updatePolicy.fulfilled, (state, action) => {
      state.loading.updatePolicy = false
      state.success.updatePolicy = true
      const index = state.policies.findIndex((p) => p.policyNo === action.payload.policyNo)
      if (index !== -1) {
        state.policies[index] = action.payload
      }
      state.currentPolicy = action.payload
    })
    builder.addCase(updatePolicy.rejected, (state, action) => {
      state.loading.updatePolicy = false
      state.error.updatePolicy = action.payload as string
    })

    // Delete Policy
    builder.addCase(deletePolicy.fulfilled, (state, action) => {
      state.policies = state.policies.filter((p) => p.policyNo !== action.payload)
      if (state.currentPolicy?.policyNo === action.payload) {
        state.currentPolicy = null
      }
      if (state.currentPolicy?.policyNo === action.payload) {
        state.currentPolicy = null
      }
    })

    // Renew Policy
    builder.addCase(renewPolicy.pending, (state) => {
      state.loading.createPolicy = true
      state.success.createPolicy = false
      state.error.createPolicy = null
    })
    builder.addCase(renewPolicy.fulfilled, (state, action) => {
      state.loading.createPolicy = false
      state.success.createPolicy = true
      if (!state.policies.find((p) => p.policyNo === action.payload.policyNo)) {
        state.policies.unshift(action.payload)
      }
      state.currentPolicy = action.payload
    })
    builder.addCase(renewPolicy.rejected, (state, action) => {
      state.loading.createPolicy = false
      state.error.createPolicy = action.payload as string
    })

    // Calculate Complete
    builder.addCase(calculatePolicyComplete.pending, (state) => {
      state.loading.calculate = true
      state.success.calculate = false
      state.error.calculate = null
    })
    builder.addCase(calculatePolicyComplete.fulfilled, (state, action) => {
      state.loading.calculate = false
      state.success.calculate = true
      state.currentCalculation = action.payload
    })
    builder.addCase(calculatePolicyComplete.rejected, (state, action) => {
      state.loading.calculate = false
      state.error.calculate = action.payload as string
    })

    // Calculate Renewal Fire
    builder.addCase(calculateRenewalFire.pending, (state) => {
      state.loading.calculate = true
      state.success.calculate = false
      state.error.calculate = null
    })
    builder.addCase(calculateRenewalFire.fulfilled, (state, action) => {
      state.loading.calculate = false
      state.success.calculate = true
      state.currentCalculation = action.payload
    })
    builder.addCase(calculateRenewalFire.rejected, (state, action) => {
      state.loading.calculate = false
      state.error.calculate = action.payload as string
    })

    // Calculate Endorsement Fire
    builder.addCase(calculateEndorsementFire.pending, (state) => {
      state.loading.calculate = true
      state.success.calculate = false
      state.error.calculate = null
    })
    builder.addCase(calculateEndorsementFire.fulfilled, (state, action) => {
      state.loading.calculate = false
      state.success.calculate = true
      state.currentCalculation = action.payload
    })
    builder.addCase(calculateEndorsementFire.rejected, (state, action) => {
      state.loading.calculate = false
      state.error.calculate = action.payload as string
    })


    // Recalculate
    builder.addCase(recalculatePolicyComplete.pending, (state) => {
      state.loading.calculate = true
    })
    builder.addCase(recalculatePolicyComplete.fulfilled, (state, action) => {
      state.loading.calculate = false
      state.success.calculate = true
      state.currentCalculation = action.payload
    })

    // Get Breakdown
    builder.addCase(getPolicyCalculationBreakdown.fulfilled, (state, action) => {
      state.calculationBreakdown = action.payload
    })

    // Get Current Calculation
    builder.addCase(getPolicyCurrentCalculation.pending, (state) => {
      state.loading.fetchCalculation = true
    })
    builder.addCase(getPolicyCurrentCalculation.fulfilled, (state, action) => {
      state.loading.fetchCalculation = false
      state.currentCalculation = action.payload
    })
    builder.addCase(getPolicyCurrentCalculation.rejected, (state, action) => {
      state.loading.fetchCalculation = false
      state.error.fetchCalculation = action.payload as string
    })

    // Risk Items
    builder.addCase(calculatePolicyRiskItems.pending, (state) => {
      state.loading.calculateRiskItems = true
      state.error.calculateRiskItems = null
    })
    builder.addCase(calculatePolicyRiskItems.fulfilled, (state) => {
      state.loading.calculateRiskItems = false
      state.success.calculateRiskItems = true
    })
    builder.addCase(calculatePolicyRiskItems.rejected, (state, action) => {
      state.loading.calculateRiskItems = false
      state.error.calculateRiskItems = action.payload as string
    })

    // Fetch Policy Report
    builder.addCase(fetchPolicyReport.pending, (state) => {
      state.loading.fetchPolicyReport = true
      state.success.fetchPolicyReport = false
      state.error.fetchPolicyReport = null
    })
    builder.addCase(fetchPolicyReport.fulfilled, (state, action) => {
      state.loading.fetchPolicyReport = false
      state.success.fetchPolicyReport = true
      // Store report if needed, or just handle success
      // state.policyReport = action.payload;
    })
    builder.addCase(fetchPolicyReport.rejected, (state, action) => {
      state.loading.fetchPolicyReport = false
      state.error.fetchPolicyReport = action.payload as string
    })


    // Helper Endpoints
    builder.addCase(getPolBizType.fulfilled, (state, action) => {
      state.businessType = action.payload.map((item: any) => ({
        value: item.value,
        label: item.text,
      }))
    })
    builder.addCase(getBizShareType.fulfilled, (state, action) => {
      state.accountType = action.payload.map((item: any) => ({
        value: item.value,
        label: item.text,
      }))
    })
   // In underwritingSlice.ts, update the getBizSources.fulfilled case:
builder.addCase(getBizSources.fulfilled, (state, action) => {  
  // Map the API response - the API returns {text, value} format
  state.bizSources = action.payload.map((item: any) => ({
    value: item.value,  // "DIRECT", "AGENTS", etc.
    label: item.text,   // "DIRECT", "AGENTS", etc.
  }))
})
    builder.addCase(getBusinessChannels.fulfilled, (state, action) => {
      state.busChannels = action.payload.map((item: any) => ({
        value: item.channelID,
        label: item.channels,
      }))
    })
    builder.addCase(getSubChannels.fulfilled, (state, action) => {
      state.subChannels = action.payload.map((item: any) => ({
        // Use mktGroupID as value, groupName/groupHead/description as label
        value: item.mktGroupID,
        label: item.groupName || item.groupHead || item.description || item.mktGroupID,
      }))
    })



    // Dynamic Adjustment Options
    builder.addCase(getAdjustmentOptions.fulfilled, (state, action) => {
      state.adjustmentOptions = action.payload as any
    })
    builder.addCase(getEndorsementTypes.fulfilled, (state, action) => {
      state.endorsementTypes = action.payload
    })
    builder.addCase(getMotorAdjustmentTypes.fulfilled, (state, action) => {
      state.motorAdjustmentOptions = action.payload as any
    })
    builder.addCase(getOccupations.fulfilled, (state, action) => {
      state.occupations = action.payload.map((item: any) => ({
        value: item.occupation,
        label: item.occupation,
      }))
    })

    // --- MOTOR EXTRA REDUCERS ---

    // Calculate Motor Complete
    builder.addCase(calculateMotorPolicyComplete.pending, (state) => {
      state.loading.calculateMotor = true
      state.error.calculateMotor = null
    })
    builder.addCase(calculateMotorPolicyComplete.fulfilled, (state, action) => {
      state.loading.calculateMotor = false
      state.currentMotorCalculation = action.payload
      state.success.calculateMotor = true
    })
    builder.addCase(calculateMotorPolicyComplete.rejected, (state, action) => {
      state.loading.calculateMotor = false
      state.error.calculateMotor = action.payload as string
    })

    // Recalculate Motor Complete
    builder.addCase(recalculateMotorPolicyComplete.pending, (state) => {
      state.loading.calculateMotor = true
      state.error.calculateMotor = null
    })
    builder.addCase(recalculateMotorPolicyComplete.fulfilled, (state, action) => {
      state.loading.calculateMotor = false
      state.currentMotorCalculation = action.payload
      state.success.calculateMotor = true
    })
    builder.addCase(recalculateMotorPolicyComplete.rejected, (state, action) => {
      state.loading.calculateMotor = false
      state.error.calculateMotor = action.payload as string
    })

    // Get Motor Calculation Breakdown
    builder.addCase(getMotorPolicyCalculationBreakdown.pending, (state) => {
      state.loading.fetchMotorCalculation = true
      state.motorCalculationBreakdown = null
      state.error.fetchMotorCalculation = null
      // state.motorVehicles = [] // Optional: clear vehicles or keep them? Quotation clears them.
    })
    builder.addCase(getMotorPolicyCalculationBreakdown.fulfilled, (state, action) => {
      state.loading.fetchMotorCalculation = false
      state.motorCalculationBreakdown = action.payload
      // Here we might want to parse vehicles to UI format if needed, similar to Quotation's parseCalculatedVehiclesToUI
      // For now, assuming the API returns workable data or we'll map it in the component or a utility.
      // If parseCalculatedVehiclesToUI is needed, I should import it or implement it.
      // But let's stick to saving the breakdown.

      // If we need to populate motorVehicles from breakdown:
      if (action.payload.vehicleCalculations && action.payload.vehicleCalculations.length > 0) {
        // We need a helper to map Calculated to UI. 
        // For now, I'll just map roughly or assume the component handles it.
        // But consistency suggests updating state.motorVehicles.
      }
    })
    builder.addCase(getMotorPolicyCalculationBreakdown.rejected, (state, action) => {
      state.loading.fetchMotorCalculation = false
      state.error.fetchMotorCalculation = action.payload as string
      state.motorCalculationBreakdown = null
    })

    // Step calculations updating current calculation
    builder.addCase(aggregateMotorVehicles.fulfilled, (state, action) => {
      state.currentMotorCalculation = action.payload as any
    })
    builder.addCase(applyMotorProposalAdjustments.fulfilled, (state, action) => {
      state.currentMotorCalculation = action.payload as any
    })
    builder.addCase(calculateMotorFinal.fulfilled, (state, action) => {
      state.currentMotorCalculation = action.payload as any
    })

    // Fetch Policy Calculations LIST
    builder.addCase(fetchPolicyCalculations.pending, (state) => {
      state.loading.fetchCalculation = true
    })
    builder.addCase(fetchPolicyCalculations.fulfilled, (state, action) => {
      state.loading.fetchCalculation = false
      state.calculationHistory = action.payload
    })
    builder.addCase(fetchPolicyCalculations.rejected, (state, action) => {
      state.loading.fetchCalculation = false
      state.error.fetchCalculation = action.payload as string
      state.calculationHistory = []
    })

    // DEBIT NOTES
    builder.addCase(fetchDebitNotes.pending, (state) => {
      state.loading.fetchDebitNotes = true
      state.error.fetchDebitNotes = null
    })
    builder.addCase(fetchDebitNotes.fulfilled, (state, action) => {
      state.loading.fetchDebitNotes = false
      state.debitNotes = action.payload
    })
    builder.addCase(fetchDebitNotes.rejected, (state, action) => {
      state.loading.fetchDebitNotes = false
      state.error.fetchDebitNotes = action.payload as string
    })

    builder.addCase(getDebitNoteMapping.pending, (state) => {
      state.loading.fetchDebitNoteMapping = true
      state.error.fetchDebitNoteMapping = null
    })
    builder.addCase(getDebitNoteMapping.fulfilled, (state, action) => {
      state.loading.fetchDebitNoteMapping = false
      state.currentDebitNoteMapping = action.payload
    })
    builder.addCase(getDebitNoteMapping.rejected, (state, action) => {
      state.loading.fetchDebitNoteMapping = false
      state.error.fetchDebitNoteMapping = action.payload as string
    })

    builder.addCase(createDebitNote.pending, (state) => {
      state.loading.createDebitNote = true
      state.success.createDebitNote = false
      state.error.createDebitNote = null
    })
    builder.addCase(createDebitNote.fulfilled, (state, action) => {
      state.loading.createDebitNote = false
      state.success.createDebitNote = true
      // Optionally append to list or refetch
    })
    builder.addCase(createDebitNote.rejected, (state, action) => {
      state.loading.createDebitNote = false
      state.error.createDebitNote = action.payload as string
    })

    builder.addCase(deleteDebitNote.fulfilled, (state, action) => {
      state.loading.deletePolicy = false; // Reusing deletePolicy loading or add new? 
      // Actually we have no specific loading state for deleteDebitNote in interface usually
      // But we can filter the list
      state.debitNotes = state.debitNotes.filter(dn => dn.dncnNo !== action.payload.dncnNo);
    })
  },
})

export const {
  setSearchTerm,
  setActiveTab,
  setCurrentPolicy,
  setSelectedRiskFilter,
  setSections,
  setCurrentCalculation,
  setCalculationBreakdown,
  setSectionsSummary,
  setMotorVehicles,
  addMotorVehicle,
  updateMotorVehicle,
  removeMotorVehicle,
  clearMessages,
} = underwritingSlice.actions

export default underwritingSlice.reducer