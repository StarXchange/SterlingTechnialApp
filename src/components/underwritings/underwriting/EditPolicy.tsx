//@ts-nocheck
//@ts-nocheck
import { useEffect, useState } from "react"
import { useDispatch, useSelector } from "react-redux"
import { useNavigate, useParams, useOutletContext, useLocation } from "react-router-dom"
import type { RootState } from "../../../features/store"
import Select, { type SingleValue } from "react-select"
import {
  getPolicyByNumber,
  updatePolicy,
  clearMessages,
  fetchPolicyReport,
} from "../../../features/reducers/underwriteReducers/underwritingSlice"
import { getAllRisks } from "../../../features/reducers/adminReducers/riskSlice"
import { getAllProducts } from "../../../features/reducers/productReducers/productSlice"
import { getAllBranches } from "../../../features/reducers/companyReducers/branchSlice"
import { getAllAgents } from "../../../features/reducers/csuReducers/agentSlice"
import {
  fetchPolicies,
} from "../../../features/reducers/underwriteReducers/underwritingSlice"
import { Button } from "../../ui/new-button"
import Input from "../../ui/Input"
import { Label } from "../../ui/label"
import type { UpdatePolicyRequest } from "../../../types/underwriting"
import "./EditPolicy.css"
import { useToast } from "@/components/ui/use-toast"
import useProposalPDF from "@/hooks/use-proposal-pdf"
import {
  FileText,
  User,
  Calendar,
  DollarSign,
  Building,
  Briefcase,
  Layers,
  CreditCard,
  RefreshCcw
} from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "../../ui/alert"

