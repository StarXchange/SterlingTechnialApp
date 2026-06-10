//@ts-nocheck
//@ts-nocheck
// @ts-nocheck
import { useEffect, useRef, useState } from "react"
import { useDispatch, useSelector } from "react-redux"
import { useNavigate, useParams } from "react-router-dom"
import Select, { type SingleValue } from "react-select"
import CreatableSelect from "react-select/creatable"
import type { RootState } from "../../../features/store"
import {
  createPolicy,
  clearMessages,
  getBizShareType,
  getPolBizType,
  getBusinessChannels,
  getSubChannels,
  getOccupations,
  getBizSources
} from "../../../features/reducers/underwriteReducers/underwritingSlice"
import { getAllRisks } from "../../../features/reducers/adminReducers/riskSlice"
import { getAllProducts } from "../../../features/reducers/productReducers/productSlice"
import { getAllBranches } from "../../../features/reducers/companyReducers/branchSlice"
import { getAllAgents } from "../../../features/reducers/csuReducers/agentSlice"
import { getAllCustomers } from "../../../features/reducers/csuReducers/customerSlice"
import { fetchMktStaffs, selectMarketingStaff } from "../../../features/reducers/companyReducers/marketingStaffSlice"
import { useAppSelector } from "../../../hooks/use-apps"

import { Button } from "../../ui/new-button"
import Input from "../../ui/Input"
import { Label } from "../../ui/label"
import type { CreatePolicyRequest } from "../../../types/underwriting"
import "./CreatePolicy.css"
import { useToast } from "../../ui/use-toast"
import { SERVER_URL } from "../../../utils/constants"

// Currency exchange rates API
const EXCHANGE_RATE_API_URL = "https://api.frankfurter.app/latest"
// Alternative API (free, no API key needed): https://api.exchangerate-api.com/v4/latest/

interface ExchangeRateResponse {
  rates: Record<string, number>
  base: string
  date: string
}

