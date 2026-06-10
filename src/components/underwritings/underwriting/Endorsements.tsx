//@ts-nocheck
//@ts-nocheck
// @ts-nocheck
import { Filter, Search, Loader2, FileEdit, Eye, ClipboardEdit } from "lucide-react"
import { useEffect, useState } from "react"
import { useDispatch, useSelector } from "react-redux"
import { useNavigate, useParams } from "react-router-dom"
import type { RootState, AppDispatch } from "../../../features/store"
import {
  fetchPolicies,
  setSearchTerm,
  setSelectedRiskFilter,
} from "../../../features/reducers/underwriteReducers/underwritingSlice"
import { getAllRisks } from "../../../features/reducers/adminReducers/riskSlice"
import { Button } from "../../ui/new-button"
import { Input as NewInput } from "../../ui/new-input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import "./Endorsements.css"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../../ui/collapsible"
import { Checkbox } from "../../ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../ui/new-select"

type EndorsementListProps = {
  businessId: string | null
}

const EndorsementList = ({ businessId }: EndorsementListProps) => {
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const { policies, loading, error, searchTerm, selectedRiskFilter, pagination } = useSelector(
    (state: RootState) => state.underwritings,
  )

  const { risks } = useSelector((state: RootState) => state.risks)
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

  // Load Policies
  useEffect(() => {
    dispatch(
      fetchPolicies({
        page: pagination.page,
        pageSize: pagination.pageSize,
        riskClass: selectedRiskFilter || "",
      }) as any,
    )
  }, [dispatch, pagination.page, pagination.pageSize, selectedRiskFilter])

  // Sync businessId param
  useEffect(() => {
    dispatch(setSelectedRiskFilter(businessId))
  }, [businessId, dispatch])

  const handleEndorsePolicy = (policyNo: string) => {
    navigate(`/underwritings/endorsements/process/${encodeURIComponent(policyNo)}`)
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

    if (selectedRiskFilter != null) {
      return matchesSearch && selectedRiskFilter == policy.riskID
    } else {
      return matchesSearch
    }
  })

  const applyFilters = () => {
    const tabFilteredPolicies = filteredPoliciesList
    if (!tabFilteredPolicies || tabFilteredPolicies.length === 0) {
      setFilteredPolicies({ items: [], totalCount: 0 })
      return
    }

    let filtered = [...tabFilteredPolicies]

    if (filterCriteria.searchValue.trim()) {
      filtered = filtered.filter((policy) => {
        const searchValue = filterCriteria.searchValue.toLowerCase()
        switch (filterCriteria.searchField) {
          case "fullName":
            return `${policy.insSurname || ""} ${policy.insFirstname || ""}`.toLowerCase().includes(searchValue)
          case "policyNo":
            return policy.proposalNo?.toLowerCase().includes(searchValue)
          default:
            return true
        }
      })
    }

    if (filterCriteria.startDate) {
      filtered = filtered.filter((policy) => new Date(policy.startDate) >= new Date(filterCriteria.startDate))
    }

    if (filterCriteria.endDate) {
      filtered = filtered.filter((policy) => new Date(policy.startDate) <= new Date(filterCriteria.endDate))
    }

    if (filterCriteria.status !== "all") {
      filtered = filtered.filter((policy) => policy.transSTATUS?.toLowerCase() === filterCriteria.status.toLowerCase())
    }

    setFilteredPolicies({
      items: filtered,
      totalCount: filtered.length,
    })
  }

  useEffect(() => {
    setFilteredPolicies(null)
  }, [searchTerm, selectedRiskFilter, policies])

  const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString()

  const getStatusBadge = (status: string) => {
    const statusClasses = {
      PENDING: "endorsements-status-pending",
      CALCULATED: "endorsements-status-calculated",
      CONVERTED: "endorsements-status-active", // Changed to Active for endorsements context? Or stick to Converted
    }
    return (
      <span className={`endorsements-status-badge ${statusClasses[status as keyof typeof statusClasses] || ""}`}>{status}</span>
    )
  }

  if (loading.fetchPolicies) {
    return <div className="endorsements-loading">Loading policies...</div>
  }

  if (error.fetchPolicies) {
    return <div className="endorsements-error">Error: {error.fetchPolicies}</div>
  }

  // Use flat list instead of groupPolicies
  const displayList = filteredPolicies?.items || filteredPoliciesList

  return (
    <div className="endorsements-container">
      <div className="endorsements-header">
        <h1>Policy Endorsements</h1>
      </div>

      <div className="endorsements-controls">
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
                  {/* Filters UI matching Renewals but simplified/cleaned if needed */}
                  <div className="lg:col-span-1">
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">Search by</label>
                    <Select value={filterCriteria.searchField} onValueChange={(val) => setFilterCriteria(p => ({ ...p, searchField: val }))}>
                      <SelectTrigger className="w-full"><SelectValue placeholder="Select field" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="fullName">Client Name</SelectItem>
                        <SelectItem value="policyNo">Policy No</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="lg:col-span-1">
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">Search text</label>
                    <NewInput value={filterCriteria.searchValue} onChange={(e) => setFilterCriteria(p => ({ ...p, searchValue: e.target.value }))} placeholder="Search..." className="w-full" />
                  </div>
                  <div className="lg:col-span-1">
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">Status</label>
                    <Select value={filterCriteria.status} onValueChange={(val) => setFilterCriteria(p => ({ ...p, status: val }))}>
                      <SelectTrigger className="w-full"><SelectValue placeholder="All" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All</SelectItem>
                        <SelectItem value="PENDING">Pending</SelectItem>
                        <SelectItem value="CONVERTED">Active (Converted)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="lg:col-span-1">
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">Start Date</label>
                    <NewInput type="date" value={filterCriteria.startDate} onChange={(e) => setFilterCriteria(p => ({ ...p, startDate: e.target.value }))} className="w-full" />
                  </div>
                  <div className="lg:col-span-1">
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">End Date</label>
                    <NewInput type="date" value={filterCriteria.endDate} onChange={(e) => setFilterCriteria(p => ({ ...p, endDate: e.target.value }))} className="w-full" />
                  </div>
                </div>
                <div className="flex gap-4 mt-6 border-t border-gray-100 pt-4 justify-end">
                  <Button variant="outline" onClick={clearFilters}>Clear</Button>
                  <Button onClick={applyFilters}>Apply</Button>
                </div>
              </div>
            </CollapsibleContent>
          </div>
        </Collapsible>
      </div>

      <div className="endorsements-table-container relative">
        {loading.fetchPolicies && <div className="absolute inset-0 bg-white/80 z-10 flex items-center justify-center"><Loader2 className="animate-spin" /></div>}
        {displayList.length === 0 ? (
          <div className="endorsements-no-policies">
            <p>No policies found.</p>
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
                {displayList.map((policy: any) => (
                  <tr key={policy.proposalNo}>
                    <td className="font-medium text-indigo-900 text-xs">{policy.proposalNo}</td>
                    <td className="truncate max-w-[180px]">{policy.insSurname} {policy.insFirstname}</td>
                    <td>{getStatusBadge(policy.transSTATUS)}</td>
                    <td className="truncate max-w-[150px]">{risks.find((r) => r.riskID == policy.riskID)?.riskName}</td>
                    <td className="text-xs text-gray-500">{formatDate(policy.endDate)}</td>
                    <td className="text-right font-semibold text-gray-900 text-xs">
                      {policy.grossPremium ? new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" }).format(policy.grossPremium) : "N/A"}
                    </td>
                    <td>
                      <div className="flex justify-center">
                        <Button
                          onClick={() => handleEndorsePolicy(policy.proposalNo)}
                          variant="default"
                          size="sm"
                          className="bg-indigo-600 hover:bg-indigo-700 text-white border-0"
                        >
                          <ClipboardEdit className="w-4 h-4 mr-1" />
                          Endorse
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="endorsements-pagination">
        {/* Simplified pagination for brevity */}
        <span className="text-sm text-gray-500">Page {pagination.page} of {pagination.totalPages}</span>
        <div className="flex gap-2">
          <Button onClick={() => handlePageChange(pagination.page - 1)} disabled={!pagination.hasPrevious} size="sm" variant="outline">Prev</Button>
          <Button onClick={() => handlePageChange(pagination.page + 1)} disabled={!pagination.hasNext} size="sm" variant="outline">Next</Button>
        </div>
      </div>
    </div>
  )
}

const Endorsements = () => {
  const dispatch = useDispatch<AppDispatch>()
  const { risks } = useSelector((state: RootState) => state.risks)
  const { businessId: businessIdParam } = useParams<{ businessId?: string }>()
  const businessId = businessIdParam ?? null;

  useEffect(() => {
    dispatch(getAllRisks({ pageNumber: 1, pageSize: 100 }) as any)
  }, [dispatch])

  const tabs = (() => {
    if (!businessId) return { title: "All", content: <EndorsementList businessId={null} /> };
    const risk = risks.find(r => String(r.riskID) === String(businessId));
    if (risk) return { title: risk.riskName, content: <EndorsementList businessId={risk.riskID} /> };
    return { title: "All", content: <EndorsementList businessId={null} /> };
  })();

  const [activeTab, setActiveTab] = useState<string | undefined>(undefined)

  useEffect(() => {
    if (tabs) setActiveTab(tabs.title)
  }, [tabs])

  return (
    <div className="max-w-[1200px] mx-auto mb-10">
      <div className="mb-5">
        <h1 className="text-2xl font-semibold text-[#111827] m-0">Policy Endorsements</h1>
      </div>
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="w-full flex flex-wrap">
          <TabsTrigger key={tabs.title} value={tabs.title} className="flex-1 min-w-[100px] hover:bg-neutral-200">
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

export default Endorsements;
