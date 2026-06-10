//@ts-nocheck
//@ts-nocheck
// @ts-nocheck

import { Filter, Search, RefreshCcw, CornerDownRight, FileEdit, Eye } from "lucide-react"

import { useEffect, useState } from "react"

import { useDispatch, useSelector } from "react-redux"

import { useNavigate, useParams } from "react-router-dom"

import type { RootState, AppDispatch } from "../../../features/store"

import {
  fetchPolicies,
  setSearchTerm,
  setActiveTab,
  setSelectedRiskFilter,
  deletePolicy,
} from "../../../features/reducers/underwriteReducers/underwritingSlice"

import { getAllRisks } from "../../../features/reducers/adminReducers/riskSlice"

import { Button } from "../../ui/new-button"

import { Input as NewInput } from "../../ui/new-input"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import Input from "../../ui/Input"

import "./Renewals.css"

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../../ui/collapsible"

import { Checkbox } from "../../ui/checkbox"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../ui/new-select"

// --- INTERNAL COMPONENT: RenewalList (Mirrors Underwriting.tsx) ---
type RenewalListProps = {
  businessId: string | null
}

const groupPolicies = (list: any[]) => {
  if (!list) return []

  // Simply return the policies without building copolicy chains
  return list.map(policy => ({
    ...policy,
    _isOutdated: false,
    _isChild: false,
    _depth: 0
  }))
}