const CreatePolicy = () => {
  const { toast } = useToast()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const errorRef = useRef<HTMLDivElement | null>(null)
  const { businessId: businessIdParam } = useParams<{ businessId?: string }>()
  const businessId = businessIdParam ?? null

  const [isFetchingRate, setIsFetchingRate] = useState(false)

  const underwritingState = useSelector((state: RootState) => state.underwritings || {})

  const {
    loading = { createPolicy: false },
    success = { createPolicy: false },
    error = { createPolicy: null },
    businessType: businessTypeOptions = [],
    accountType: accountTypeOptions = [],
    busChannels: busChannelOptions = [],
    subChannels: subChannelOptions = [],
    currentPolicy = null,
    occupations: occupationOptions = [],
    bizSources: bizSourceOptions = []
  } = underwritingState

  const { risks = [] } = useSelector((state: RootState) => state.risks || {})
  const { products = [] } = useSelector((state: RootState) => state.products || {})
  const { branches = [] } = useSelector((state: RootState) => state.branches || {})
  const { customers = [] } = useSelector((state: RootState) => state.customers || {})
  const { agents = [] } = useSelector((state: RootState) => state.parties || {})
  const { mktStaffs = [] } = useAppSelector(selectMarketingStaff) || {}

  const [customerSearch, setCustomerSearch] = useState<string>("")
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [insuredType, setInsuredType] = useState<"individual" | "corporate">("individual")
  const [riskClass, setRiskClass] = useState("")

  // Currency options with symbols
  const currencyOptions = [
    { value: "NGN", label: "₦ NGN - Nigerian Naira", symbol: "₦" },
    { value: "USD", label: "$ USD - US Dollar", symbol: "$" },
    { value: "EUR", label: "€ EUR - Euro", symbol: "€" },
    { value: "GBP", label: "£ GBP - British Pound", symbol: "£" },
    { value: "CAD", label: "C$ CAD - Canadian Dollar", symbol: "C$" },
    { value: "AUD", label: "A$ AUD - Australian Dollar", symbol: "A$" },
    { value: "JPY", label: "¥ JPY - Japanese Yen", symbol: "¥" },
    { value: "CNY", label: "¥ CNY - Chinese Yuan", symbol: "¥" },
    { value: "ZAR", label: "R ZAR - South African Rand", symbol: "R" }
  ]

  const [formData, setFormData] = useState<CreatePolicyRequest>({
    productID: "",
    subriskID: "",
    branchID: "",
    insuredID: "",
    partyID: "",
    mktStaffID: "",
    startDate: new Date().toISOString().split('T')[0],
    endDate: (() => {
      const d = new Date()
      d.setFullYear(d.getFullYear() + 1)
      return d.toISOString().split('T')[0]
    })(),
    insAddress: "",
    insMobilePhone: "",
    insEmail: "",
    insOccupation: "",
    bizSource: "",
    proportionRate: 100,
    currency: "NGN",
    exRate: 1,
    surname: "",
    firstName: "",
    otherNames: "",
    isOrg: false,
    remarks: "",
    businessType: "",
    accountType: "",
    busChannel: "",
    subChannel: "",
    riskClassification: "",
    riskLocation: ""
  })

  // Function to fetch exchange rate
  const fetchExchangeRate = async (fromCurrency: string, toCurrency: string = "NGN") => {
    if (fromCurrency === toCurrency) {
      setFormData(prev => ({ ...prev, exRate: 1 }))
      return
    }

    setIsFetchingRate(true)
    try {
      // Using Frankfurter API (free, no API key needed)
      const response = await fetch(`${EXCHANGE_RATE_API_URL}?from=${fromCurrency}&to=${toCurrency}`)
      
      if (!response.ok) {
        throw new Error("Failed to fetch exchange rate")
      }
      
      const data: ExchangeRateResponse = await response.json()
      const rate = data.rates[toCurrency]
      
      if (rate) {
        setFormData(prev => ({ ...prev, exRate: rate }))
        toast({
          description: `Exchange rate updated: 1 ${fromCurrency} = ${rate.toFixed(4)} ${toCurrency}`,
          duration: 3000,
          variant: "success"
        })
      } else {
        throw new Error("Rate not available")
      }
    } catch (error) {
      console.error("Error fetching exchange rate:", error)
      // Fallback to manual rate or keep existing rate
      toast({
        description: `Could not fetch exchange rate. Please enter manually or use default rate.`,
        duration: 4000,
        variant: "destructive"
      })
      // Keep existing rate or set to default
      if (fromCurrency !== "NGN") {
        // Default approximate rates as fallback
        const fallbackRates: Record<string, number> = {
          USD: 1500,
          EUR: 1600,
          GBP: 1900,
          CAD: 1100,
          AUD: 1000,
          JPY: 10,
          CNY: 210,
          ZAR: 80
        }
        setFormData(prev => ({ ...prev, exRate: fallbackRates[fromCurrency] || 1 }))
      }
    } finally {
      setIsFetchingRate(false)
    }
  }

  // Handle currency change and fetch exchange rate
  const handleCurrencyChange = (currencyValue: string) => {
    setFormData(prev => ({ ...prev, currency: currencyValue }))
    // Fetch exchange rate when currency changes (converting to NGN as base)
    if (currencyValue !== "NGN") {
      fetchExchangeRate(currencyValue, "NGN")
    } else {
      setFormData(prev => ({ ...prev, exRate: 1 }))
    }
  }

  // Remove the default value setting useEffect - we want placeholders instead
  // Comment out or modify the useEffect that sets default values
  useEffect(() => {
    // Don't auto-set default values - let placeholders show
    // Only set if specifically needed and user hasn't interacted
  }, [businessTypeOptions, accountTypeOptions, busChannelOptions, subChannelOptions])

  // Also remove the biz source default setting
  useEffect(() => {
    // Don't auto-set biz source default
  }, [bizSourceOptions])

  const [validationErrors, setValidationErrors] = useState<string[]>([])

  useEffect(() => {
    if (businessId) setRiskClass(businessId);
  }, [businessId])

  useEffect(() => {
    const UNDERWRITING_API = SERVER_URL

    if (risks?.length === 0) {
      dispatch(getAllRisks({ pageNumber: 1, pageSize: 100, baseUrl: UNDERWRITING_API }) as any)
    }
    if (branches?.length === 0) {
      dispatch(getAllBranches({ baseUrl: UNDERWRITING_API }) as any)
    }
    if (agents?.length === 0) {
      dispatch(getAllAgents({ pageNumber: 1, pageSize: 100, baseUrl: UNDERWRITING_API }) as any)
    }
    if (mktStaffs?.length === 0) {
      dispatch(fetchMktStaffs({ baseUrl: UNDERWRITING_API }) as any)
    }
    
    dispatch(getAllCustomers({
      pageNumber: 1,
      pageSize: 50,
      insuredType: insuredType,
      baseUrl: UNDERWRITING_API
    }) as any)
    dispatch(getBizShareType() as any)
    dispatch(getPolBizType() as any)
    dispatch(getBusinessChannels() as any)
    dispatch(getOccupations() as any)
    dispatch(getSubChannels() as any)
    dispatch(getBizSources() as any)
  }, [dispatch, risks, branches, agents, mktStaffs])

  useEffect(() => {
    dispatch(getAllCustomers({
      pageNumber: 1,
      pageSize: 50,
      insuredType: insuredType,
      baseUrl: SERVER_URL
    }) as any)
  }, [insuredType, dispatch])

  useEffect(() => {
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current)

    const trimmed = (customerSearch ?? "").trim()
    if (trimmed.length === 0) return

    searchDebounceRef.current = setTimeout(() => {
      dispatch(
        getAllCustomers({
          pageNumber: 1,
          pageSize: 50,
          insuredType,
          searchTerm: trimmed,
          baseUrl: SERVER_URL
        }) as any
      )
    }, 2000)

    return () => {
      if (searchDebounceRef.current) {
        clearTimeout(searchDebounceRef.current)
        searchDebounceRef.current = null
      }
    }
  }, [customerSearch, insuredType, dispatch])

  useEffect(() => {
    if (riskClass) {
      dispatch(getAllProducts({ riskId: riskClass, pageNumber: 1, pageSize: 100, baseUrl: SERVER_URL }) as any)
    }
  }, [dispatch, riskClass])

  // Fixed navigation after successful policy creation
  useEffect(() => {
    if (success.createPolicy && currentPolicy?.proposalNo) {
      // Navigate to edit policy page with the policy number
      navigate(`/underwritings/edit/${currentPolicy.proposalNo}`)
      dispatch(clearMessages())
    }
  }, [success.createPolicy, navigate, dispatch, currentPolicy])

  const handleInputChange = (field: keyof CreatePolicyRequest, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    if (validationErrors.length > 0) setValidationErrors([])
  }

  const validateForm = (): string[] => {
    const errors: string[] = []

    if (!riskClass) errors.push("Business category is required")
    if (!formData.subriskID) errors.push("Subclass/Product is required")
    if (!formData.branchID) errors.push("Branch is required")
    if (insuredType === "individual") {
      if (!formData.surname) errors.push("Surname is required")
      if (!formData.firstName) errors.push("First name is required")
    } else {
      if (!formData.insuredID) errors.push("Company name is required")
    }
    if (!formData.partyID) errors.push("Agent is required")
    if (!formData.mktStaffID) errors.push("Marketing staff is required")
    if (!formData.startDate) errors.push("Start date is required")
    if (!formData.endDate) errors.push("End date is required")
    if (!formData.insAddress) errors.push("Address is required")
    if (!formData.insMobilePhone) errors.push("Mobile phone is required")
    if (!formData.insEmail) errors.push("Email is required")

    if (!formData.businessType) errors.push("Business Type is required")
    if (!formData.accountType) errors.push("Account Type is required")
    if (!formData.busChannel) errors.push("Business Channel is required")
    if (!formData.subChannel) errors.push("Sub Channel is required")
    if (!formData.bizSource) errors.push("Business Source is required")

    if (formData.startDate && formData.endDate && new Date(formData.startDate) >= new Date(formData.endDate)) {
      errors.push("End date must be after start date")
    }

    if (formData.insEmail && !/\S+@\S+\.\S+/.test(formData.insEmail)) {
      errors.push("Please enter a valid email address")
    }

    return errors
  }

  const handleSubmit = () => {
    const errors = validateForm()
    if (errors.length > 0) {
      setValidationErrors(errors)
      errorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
      return
    }

    // Ensure dates are in ISO format
    const payload = { ...formData }
    if (payload.startDate) payload.startDate = new Date(payload.startDate).toISOString()
    if (payload.endDate) payload.endDate = new Date(payload.endDate).toISOString()

    dispatch(createPolicy(payload) as any)
      .unwrap()
      .then((newPolicy: any) => {
        toast({
          description: "Policy created successfully",
          variant: "success",
          duration: 3000
        })

        // The navigation will happen in the useEffect above when success.createPolicy becomes true
        // and currentPolicy is populated
      })
      .catch((err: any) => {
        console.error("Failed to create policy", err)
        toast({
          variant: "destructive",
          title: "Error",
          description: typeof err === "string" ? err : err?.message || "Failed to create policy"
        })
      })
  }

  const handleCancel = () => {
    navigate("/underwritings")
  }

  const filteredProducts = (products || []).filter(p => p.riskID === riskClass)
  const productOptions = filteredProducts.map(p => ({ value: p.productID, label: p.productName }))
  const branchOptions = (branches || []).map(b => ({ value: b.branchID, label: b.description }))
  const agentOptions = (agents || []).map(a => ({ value: a.partyID, label: a.party }))
  const mktStaffOptions = (mktStaffs || []).map(s => ({ value: s.mktStaffID, label: s.staffName }))

  // Business Type options - ensure placeholder shows if no selection
  const businessTypeSelectOptions = (businessTypeOptions || []).map(opt => ({ 
    value: opt.value || opt, 
    label: opt.label || opt 
  }))

  // Account Type options
  const accountTypeSelectOptions = (accountTypeOptions || []).map(opt => ({ 
    value: opt.value || opt, 
    label: opt.label || opt 
  }))

  // Business Channel options
  const busChannelSelectOptions = (busChannelOptions || []).map(opt => ({ 
    value: opt.value || opt, 
    label: opt.label || opt 
  }))

  // Sub Channel options
  const subChannelSelectOptions = (subChannelOptions || []).map(opt => ({ 
    value: opt.value || opt, 
    label: opt.label || opt 
  }))

  // Biz Source options
  const bizSourceSelectOptions = (bizSourceOptions || []).map(source => ({ 
    value: source.value || source.code || source, 
    label: source.label || source.description || source 
  }))

  // Occupation options
  const occupationSelectOptions = (occupationOptions || []).map(occ => ({ 
    value: occ.value || occ, 
    label: occ.label || occ 
  }))

  const individualCustomerOptions = (customers || [])
    .filter(c => (c.insuredType ?? "").toString().toLowerCase() !== "corporate")
    .map(c => ({
      value: c.insuredID,
      label: c.fullName ? c.fullName : c.firstName && c.lastName ? `${c.firstName} ${c.lastName}` : c.firstName ? c.firstName : c.lastName ? c.lastName : c.orgName
    }))
  
  const companyCustomerOptions = (customers || [])
    .filter(c => (c.insuredType ?? "").toString().toLowerCase() === "corporate")
    .map(c => ({ value: c.insuredID, label: c.fullName ?? c.orgName ?? c.insuredID }))
  
  return (
    <div className="create-policy-container">
      <div className="create-policy-header">
        <h1>Create New Policy</h1>
        <div className="header-actions">
          <Button onClick={handleCancel} variant="outline" className="bg-white border-gray-300 hover:bg-gray-50 text-gray-700">Cancel</Button>
          <Button onClick={handleSubmit} disabled={loading.createPolicy} className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm">
            {loading.createPolicy ? "Creating..." : "Create Policy"}
          </Button>
        </div>
      </div>

      <div className="create-policy-form" ref={errorRef}>
        {validationErrors.length > 0 && (
          <div className="validation-errors">
            <h4>Please fix the following errors:</h4>
            <ul>
              {validationErrors.map((error, i) => <li key={i}>{error}</li>)}
            </ul>
          </div>
        )}

        {error.createPolicy && <div className="error-message border border-red-200 bg-red-50 text-red-600 rounded-md p-4 mb-6">{error.createPolicy}</div>}

        <div className="form-section">
          <h3>Business Information</h3>
          <div className="form-grid">
            <div className="form-field">
              <Label htmlFor="riskClass">Business Category *</Label>
              <Select
                options={risks.map(r => ({ value: r.riskID, label: r.riskName }))}
                value={riskClass ? { value: riskClass, label: risks.find(r => r.riskID === riskClass)?.riskName } : null}
                onChange={(opt: SingleValue<{ value: string; label: string }>) => setRiskClass(opt?.value ?? "")}
                placeholder="Select Business Category"
                isDisabled={businessId !== "All" && businessId !== null}
                isClearable
                classNamePrefix="react-select"
              />
            </div>

            <div className="form-field">
              <Label htmlFor="subriskID">Subclass / Product *</Label>
              <Select
                options={productOptions}
                value={productOptions.find(p => p.value === formData.subriskID) || null}
                onChange={(opt: SingleValue<{ value: string; label: string }>) => {
                  handleInputChange("subriskID", opt?.value ?? "")
                  handleInputChange("productID", opt?.value ?? "")
                }}
                placeholder="Select Subclass"
                isDisabled={!riskClass}
                isClearable
                classNamePrefix="react-select"
              />
            </div>

            <div className="form-field">
              <Label htmlFor="branchID">Branch *</Label>
              <Select
                options={branchOptions}
                value={branchOptions.find(b => b.value === formData.branchID) || null}
                onChange={(opt: SingleValue<{ value: string; label: string }>) => handleInputChange("branchID", opt?.value ?? "")}
                placeholder="Select Branch"
                classNamePrefix="react-select"
              />
            </div>

            <div className="form-field">
              <Label htmlFor="bizSource">Business Source *</Label>
              <Select
                options={bizSourceSelectOptions}
                value={bizSourceSelectOptions.find(opt => opt.value === formData.bizSource) || null}
                onChange={(opt: SingleValue<{ value: string; label: string }>) => handleInputChange("bizSource", opt?.value ?? "")}
                placeholder="Select Business Source"
                classNamePrefix="react-select"
              />
            </div>

            <div className="form-field">
              <Label htmlFor="businessType">Business Type *</Label>
              <Select
                options={businessTypeSelectOptions}
                value={businessTypeSelectOptions.find(b => b.value === formData.businessType) || null}
                onChange={(opt: SingleValue<{ value: string; label: string }>) => handleInputChange("businessType", opt?.value ?? "")}
                placeholder="Select Business Type"
                classNamePrefix="react-select"
              />
            </div>

            <div className="form-field">
              <Label htmlFor="accountType">Account Type *</Label>
              <Select
                options={accountTypeSelectOptions}
                value={accountTypeSelectOptions.find(a => a.value === formData.accountType) || null}
                onChange={(opt: SingleValue<{ value: string; label: string }>) => handleInputChange("accountType", opt?.value ?? "")}
                placeholder="Select Account Type"
                classNamePrefix="react-select"
              />
            </div>

            <div className="form-field">
              <Label htmlFor="busChannel">Channel *</Label>
              <Select
                options={busChannelSelectOptions}
                value={busChannelSelectOptions.find(c => c.value === formData.busChannel) || null}
                onChange={(opt: SingleValue<{ value: string; label: string }>) => handleInputChange("busChannel", opt?.value ?? "")}
                placeholder="Select Channel"
                classNamePrefix="react-select"
              />
            </div>

            <div className="form-field">
              <Label htmlFor="subChannel">Sub-Channel *</Label>
              <Select
                options={subChannelSelectOptions}
                value={subChannelSelectOptions.find(s => s.value === formData.subChannel) || null}
                onChange={(opt: SingleValue<{ value: string; label: string }>) => handleInputChange("subChannel", opt?.value ?? "")}
                placeholder="Select Sub-Channel"
                classNamePrefix="react-select"
              />
            </div>
          </div>
        </div>

        <div className="form-section">
          <h3>Insured Information</h3>
          <div className="insured-type-toggle">
            <Label className="mb-2 block">Insured Type</Label>
            <div className="toggle-buttons">
              <button
                type="button"
                className={`toggle-btn ${insuredType === "individual" ? "active" : ""}`}
                onClick={() => {
                  setInsuredType("individual");
                  setFormData(prev => ({ ...prev, isOrg: false }));
                  handleInputChange("insuredID", "");
                }}
              >
                Individual
              </button>
              <button
                type="button"
                className={`toggle-btn ${insuredType === "corporate" ? "active" : ""}`}
                onClick={() => {
                  setInsuredType("corporate");
                  setFormData(prev => ({ ...prev, isOrg: true }));
                  handleInputChange("insuredID", "");
                }}
              >
                Corporate
              </button>
            </div>
          </div>

          <div className="form-grid">
            {insuredType === "individual" ? (
              <>
                <div className="form-field">
                  <Label htmlFor="customerSearch">Search/Select Customer</Label>
                  <CreatableSelect
                    isClearable
                    inputValue={customerSearch}
                    onInputChange={(val) => setCustomerSearch(val)}
                    onChange={(opt: any) => {
                      if (opt) {
                        const cust = customers.find(c => c.insuredID === opt.value)
                        if (cust) {
                          handleInputChange("surname", cust.surname || "")
                          handleInputChange("firstName", cust.firstName || "")
                          handleInputChange("otherNames", cust.otherNames || "")
                          handleInputChange("insAddress", cust.address || "")
                          handleInputChange("insMobilePhone", cust.mobilePhone || "")
                          handleInputChange("insEmail", cust.email || "")
                        }
                      }
                    }}
                    options={individualCustomerOptions}
                    placeholder="Search Existing Customer..."
                    classNamePrefix="react-select"
                  />
                </div>

                <div className="form-field">
                  <Label htmlFor="surname">Surname *</Label>
                  <Input
                    id="surname"
                    value={formData.surname}
                    onChange={(e) => handleInputChange("surname", e.target.value)}
                    placeholder="Doe"
                  />
                </div>

                <div className="form-field">
                  <Label htmlFor="firstName">First Name *</Label>
                  <Input
                    id="firstName"
                    value={formData.firstName}
                    onChange={(e) => handleInputChange("firstName", e.target.value)}
                    placeholder="John"
                  />
                </div>
                <div className="form-field form-field-full">
                  <Label htmlFor="otherNames">Other Names</Label>
                  <Input
                    id="otherNames"
                    value={formData.otherNames}
                    onChange={(e) => handleInputChange("otherNames", e.target.value)}
                    placeholder="Middle Name etc."
                  />
                </div>
              </>
            ) : (
              <div className="form-field form-field-full">
                <Label htmlFor="companyName">Company Name *</Label>
                <CreatableSelect
                  isClearable
                  inputValue={customerSearch}
                  onInputChange={(val) => setCustomerSearch(val)}
                  onChange={(opt: any) => {
                    if (opt) {
                      const cust = customers.find(c => c.insuredID === opt.value)
                      if (cust) {
                        handleInputChange("insuredID", cust.insuredID)
                        handleInputChange("insAddress", cust.address || "")
                        handleInputChange("insMobilePhone", cust.mobilePhone || "")
                        handleInputChange("insEmail", cust.email || "")
                      }
                    }
                  }}
                  onCreateOption={(inputValue) => {
                    handleInputChange("surname", inputValue)
                  }}
                  options={companyCustomerOptions}
                  placeholder="Search Company..."
                  classNamePrefix="react-select"
                />
              </div>
            )}

            <div className="form-field form-field-full">
              <Label htmlFor="insAddress">Address *</Label>
              <textarea
                id="insAddress"
                className="form-textarea"
                rows={3}
                value={formData.insAddress}
                onChange={(e) => handleInputChange("insAddress", e.target.value)}
                placeholder="Full Street Address"
              />
            </div>

            <div className="form-field">
              <Label htmlFor="insMobilePhone">Mobile Phone *</Label>
              <Input
                id="insMobilePhone"
                value={formData.insMobilePhone}
                onChange={(e) => handleInputChange("insMobilePhone", e.target.value)}
                placeholder="Enter mobile number"
              />
            </div>

            <div className="form-field">
              <Label htmlFor="insEmail">Email Address *</Label>
              <Input
                id="insEmail"
                type="email"
                value={formData.insEmail}
                onChange={(e) => handleInputChange("insEmail", e.target.value)}
                placeholder="example@domain.com"
              />
            </div>

            <div className="form-field">
              <Label htmlFor="insOccupation">Occupation / Business</Label>
              <Select
                options={occupationSelectOptions}
                value={occupationSelectOptions?.find(o => o.value === formData.insOccupation) || null}
                onChange={(opt: SingleValue<{ value: string; label: string }>) => handleInputChange("insOccupation", opt?.value ?? "")}
                placeholder="Select Occupation"
                isClearable
                isSearchable
                classNamePrefix="react-select"
              />
            </div>
          </div>
        </div>

        <div className="form-section">
          <h3>Agent & Marketing Information</h3>
          <div className="form-grid">
            <div className="form-field">
              <Label htmlFor="partyID">Partner / Agent *</Label>
              <Select
                options={agentOptions}
                value={agentOptions.find(a => a.value === formData.partyID) || null}
                onChange={(opt: SingleValue<{ value: string; label: string }>) => handleInputChange("partyID", opt?.value ?? "")}
                placeholder="Select Agent"
                classNamePrefix="react-select"
              />
            </div>

            <div className="form-field">
              <Label htmlFor="mktStaffID">Marketing Staff *</Label>
              <Select
                options={mktStaffOptions}
                value={mktStaffOptions.find(s => s.value === formData.mktStaffID) || null}
                onChange={(opt: SingleValue<{ value: string; label: string }>) => handleInputChange("mktStaffID", opt?.value ?? "")}
                placeholder="Select Marketing Staff"
                classNamePrefix="react-select"
              />
            </div>
          </div>
        </div>

        <div className="form-section">
          <h3>Policy Period</h3>
          <div className="form-grid">
            <div className="form-field">
              <Label htmlFor="startDate">Start Date *</Label>
              <Input
                id="startDate"
                type="date"
                value={formData.startDate ? formData.startDate.split('T')[0] : ""}
                onChange={(e) => {
                  const start = e.target.value;
                  handleInputChange("startDate", start);
                  if (start) {
                    const startDateObj = new Date(start);
                    const endDateObj = new Date(startDateObj);
                    endDateObj.setFullYear(endDateObj.getFullYear() + 1);
                    const endDateFormatted = endDateObj.toISOString().split("T")[0];
                    handleInputChange("endDate", endDateFormatted);
                  } else {
                    handleInputChange("endDate", "");
                  }
                }}
              />
            </div>

            <div className="form-field">
              <Label htmlFor="endDate">End Date *</Label>
              <Input
                id="endDate"
                type="date"
                value={formData.endDate ? formData.endDate.split('T')[0] : ""}
                onChange={e => handleInputChange("endDate", e.target.value)}
              />
            </div>

            <div className="form-field">
              <Label htmlFor="proportionRate">Proportion Rate (%)</Label>
              <Input
                id="proportionRate"
                type="number"
                min={0}
                max={100}
                value={formData.proportionRate}
                onChange={(e) => handleInputChange("proportionRate", Number(e.target.value))}
              />
            </div>

            <div className="form-field">
              <Label htmlFor="currency">Currency</Label>
              <Select
                options={currencyOptions}
                value={currencyOptions.find(c => c.value === formData.currency) || null}
                onChange={(opt: SingleValue<{ value: string; label: string; symbol: string }>) => {
                  if (opt) {
                    handleCurrencyChange(opt.value)
                  }
                }}
                placeholder="Select Currency"
                classNamePrefix="react-select"
                isDisabled={isFetchingRate}
              />
              {isFetchingRate && (
                <div className="text-sm text-blue-600 mt-1">Fetching exchange rate...</div>
              )}
            </div>

            <div className="form-field">
              <Label htmlFor="exRate">
                Exchange Rate 
                <span className="text-sm text-gray-500 ml-1">(1 {formData.currency} to NGN)</span>
              </Label>
              <Input
                id="exRate"
                type="number"
                min={0}
                step={0.01}
                value={formData.exRate}
                onChange={e => handleInputChange("exRate", Number(e.target.value))}
                disabled={isFetchingRate}
              />
            </div>
          </div>
        </div>

        <div className="footer-actions">
          <Button onClick={handleCancel} variant="outline" className="bg-white border-gray-300 hover:bg-gray-50 text-gray-700">Cancel</Button>
          <Button onClick={handleSubmit} disabled={loading.createPolicy} className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm px-8">
            {loading.createPolicy ? "Creating Policy..." : "Create Policy"}
          </Button>
        </div>
      </div>
    </div>
  )
}

export default CreatePolicy