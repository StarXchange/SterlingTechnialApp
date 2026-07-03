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




const CreatePolicy = () => {
  const { toast } = useToast()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const errorRef = useRef<HTMLDivElement | null>(null)
  const { businessId: businessIdParam } = useParams<{ businessId?: string }>()
  const businessId = businessIdParam ?? null

  const [isFetchingRate, setIsFetchingRate] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)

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

  const fetchExchangeRate = async (fromCurrency: string, toCurrency: string = "NGN") => {
    if (fromCurrency === toCurrency) {
      setFormData(prev => ({ ...prev, exRate: 1 }))
      return
    }
  
    setIsFetchingRate(true)
    try {
      const response = await fetch(`https://api.exchangerate-api.com/v4/latest/${fromCurrency}`)
      
      if (!response.ok) {
        throw new Error("Failed to fetch exchange rate")
      }
      
      const data = await response.json()
      const rate = data.rates?.[toCurrency]
      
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
      toast({
        description: `Could not fetch live rate. Using approximate rate.`,
        duration: 4000,
        variant: "destructive"
      })
      if (fromCurrency !== "NGN") {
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

  const handleCurrencyChange = (currencyValue: string) => {
    setFormData(prev => ({ ...prev, currency: currencyValue }))
    if (currencyValue !== "NGN") {
      fetchExchangeRate(currencyValue, "NGN")
    } else {
      setFormData(prev => ({ ...prev, exRate: 1 }))
    }
  }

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

  // ✅ FIX: Handle successful policy creation with toast and navigation
  useEffect(() => {
    if (success.createPolicy && currentPolicy?.proposalNo) {
      // Show success toast
      toast({
        description: (
          <div className="flex items-center gap-3">
            <div className="flex-shrink-0 w-5 h-5 rounded-full bg-green-500 flex items-center justify-center">
              <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <p className="font-medium text-green-800 dark:text-green-200">
                Policy Created Successfully! ✅
              </p>
              {currentPolicy?.proposalNo && (
                <p className="text-sm text-green-700 dark:text-green-300 mt-0.5">
                  Policy Number: <span className="font-mono font-semibold">{currentPolicy.proposalNo}</span>
                </p>
              )}
            </div>
          </div>
        ),
        duration: 4000,
        variant: "success",
        className: "border-l-4 border-green-500 shadow-lg",
      })

      setIsSuccess(true)
      setIsSubmitting(false)

      // ✅ Navigate back to underwriting page after a short delay
      setTimeout(() => {
        dispatch(clearMessages())
        navigate("/underwritings")
      }, 1500)
    }
  }, [success.createPolicy, currentPolicy, navigate, dispatch, toast])

  // ✅ Handle error state
  useEffect(() => {
    if (error.createPolicy) {
      toast({
        variant: "destructive",
        title: "Error Creating Policy ❌",
        description: typeof error.createPolicy === "string" 
          ? error.createPolicy 
          : error.createPolicy?.message || "Failed to create policy. Please try again.",
        duration: 5000,
        className: "border-l-4 border-red-500",
      })
      setIsSubmitting(false)
    }
  }, [error.createPolicy, toast])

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
    
    if (!formData.mktStaffID) errors.push("Marketing staff is required")
    if (!formData.startDate) errors.push("Start date is required")
    if (!formData.endDate) errors.push("End date is required")
    if (!formData.insAddress) errors.push("Address is required")
    if (!formData.insMobilePhone) errors.push("Mobile phone is required")
    if (!formData.insEmail) errors.push("Email is required")

    if (!formData.busChannel) errors.push("Business Channel is required")
    if (!formData.subChannel) errors.push("Sub Channel is required")

    if (formData.startDate && formData.endDate && new Date(formData.startDate) >= new Date(formData.endDate)) {
      errors.push("End date must be after start date")
    }

    if (formData.insEmail && !/\S+@\S+\.\S+/.test(formData.insEmail)) {
      errors.push("Please enter a valid email address")
    }

    return errors
  }

  // Get default values for commented fields
  const getDefaultValues = () => {
    const defaultBizSource = bizSourceOptions?.length > 0 
      ? (bizSourceOptions[0]?.value || bizSourceOptions[0]?.code || bizSourceOptions[0] || "WALK_IN")
      : "WALK_IN"
    
    const defaultBusinessType = businessTypeOptions?.length > 0
      ? (businessTypeOptions[0]?.value || businessTypeOptions[0] || "NEW_BUSINESS")
      : "NEW_BUSINESS"
    
    const defaultAccountType = accountTypeOptions?.length > 0
      ? (accountTypeOptions[0]?.value || accountTypeOptions[0] || "STANDARD")
      : "STANDARD"
    
    const defaultPartyID = agents?.length > 0 ? agents[0]?.partyID : "DEFAULT_AGENT"

    return {
      bizSource: defaultBizSource,
      businessType: defaultBusinessType,
      accountType: defaultAccountType,
      partyID: defaultPartyID
    }
  }

  const handleSubmit = () => {
    const errors = validateForm()
    if (errors.length > 0) {
      setValidationErrors(errors)
      errorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
      return
    }

    // Prevent multiple submissions
    if (isSubmitting) {
      toast({
        description: "Please wait, creating policy...",
        duration: 2000,
      })
      return
    }

    // Get default values for commented fields
    const defaultValues = getDefaultValues()
    
    // Prepare payload with defaults for commented fields
    const payload = { 
      ...formData,
      bizSource: formData.bizSource || defaultValues.bizSource,
      businessType: formData.businessType || defaultValues.businessType,
      accountType: formData.accountType || defaultValues.accountType,
      partyID: formData.partyID || defaultValues.partyID,
    }
    
    // Ensure dates are in ISO format
    if (payload.startDate) payload.startDate = new Date(payload.startDate).toISOString()
    if (payload.endDate) payload.endDate = new Date(payload.endDate).toISOString()
  
    console.log("Submitting payload:", payload)

    setIsSubmitting(true)

    dispatch(createPolicy(payload) as any)
      .unwrap()
      .then((newPolicy: any) => {
        // Success is handled by the useEffect above
        console.log("Policy created successfully:", newPolicy)
      })
      .catch((err: any) => {
        console.error("Failed to create policy:", err)
        setIsSubmitting(false)
        toast({
          variant: "destructive",
          title: "Error Creating Policy ❌",
          description: typeof err === "string" ? err : err?.message || "Failed to create policy. Please check your inputs and try again.",
          duration: 5000,
          className: "border-l-4 border-red-500",
        })
      })
  }

  const handleCancel = () => {
    // Check if form has changes
    const hasChanges = Object.values(formData).some(value => 
      value !== "" && value !== 0 && value !== "NGN" && value !== 100
    )
    
    if (hasChanges && !isSuccess) {
      if (window.confirm("You have unsaved changes. Are you sure you want to leave?")) {
        navigate("/underwritings")
      }
    } else {
      navigate("/underwritings")
    }
  }

  const filteredProducts = (products || []).filter(p => p.riskID === riskClass)
  const productOptions = filteredProducts.map(p => ({ value: p.productID, label: p.productName }))
  const branchOptions = (branches || []).map(b => ({ value: b.branchID, label: b.description }))
  const agentOptions = (agents || []).map(a => ({ value: a.partyID, label: a.party }))
  const mktStaffOptions = (mktStaffs || []).map(s => ({ value: s.mktStaffID, label: s.staffName }))

  const businessTypeSelectOptions = (businessTypeOptions || []).map(opt => ({ 
    value: opt.value || opt, 
    label: opt.label || opt 
  }))

  const accountTypeSelectOptions = (accountTypeOptions || []).map(opt => ({ 
    value: opt.value || opt, 
    label: opt.label || opt 
  }))

  const busChannelSelectOptions = (busChannelOptions || []).map(opt => ({ 
    value: opt.value || opt, 
    label: opt.label || opt 
  }))

  const subChannelSelectOptions = (subChannelOptions || []).map(opt => ({ 
    value: opt.value || opt, 
    label: opt.label || opt 
  }))

  const bizSourceSelectOptions = (bizSourceOptions || []).map(source => ({ 
    value: source.value || source.code || source, 
    label: source.label || source.description || source 
  }))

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

  // Determine button state
  const isButtonDisabled = isSubmitting || loading.createPolicy || isSuccess

  return (
    <div className="create-policy-container">
      <div className="create-policy-header">
        <h1>Create New Policy</h1>
        <div className="header-actions">
          <Button 
            onClick={handleCancel} 
            variant="outline" 
            className="bg-white border-gray-300 hover:bg-gray-50 text-gray-700"
            disabled={isButtonDisabled}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={isButtonDisabled}
            className={`${isSuccess ? 'bg-green-600 hover:bg-green-700' : 'bg-indigo-600 hover:bg-indigo-700'} text-white shadow-sm`}
          >
            {isSubmitting ? (
              <>
                <span className="animate-spin inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2"></span>
                Creating...
              </>
            ) : isSuccess ? (
              <>
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Created! ✅
              </>
            ) : (
              "Create Policy"
            )}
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

        {error.createPolicy && !isSuccess && (
          <div className="error-message border border-red-200 bg-red-50 text-red-600 rounded-md p-4 mb-6">
            {typeof error.createPolicy === 'string' 
              ? error.createPolicy 
              : error.createPolicy?.message || "An error occurred while creating the policy"}
          </div>
        )}

        {/* ✅ Success banner */}
        {isSuccess && (
          <div className="success-message border border-green-200 bg-green-50 text-green-700 rounded-md p-4 mb-6 flex items-center gap-3">
            <div className="flex-shrink-0 w-6 h-6 rounded-full bg-green-500 flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <p className="font-medium">Policy created successfully! ✅</p>
              {currentPolicy?.proposalNo && (
                <p className="text-sm">Policy Number: <span className="font-mono font-semibold">{currentPolicy.proposalNo}</span></p>
              )}
            </div>
          </div>
        )}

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
                isDisabled={businessId !== "All" && businessId !== null || isButtonDisabled}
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
                isDisabled={!riskClass || isButtonDisabled}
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
                isDisabled={isButtonDisabled}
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
                isDisabled={isButtonDisabled}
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
                isDisabled={isButtonDisabled}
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
                disabled={isButtonDisabled}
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
                disabled={isButtonDisabled}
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
                    isDisabled={isButtonDisabled}
                  />
                </div>

                <div className="form-field">
                  <Label htmlFor="surname">Surname *</Label>
                  <Input
                    id="surname"
                    value={formData.surname}
                    onChange={(e) => handleInputChange("surname", e.target.value)}
                    placeholder="Doe"
                    disabled={isButtonDisabled}
                  />
                </div>

                <div className="form-field">
                  <Label htmlFor="firstName">First Name *</Label>
                  <Input
                    id="firstName"
                    value={formData.firstName}
                    onChange={(e) => handleInputChange("firstName", e.target.value)}
                    placeholder="John"
                    disabled={isButtonDisabled}
                  />
                </div>
                <div className="form-field ">
                  <Label htmlFor="otherNames">Other Names</Label>
                  <Input
                    id="otherNames"
                    value={formData.otherNames}
                    onChange={(e) => handleInputChange("otherNames", e.target.value)}
                    placeholder="Middle Name etc."
                    disabled={isButtonDisabled}
                  />
                </div>
              </>
            ) : (
              <div className="form-field ">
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
                  isDisabled={isButtonDisabled}
                />
              </div>
            )}

            <div className="form-field ">
              <Label htmlFor="insAddress">Address *</Label>
              <textarea
                id="insAddress"
                className="form-textarea"
                rows={3}
                value={formData.insAddress}
                onChange={(e) => handleInputChange("insAddress", e.target.value)}
                placeholder="Full Street Address"
                disabled={isButtonDisabled}
              />
            </div>

            <div className="form-field">
              <Label htmlFor="insMobilePhone">Mobile Phone *</Label>
              <Input
                id="insMobilePhone"
                value={formData.insMobilePhone}
                onChange={(e) => handleInputChange("insMobilePhone", e.target.value)}
                placeholder="Enter mobile number"
                disabled={isButtonDisabled}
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
                disabled={isButtonDisabled}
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
                isDisabled={isButtonDisabled}
                classNamePrefix="react-select"
              />
            </div>
          </div>
        </div>

        <div className="form-section">
          <h3>Agent & Marketing Information</h3>
          <div className="form-grid">
            <div className="form-field">
              <Label htmlFor="mktStaffID">Marketing Staff *</Label>
              <Select
                options={mktStaffOptions}
                value={mktStaffOptions.find(s => s.value === formData.mktStaffID) || null}
                onChange={(opt: SingleValue<{ value: string; label: string }>) => handleInputChange("mktStaffID", opt?.value ?? "")}
                placeholder="Select Marketing Staff"
                isDisabled={isButtonDisabled}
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
                disabled={isButtonDisabled}
              />
            </div>

            <div className="form-field">
              <Label htmlFor="endDate">End Date *</Label>
              <Input
                id="endDate"
                type="date"
                value={formData.endDate ? formData.endDate.split('T')[0] : ""}
                onChange={e => handleInputChange("endDate", e.target.value)}
                disabled={isButtonDisabled}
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
                disabled={isButtonDisabled}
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
                isDisabled={isFetchingRate || isButtonDisabled}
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
                disabled={isFetchingRate || isButtonDisabled}
              />
            </div>
          </div>
        </div>

        <div className="footer-actions">
          <Button 
            onClick={handleCancel} 
            variant="outline" 
            className="bg-white border-gray-300 hover:bg-gray-50 text-gray-700"
            disabled={isButtonDisabled}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={isButtonDisabled}
            className={`${isSuccess ? 'bg-green-600 hover:bg-green-700' : 'bg-indigo-600 hover:bg-indigo-700'} text-white shadow-sm px-8`}
          >
            {isSubmitting ? (
              <>
                <span className="animate-spin inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2"></span>
                Creating Policy...
              </>
            ) : isSuccess ? (
              <>
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Created! ✅
              </>
            ) : (
              "Create Policy"
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}

export default CreatePolicy