const RenewalList = ({ businessId }: RenewalListProps) => {
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const { policies, loading, error, searchTerm, activeTab, selectedRiskFilter, pagination } = useSelector(
    (state: RootState) => state.underwritings,
  )

  const { risks } = useSelector((state: RootState) => state.risks)

  const [showRiskDropdown, setShowRiskDropdown] = useState(false)
  const [searchFilter, setSearchFilter] = useState(true)

  const [filterCriteria, setFilterCriteria] = useState({
    searchField: "fullName",
    searchValue: "",
    startDate: "",
    endDate: "",
    status: "all",
    coverCode: "",
  })

  const [filteredPolicies, setFilteredPolicies] = useState<any>(null)

  const clearFilters = () => {
    setFilterCriteria({
      searchField: "fullName",
      searchValue: "",
      startDate: "",
      endDate: "",
      status: "all",
      coverCode: "",
    })
    setFilteredPolicies(null)
  }

  // Load Policies with current risk filter
  useEffect(() => {
    // Ensure we are fetching with the correct page and risk
    dispatch(
      fetchPolicies({
        page: pagination.page,
        pageSize: pagination.pageSize,
        riskClass: selectedRiskFilter || "",
      }) as any,
    )
  }, [dispatch, pagination.page, pagination.pageSize, selectedRiskFilter])

  const handleSearch = (value: string) => {
    dispatch(setSearchTerm(value))
  }

  // Sync businessId param to selectedRiskFilter
  useEffect(() => {
    dispatch(setSelectedRiskFilter(businessId))
  }, [businessId, dispatch]) // Needs to update when businessId changes (tab switch)

  const handleRiskFilter = (riskID: string | null) => {
    dispatch(setSelectedRiskFilter(riskID))
    setShowRiskDropdown(false)
  }

  const handleRenewPolicy = (policyNo: string) => {
    navigate(`/underwritings/renewals/process/${encodeURIComponent(policyNo)}`)
  }

  const handlePageChange = (newPage: number) => {
    dispatch(
      fetchPolicies({
        page: newPage,
        pageSize: pagination.pageSize,
        riskClass: selectedRiskFilter || "",
      }) as any,
    )
  }


  const filteredPoliciesList = policies.filter((policy) => {
    const safeLower = (val?: string) => val?.toLowerCase() ?? ""

    const matchesSearch =
      safeLower(policy.proposalNo || "").includes(searchTerm.toLowerCase()) ||
      safeLower(policy.insSurname || "").includes(searchTerm.toLowerCase())

    // For Renewals, we might want to default to showing all statuses or filter by "expiring soon"
    // For now, mirroring Underwriting logic exactly as requested:
    if (selectedRiskFilter != null) {
      // Filter by Risk
      return matchesSearch && selectedRiskFilter == policy.riskID
    } else {
      return matchesSearch
    }
  })

  const applyFilters = () => {
    const tabFilteredPolicies = filteredPoliciesList
    if (!tabFilteredPolicies || tabFilteredPolicies.length === 0) {
      setFilteredPolicies({
        items: [],
        totalCount: 0,
      })
      return
    }

    let filtered = [...tabFilteredPolicies]

    if (filterCriteria.searchValue.trim()) {
      filtered = filtered.filter((policy) => {
        const searchValue = filterCriteria.searchValue.toLowerCase()
        switch (filterCriteria.searchField) {
          case "fullName":
            const fullName = `${policy.insSurname || ""} ${policy.insFirstname || ""}`.toLowerCase()
            return fullName.includes(searchValue)
          case "quoteNo":
            // Keeping searchField logic from Underwriting
            return policy.insOthernames?.toLowerCase().includes(searchValue)
          case "policyNo":
            return policy.proposalNo?.toLowerCase().includes(searchValue)
          case "coverCode":
            return policy.insMobilePhone?.toLowerCase().includes(searchValue)
          default:
            return true
        }
      })
    }

    if (filterCriteria.startDate) {
      filtered = filtered.filter((policy) => {
        const policyDate = new Date(policy.startDate)
        const startDate = new Date(filterCriteria.startDate)
        return policyDate >= startDate
      })
    }

    if (filterCriteria.endDate) {
      filtered = filtered.filter((policy) => {
        const policyDate = new Date(policy.startDate) // Note: Underwriting logic used startdate for both? Checking logic. yes.
        const endDate = new Date(filterCriteria.endDate)
        return policyDate <= endDate
      })
    }

    if (filterCriteria.status !== "all") {
      filtered = filtered.filter((policy) => policy.transSTATUS?.toLowerCase() === filterCriteria.status.toLowerCase())
    }

    if (filterCriteria.coverCode.trim()) {
      filtered = filtered.filter((policy) =>
        policy.companyID?.toLowerCase().includes(filterCriteria.coverCode.toLowerCase()),
      )
    }

    setFilteredPolicies({
      items: filtered,
      totalCount: filtered.length,
    })
  }

  useEffect(() => {
    setFilteredPolicies(null)
  }, [activeTab, searchTerm, selectedRiskFilter, policies])

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const getStatusBadge = (status: string) => {
    // using namespaced classes in Renewals.css
    const statusClasses = {
      PENDING: "renewals-status-pending",
      CALCULATED: "renewals-status-calculated",
      CONVERTED: "renewals-status-converted",
    }

    return (
      <span className={`renewals-status-badge ${statusClasses[status as keyof typeof statusClasses] || ""}`}>{status}</span>
    )
  }

  if (loading.fetchPolicies) {
    return <div className="renewals-loading">Loading policies...</div>
  }

  if (error.fetchPolicies) {
    return <div className="renewals-error">Error: {error.fetchPolicies}</div>
  }

  return (
    <div className="renewals-container">
      <div className="renewals-header">
        <h1>Policy Renewals</h1>
        {/* Removed Create Policy Button */}

      </div>

      <div className="renewals-controls">
        <Collapsible open={searchFilter} onOpenChange={setSearchFilter}>
          <div className="border-b border-gray-200">
            <CollapsibleTrigger asChild>
              <div className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50 transition-colors">
                <div className="flex items-center space-x-2 text-gray-700">
                  <Filter className="h-4 w-4" />
                  <span className="text-sm font-medium">Filter & Search</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-xs text-gray-500 mr-2">{searchFilter ? "Hide Filters" : "Show Filters"}</span>
                  <Checkbox checked={searchFilter} />
                </div>
              </div>
            </CollapsibleTrigger>

            <CollapsibleContent>
              <div className="px-6 pb-6 pt-4 bg-white">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
                  <div className="lg:col-span-1">
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">Search by</label>
                    <Select
                      value={filterCriteria.searchField}
                      onValueChange={(value) =>
                        setFilterCriteria((prev) => ({
                          ...prev,
                          searchField: value,
                        }))
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select field" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="fullName">Client Name</SelectItem>
                        <SelectItem value="policyNo">Proposal/Policy No</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="lg:col-span-1">
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">Search text</label>
                    <NewInput
                      value={filterCriteria.searchValue}
                      onChange={(e) =>
                        setFilterCriteria((prev) => ({
                          ...prev,
                          searchValue: e.target.value,
                        }))
                      }
                      placeholder="Enter search term..."
                      className="w-full"
                    />
                  </div>

                  <div className="lg:col-span-1">
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">Status</label>
                    <Select
                      value={filterCriteria.status}
                      onValueChange={(value) =>
                        setFilterCriteria((prev) => ({
                          ...prev,
                          status: value,
                        }))
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="All statuses" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All ({policies.filter((p) => (selectedRiskFilter != null ? selectedRiskFilter == p.riskID : p)).length})</SelectItem>
                        <SelectItem value="PENDING">Drafts ({policies.filter((p) => selectedRiskFilter != null ? p.transSTATUS === "PENDING" && selectedRiskFilter == p.riskID : p.transSTATUS === "PENDING").length})</SelectItem>
                        <SelectItem value="CALCULATED">Calculated ({policies.filter((p) => selectedRiskFilter != null ? p.transSTATUS === "CALCULATED" && selectedRiskFilter == p.riskID : p.transSTATUS === "CALCULATED").length})</SelectItem>
                        <SelectItem value="CONVERTED">Converted ({policies.filter((p) => selectedRiskFilter != null ? p.transSTATUS === "CONVERTED" && selectedRiskFilter == p.riskID : p.transSTATUS === "CONVERTED").length})</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="lg:col-span-1">
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">Start Date</label>
                    <NewInput
                      type="date"
                      value={filterCriteria.startDate}
                      onChange={(e) =>
                        setFilterCriteria((prev) => ({
                          ...prev,
                          startDate: e.target.value,
                        }))
                      }
                      className="w-full"
                    />
                  </div>

                  <div className="lg:col-span-1">
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">End Date</label>
                    <NewInput
                      type="date"
                      value={filterCriteria.endDate}
                      onChange={(e) =>
                        setFilterCriteria((prev) => ({
                          ...prev,
                          endDate: e.target.value,
                        }))
                      }
                      className="w-full"
                    />
                  </div>
                </div>

                <div className="flex gap-4 mt-6 border-t border-gray-100 pt-4 justify-end">
                  <Button variant="outline" className="text-gray-600 border-gray-300 hover:bg-gray-50" onClick={clearFilters}>
                    Clear Filters
                  </Button>
                  <Button className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm" onClick={applyFilters}>
                    <Search className="w-4 h-4 mr-2" />
                    Apply Filters
                  </Button>
                </div>
              </div>
            </CollapsibleContent>
          </div>
        </Collapsible>
      </div>

      <div className="renewals-table-container relative">
        {loading.fetchPolicies && (
          <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-10 flex items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
              <p className="text-sm font-medium text-gray-600">Loading renewals...</p>
            </div>
          </div>
        )}
        {(filteredPolicies?.items || filteredPoliciesList).length === 0 ? (
          <div className="renewals-no-policies">
            <div className="bg-gray-100 p-4 rounded-full mb-4">
              <Filter className="h-8 w-8 text-gray-400" />
            </div>
            <p className="font-medium text-gray-900">No policies found</p>
            <p className="text-sm text-gray-500 mb-6">Adjust your search/filters or select a different risk.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="w-[140px]">Policy No</th>
                  <th className="max-w-[180px]">Client Name</th>
                  <th className="w-[100px]">Status</th>
                  <th className="max-w-[150px]">Business</th>
                  <th className="w-[100px]">End Date</th>
                  <th className="text-right w-[120px]">Premium</th>
                  <th className="text-center w-[100px]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {groupPolicies(filteredPolicies?.items || filteredPoliciesList).map((policy: any) => (
                  <tr key={policy.proposalNo} className={policy._isOutdated ? "bg-gray-50/50" : ""}>
                    <td className="font-medium text-indigo-900 text-xs">
                      <div className="flex items-center">
                        {policy._isChild && (
                          <CornerDownRight className="w-4 h-4 text-gray-400 mr-2 ml-2" />
                        )}
                        <span className={policy._isOutdated ? "text-gray-500 line-through" : ""}>
                          {policy.proposalNo}
                        </span>
                      </div>
                    </td>
                    <td className="truncate max-w-[180px]" title={`${policy.insSurname} ${policy.insFirstname}`}>
                      <span className={policy._isOutdated ? "text-gray-500" : ""}>
                        {policy.insSurname} {policy.insFirstname}
                      </span>
                    </td>
                    <td>
                      <div className="flex flex-col gap-1 items-center">
                        {policy._isOutdated ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-gray-100 text-gray-600 border border-gray-200">
                            Outdated
                          </span>
                        ) : (
                          getStatusBadge(policy.transSTATUS)
                        )}

                        {!policy._isOutdated && policy.coPolicyNo && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-green-100 text-green-800 border border-green-200">
                            Renewed
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="truncate max-w-[150px]" title={risks.find((r) => r.riskID == policy.riskID)?.riskName}>
                      {risks.find((r) => r.riskID == policy.riskID)?.riskName}
                    </td>
                    <td className="text-xs text-gray-500">{formatDate(policy.endDate)}</td>
                    <td className="text-right font-semibold text-gray-900 text-xs">
                      {policy.grossPremium
                        ? new Intl.NumberFormat("en-NG", {
                          style: "currency",
                          currency: "NGN",
                        }).format(policy.grossPremium)
                        : "N/A"}
                    </td>

                    <td>
                      {!policy._isOutdated ? (
                        <div className="flex justify-center">
                        
                           <Button
  onClick={() => navigate(`/underwritings/renewals/calculate/${encodeURIComponent(policy.proposalNo)}`)}
  variant="outline"
  size="default"
  className="text-indigo-600 border-indigo-200 hover:bg-indigo-50"
  title="Edit Renewal Calculation"
>
  <FileEdit />
</Button>
                          <Button
                            onClick={() => handleRenewPolicy(policy.proposalNo)}
                            variant="default"
                            size="sm"
                            className="bg-emerald-600 hover:bg-emerald-700 text-white border-0"
                          >
                            <RefreshCcw />
                            Renew
                          </Button>
                        </div>
                      ) : (
                        <div className="flex justify-center">
                          <Button
                            onClick={() => navigate(`/underwritings/renewals/calculate/${policy.proposalNo}`)}
                            variant="outline"
                            size="sm"
                            className="text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                            title="View Outdated Renewal"
                          >
                            <Eye />
                            View
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="renewals-pagination">
        <span className="renewals-pagination-info">
          {filteredPolicies ? (
            <>Showing <span className="font-semibold">{filteredPolicies.totalCount}</span> filtered results</>
          ) : (
            <>
              Page <span className="font-semibold">{pagination.page}</span> of <span className="font-semibold">{pagination.totalPages}</span> (<span className="font-semibold">{pagination.totalCount}</span> total)
            </>
          )}
        </span>

        <div className="flex gap-2">
          {/* @ts-ignore */}
          <Button
            onClick={() => handlePageChange(pagination.page - 1)}
            disabled={!pagination.hasPrevious}
            size="sm"
            variant="outline"
            className="text-gray-700 border-gray-300"
          >
            Previous
          </Button>

          {/* @ts-ignore */}
          <Button
            onClick={() => handlePageChange(pagination.page + 1)}
            disabled={!pagination.hasNext}
            size="sm"
            variant="outline"
            className="text-gray-700 border-gray-300"
          >
            Next
          </Button>
        </div>
      </div>
    </div >
  )
}


// --- MAIN PAGE COMPONENT WITH TABS (Mirrors UnderwritingsPage.tsx) ---
const Renewals = () => {
  const dispatch = useDispatch<AppDispatch>()
  const { risks } = useSelector((state: RootState) => state.risks)
  const { businessId: businessIdParam } = useParams<{ businessId?: string }>()
  const businessId = businessIdParam ?? null;

  useEffect(() => {
    dispatch(getAllRisks({ pageNumber: 1, pageSize: 100 }) as any)
  }, [dispatch])

  // get a single tab object based on businessId (or "All" if none / not found)
  const tabs = (() => {
    if (!businessId) {
      return { title: "All", content: <RenewalList businessId={null} /> };
    }

    const risk = risks.find(r => String(r.riskID) === String(businessId));
    if (risk) {
      return { title: risk.riskName, content: <RenewalList businessId={risk.riskID} /> };
    }

    if (businessId == "Package") {
      return { title: "Package", content: <RenewalList businessId={"Package"} /> };
    }

    // fallback if param doesn't match any risk
    return { title: "All", content: <RenewalList businessId={null} /> };
  })();

  const [activeTab, setActiveTab] = useState<string | undefined>(undefined)

  // ✅ Whenever risks change, update the default active tab
  useEffect(() => {
    if (tabs) {
      setActiveTab(tabs.title)
    }
  }, [tabs, activeTab])

  return (
    <div className="max-w-[1200px] mx-auto mb-10">
      <div className="mb-5">
        {/* Page Header used to be here in UnderwritingsPage, but RenewalList has its own header. 
                However, UnderwritingsPage has "Underwriting" massive header. 
                RenewalList has "Policy Renewals". 
                I will remove the header from RenewalList if I want it exactly here, or keep it inside.
                The UnderwritingsPage structure puts tab headers below title. 
                I'll keep standard structure: Title -> Tabs -> Content (RenewalList).
            */}
        <h1 className="text-2xl font-semibold text-[#111827] m-0">Policy Renewals</h1>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="w-full flex flex-wrap">
          <TabsTrigger
            key={tabs.title}
            value={tabs.title}
            className="flex-1 min-w-[100px] hover:bg-neutral-200"
          >
            {tabs.title}
          </TabsTrigger>
        </TabsList>

        <TabsContent key={tabs.title} value={tabs.title}>
          {tabs.content}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Renewals;