const EditPolicy = () => {
  const { toast } = useToast()
  const { policyNo } = useParams<{ policyNo: string }>()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { downloadPDF } = useProposalPDF();



  const { currentPolicy, policies, loading, success, error } = useSelector((state: RootState) => state.underwritings)
  const { risks } = useSelector((state: RootState) => state.risks)
  const { products } = useSelector((state: RootState) => state.products)
  const { branches } = useSelector((state: RootState) => state.branches)
  const { agents } = useSelector((state: RootState) => state.parties)

  const [formData, setFormData] = useState<UpdatePolicyRequest>({
    surname: "",
    firstName: "",
    otherNames: "",
    insAddress: "",
    insMobilePhone: "",
    insEmail: "",
    insOccupation: "",
    bizSource: "",
    proportionRate: 0,
    remarks: "",
    modifiedBy: "SYSTEM",
  })

  const [validationErrors, setValidationErrors] = useState<string[]>([])

  // Get context from PolicyLayout
  const { isReadOnly, isRenewed } = useOutletContext<{ isReadOnly: boolean, isRenewed: boolean }>() || { isReadOnly: false, isRenewed: false }

  useEffect(() => {
    if (success.fetchPolicyReport) {
      dispatch(clearMessages())
      toast({
        title: "Report fetched succesfully!",
        description: "You can proceed to view the report in the downloads",
        duration: 3000,
        variant: "success",
      })
    } else if (error.fetchPolicyReport) {
      dispatch(clearMessages())
      toast({
        title: "Failed to download policy",
        duration: 3000,
        variant: "destructive"
      })
    }
  }, [dispatch, success.fetchPolicyReport, error.fetchPolicyReport])

  useEffect(() => {
    if (policyNo) {
      dispatch(getPolicyByNumber(policyNo) as any)
    }
    dispatch(getAllRisks({ pageNumber: 1, pageSize: 100 }) as any)
    dispatch(getAllBranches() as any)
    dispatch(getAllAgents({ pageNumber: 1, pageSize: 100 }) as any)

    // Ensure we have policies list to check against
    if (!policies || policies.length === 0) {
      dispatch(fetchPolicies({ page: 1, pageSize: 100, riskClass: "" }) as any)
    }
  }, [dispatch, policyNo])



  useEffect(() => {
    if (currentPolicy) {
      setFormData({
        surname: `${currentPolicy.insSurname}`,
        firstName: `${currentPolicy.insFirstname}`,
        otherNames: `${currentPolicy.insOthernames}`,
        insAddress: currentPolicy.insAddress,
        insMobilePhone: currentPolicy.insMobilePhone,
        insEmail: currentPolicy.insEmail,
        insOccupation: currentPolicy.insOccupation,
        bizSource: currentPolicy.bizSource,
        proportionRate: currentPolicy.proportionRate,
        remarks: currentPolicy.remarks || "",
        modifiedBy: "SYSTEM",
      })

      if (currentPolicy.subRiskID) {
        dispatch(getAllProducts({ riskId: currentPolicy.subRiskID, pageNumber: 1, pageSize: 100 }) as any)
      }
    }
  }, [currentPolicy, dispatch])

  useEffect(() => {
    if (success.updatePolicy) {
      dispatch(clearMessages())
    }
  }, [success.updatePolicy, dispatch])

  const handleInputChange = (field: keyof UpdatePolicyRequest, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (validationErrors.length > 0) {
      setValidationErrors([])
    }
  }

  const validateForm = (): string[] => {
    const errors: string[] = []

    if (!formData.surname) errors.push("Insured name is required")
    if (!formData.insAddress) errors.push("Address is required")
    if (!formData.insMobilePhone) errors.push("Mobile phone is required")
    if (!formData.insEmail) errors.push("Email is required")

    if (formData.insEmail && !/\S+@\S+\.\S+/.test(formData.insEmail)) {
      errors.push("Please enter a valid email address")
    }

    return errors
  }

const handleSubmit = async () => {
  const errors = validateForm()
  if (errors.length > 0) {
    setValidationErrors(errors)
    toast({
      title: "Validation Error",
      description: "Please fix the errors before saving.",
      variant: "destructive",
      duration: 3000
    })
    return
  }

  if (policyNo) {
    try {
      const result = await dispatch(updatePolicy({ proposalNo: policyNo, policyData: formData })).unwrap()
      toast({
        title: "Success!",
        description: "Policy updated successfully!",
        variant: "success",
        duration: 3000
      })
      dispatch(getPolicyByNumber(policyNo) as any)
    } catch (error) {
      toast({
        title: "Error",
        description: error || "Failed to update policy",
        variant: "destructive",
        duration: 3000
      })
    }
  }
}

  const location = useLocation();

  // Check if we're in renewal context based on URL
  const isRenewalContext = location.pathname.includes('/renewals/');

  const handleCancel = () => {
    // Navigate to renewals list if in renewal context, otherwise underwritings list
    navigate(isRenewalContext ? "/underwritings/renewals" : "/underwritings")
  }

  const handleDoUnderwriting = () => {
    if (policyNo) {
      // Navigate to renewal calculator if in renewal context, otherwise regular calculator
      const calculatorPath = isRenewalContext
        ? `/underwritings/renewals/calculate/${encodeURIComponent(policyNo)}`
        : `calculator${isReadOnly ? '?readonly=true' : ''}`;
      navigate(calculatorPath);
    }
  }

  const handleDoClause = () => {
    if (policyNo) {
      navigate(`/underwritings/clauses/${policyNo}`)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const formatCurrency = (amount: number | null) => {
    if (amount === null || amount === undefined) return "N/A"
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
    }).format(amount)
  }

  if (loading.fetchPolicies || !currentPolicy) {
    return <div className="edit-policy-loading">Loading policy...</div>
  }

  return (
    <div className="edit-policy-container">
      <div className="edit-policy-header">
        <div>
          <h1>Edit Policy</h1>
          <div className="flex items-center gap-3 mt-1">
            <p className="policy-number m-0">Policy No: {currentPolicy.proposalNo}</p>
            {isReadOnly && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 border border-gray-200">
                Outdated
              </span>
            )}
            {!isReadOnly && currentPolicy.coPolicyNo && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 border border-green-200">
                Renewed
              </span>
            )}
          </div>
        </div>
        <div className="header-actions">
          <Button onClick={handleCancel} variant="outline">
            Back to List
          </Button>
          <Button onClick={handleDoUnderwriting} variant="outline">
            View Details
          </Button>
          {!isReadOnly && (
            <Button onClick={handleSubmit} disabled={loading.updatePolicy}>
              {loading.updatePolicy ? "Saving..." : "Save Changes"}
            </Button>
          )}
        </div>
      </div>

      <div className="edit-policy-content">

        {validationErrors.length > 0 && (
          <div className="validation-errors">
            <h4>Please fix the following errors:</h4>
            <ul>
              {validationErrors.map((error, index) => (
                <li key={index}>{error}</li>
              ))}
            </ul>
          </div>
        )}

        {error.updatePolicy && <div className="error-message">{error.updatePolicy}</div>}

        {success.updatePolicy && <div className="success-message">Policy updated successfully!</div>}

        {/* Read-only policy information */}
        <div className="form-section readonly-section">
          <h3><FileText className="w-5 h-5 text-indigo-600" /> Policy Summary</h3>
          <div className="info-grid">
            <div className="info-item">
              <Label>Status</Label>
              <Input value={currentPolicy.transSTATUS || currentPolicy.status} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
            </div>
            <div className="info-item">
              <Label><Layers className="w-3 h-3 inline mr-1" /> Business Category</Label>
              <Input value={risks.find((r) => r.riskID == currentPolicy.riskID)?.riskName || ""} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
            </div>
            <div className="info-item">
              <Label><Briefcase className="w-3 h-3 inline mr-1" /> Subclass</Label>
              <Input value={currentPolicy.subRisk} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
            </div>
            <div className="info-item">
              <Label><Building className="w-3 h-3 inline mr-1" /> Branch</Label>
              <Input value={currentPolicy.branch} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
            </div>
            <div className="info-item">
              <Label><User className="w-3 h-3 inline mr-1" /> Agent</Label>
              <Input value={currentPolicy.party} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
            </div>
            <div className="info-item">
              <Label><User className="w-3 h-3 inline mr-1" /> Marketing Staff</Label>
              <Input value={currentPolicy.mktStaff} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
            </div>
            <div className="info-item">
              <Label><Calendar className="w-3 h-3 inline mr-1" /> Start Date</Label>
              <Input value={formatDate(currentPolicy.startDate)} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
            </div>
            <div className="info-item">
              <Label><Calendar className="w-3 h-3 inline mr-1" /> End Date</Label>
              <Input value={formatDate(currentPolicy.endDate)} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
            </div>
            <div className="info-item">
              <Label><DollarSign className="w-3 h-3 inline mr-1" /> Sum Insured</Label>
              <Input value={formatCurrency(currentPolicy.sumInsured)} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9 font-semibold" />
            </div>
            <div className="info-item">
              <Label><DollarSign className="w-3 h-3 inline mr-1" /> Gross Premium</Label>
              <Input value={formatCurrency(currentPolicy.grossPremium)} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9 font-semibold" />
            </div>
            <div className="info-item">
              <Label><CreditCard className="w-3 h-3 inline mr-1" /> Currency</Label>
              <Input value={currentPolicy.exCurrency} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
            </div>
            <div className="info-item">
              <Label><CreditCard className="w-3 h-3 inline mr-1" /> Exchange Rate</Label>
              <Input value={currentPolicy.exRate} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
            </div>
            <div className="info-item">
              <Label><Briefcase className="w-3 h-3 inline mr-1" /> Business Source</Label>
              <Input value={currentPolicy.bizSource || "N/A"} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
            </div>
            <div className="info-item">
              <Label><Briefcase className="w-3 h-3 inline mr-1" /> Business Type</Label>
              <Input value={currentPolicy.sourceType || "N/A"} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
            </div>
          </div>

          {currentPolicy.coPolicyNo && (
            <div className="mt-6">
              <Alert className="bg-blue-50 border-blue-200 text-blue-900">
                <RefreshCcw className="h-4 w-4 text-blue-600" />
                <AlertTitle className="text-blue-800">Renewal Information</AlertTitle>
                <AlertDescription className="text-blue-700 mt-1">
                  This policy is a renewal of Policy <strong>{currentPolicy.coPolicyNo}</strong>.
                </AlertDescription>
              </Alert>
            </div>
          )}
        </div>

        {/* Editable fields */}
        <div className="form-section">
          <h3>Insured Information (Editable)</h3>
          <div className="form-grid">
            <div className="form-field">
              <Label htmlFor="surname">Last Name *</Label>
              <Input
                id="surname"
                value={formData.surname}
                onChange={(e) => handleInputChange("surname", e.target.value)}
                placeholder="Enter last name"
                disabled={isReadOnly}
              />
            </div>

            <div className="form-field">
              <Label htmlFor="firstName">First Name *</Label>
              <Input
                id="firstName"
                value={formData.firstName}
                onChange={(e) => handleInputChange("firstName", e.target.value)}
                placeholder="Enter first name"
                disabled={isReadOnly}
              />
            </div>
            <div className="form-field form-field-full">
              <Label htmlFor="insuredName">Other Names *</Label>
              <Input
                id="fistName"
                value={formData.otherNames}
                onChange={(e) => handleInputChange("otherNames", e.target.value)}
                placeholder="Enter insured name"
                disabled={isReadOnly}
              />
            </div>

            <div className="form-field">
              <Label htmlFor="insAddress">Address *</Label>
              <textarea
                id="insAddress"
                value={formData.insAddress}
                onChange={(e) => handleInputChange("insAddress", e.target.value)}
                placeholder="Enter address"
                className="form-textarea"
                rows={3}
                disabled={isReadOnly}
              />
            </div>

            <div className="form-field">
              <Label htmlFor="insMobilePhone">Mobile Phone *</Label>
              <Input
                id="insMobilePhone"
                value={formData.insMobilePhone}
                onChange={(e) => handleInputChange("insMobilePhone", e.target.value)}
                placeholder="Enter mobile phone"
                disabled={isReadOnly}
              />
            </div>

            <div className="form-field">
              <Label htmlFor="insEmail">Email *</Label>
              <Input
                id="insEmail"
                type="email"
                value={formData.insEmail}
                onChange={(e) => handleInputChange("insEmail", e.target.value)}
                placeholder="Enter email"
                disabled={isReadOnly}
              />
            </div>

            <div className="form-field">
              <Label htmlFor="insOccupation">Occupation</Label>
              <Input
                id="insOccupation"
                value={formData.insOccupation}
                onChange={(e) => handleInputChange("insOccupation", e.target.value)}
                placeholder="Enter occupation"
                disabled={isReadOnly}
              />
            </div>

            <div className="form-field">

              <Label htmlFor="bizSource">Business Source</Label>
              <Select
                options={[
                  { value: "DIRECT", label: "Direct" },
                  { value: "BROKER", label: "Broker" },
                  { value: "AGENT", label: "Agent" }
                ]}
                value={{ value: formData.bizSource, label: formData.bizSource }}
                onChange={(opt: SingleValue<{ value: string; label: string }>) => handleInputChange("bizSource", opt?.value ?? "DIRECT")}
                classNamePrefix="react-select"
                isDisabled={isReadOnly}
              />
            </div>

            <div className="form-field">
              <Label htmlFor="proportionRate">Proportion Rate (%)</Label>
              <Input
                id="proportionRate"
                type="number"
                min="0"
                max="100"
                value={formData.proportionRate}
                onChange={(e) => handleInputChange("proportionRate", Number(e.target.value))}
                disabled
              />
            </div>

            <div className="form-field form-field-full">
              <Label htmlFor="remarks">Remarks</Label>
              <textarea
                id="remarks"
                value={formData.remarks}
                onChange={(e) => handleInputChange("remarks", e.target.value)}
                placeholder="Enter remarks"
                className="form-textarea"
                rows={3}
                disabled={isReadOnly}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default EditPolicy
