//@ts-nocheck
import { Filter, Search } from "lucide-react"
import { useEffect, useState } from "react"
import { useDispatch, useSelector } from "react-redux"
import { useNavigate } from "react-router-dom"
import type { AppDispatch, RootState } from "../../features/store"
import {
    setSelectedRiskFilter,
} from "../../features/reducers/underwriteReducers/underwritingSlice"
import { fetchClaimPayments } from "../../features/reducers/claimsReducers/claimsSlice"
import { getAllRisks } from "../../features/reducers/adminReducers/riskSlice"
import { Button } from "../ui/new-button"
import { Input as NewInput } from "../ui/new-input"
import "./ClaimsNotifications.css"
import "./ClaimsReserved.css"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../ui/collapsible"
import { Checkbox } from "../ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/new-select"
import { Loader2 } from "lucide-react"

const PAYMENT_STATUS_CLASSES: Record<string, string> = {
    APPROVED: "cn-status-converted",
    PENDING: "cn-status-pending",
    CONFIRMED: "cn-status-calculated",
}

const getStatusBadge = (status?: string) => {
    if (!status) return <span className="text-gray-300 text-xs">—</span>
    const cls = PAYMENT_STATUS_CLASSES[status.toUpperCase()] ?? ""
    return <span className={`cn-status-badge ${cls}`}>{status}</span>
}

type ClaimsPaymentsListProps = {
    businessId: string | null
    heading?: string
}

const ClaimsPaymentsList = ({ businessId, heading = "Claims Payments" }: ClaimsPaymentsListProps) => {
    const dispatch = useDispatch<AppDispatch>()
    const navigate = useNavigate()

    const { searchTerm, activeTab, selectedRiskFilter } = useSelector(
        (state: RootState) => state.underwritings,
    )
    const { claimPayments, loadingPayments, pagination } = useSelector(
        (state: RootState) => state.claims,
    )
    const { risks } = useSelector((state: RootState) => state.risks)

    const [searchFilter, setSearchFilter] = useState(true)
    const [filterCriteria, setFilterCriteria] = useState({
        searchField: "fullName",
        searchValue: "",
        startDate: "",
        endDate: "",
    })
    const [filteredPayments, setFilteredPayments] = useState<any>(null)

    const clearFilters = () => {
        setFilterCriteria({ searchField: "fullName", searchValue: "", startDate: "", endDate: "" })
        setFilteredPayments(null)
    }

    useEffect(() => {
        dispatch(getAllRisks({ pageNumber: 1, pageSize: 100 }) as any)
    }, [dispatch])

    useEffect(() => {
        dispatch(fetchClaimPayments({ page: pagination.page, pageSize: pagination.pageSize }) as any)
    }, [dispatch, pagination.page, pagination.pageSize, selectedRiskFilter])

    useEffect(() => {
        dispatch(setSelectedRiskFilter(businessId))
    }, [businessId, dispatch])

    const handlePageChange = (newPage: number) => {
        dispatch(fetchClaimPayments({ page: newPage, pageSize: pagination.pageSize }) as any)
    }

    const filteredPaymentsList = (claimPayments || []).filter((p) => {
        const safeLower = (val?: string) => val?.toLowerCase() ?? ""
        const matchesSearch =
            safeLower(p.policyNo || "").includes(searchTerm.toLowerCase()) ||
            safeLower(p.insuredName || "").includes(searchTerm.toLowerCase()) ||
            safeLower(p.claimNo || "").includes(searchTerm.toLowerCase())

        if (selectedRiskFilter != null && selectedRiskFilter !== "") {
            // Find risk name for manual match if needed, but subRisk in API is usually the string name
            const matchingRisk = risks?.find(r => r.riskID === selectedRiskFilter);
            if (matchingRisk) {
                return matchesSearch && safeLower(p.subRisk).includes(safeLower(matchingRisk.riskName));
            }
        }
        return matchesSearch
    })

    const applyFilters = () => {
        let filtered = [...filteredPaymentsList]
        if (filterCriteria.searchValue.trim()) {
            filtered = filtered.filter((p) => {
                const v = filterCriteria.searchValue.toLowerCase()
                if (filterCriteria.searchField === "fullName")
                    return `${p.insuredName || ""}`.toLowerCase().includes(v)
                return p.policyNo?.toLowerCase().includes(v) || p.claimNo?.toLowerCase().includes(v)
            })
        }
        if (filterCriteria.startDate)
            filtered = filtered.filter((p) => new Date(p.procDate) >= new Date(filterCriteria.startDate))
        if (filterCriteria.endDate)
            filtered = filtered.filter((p) => new Date(p.procDate) <= new Date(filterCriteria.endDate))
        setFilteredPayments({ items: filtered, totalCount: filtered.length })
    }

    useEffect(() => {
        setFilteredPayments(null)
    }, [activeTab, searchTerm, selectedRiskFilter, claimPayments])

    const formatDate = (dateString?: string) => {
        if (!dateString) return "—"
        try { return new Date(dateString).toLocaleDateString() } catch { return "—" }
    }

    const handleRowClick = (payment: any) => {
        navigate(`/claims/payments/edit/${payment.claimPaidID}`)
    }

    if (loadingPayments && !claimPayments.length)
        return <div className="cn-loading">Loading claim payments...</div>

    const displayList = filteredPayments?.items || filteredPaymentsList;

    return (
        <div className="cn-container crl-root">
            <div className="cn-header">
                <div><h1>{heading}</h1></div>
            </div>

            <div className="cn-controls">
                <Collapsible open={searchFilter} onOpenChange={setSearchFilter}>
                    <div className="border-b border-gray-200">
                        <CollapsibleTrigger asChild>
                            <div className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50 transition-colors">
                                <div className="flex items-center space-x-2 text-gray-700">
                                    <Filter className="h-4 w-4" />
                                    <span className="text-sm font-medium">Filter &amp; Search</span>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <span className="text-xs text-gray-500 mr-2">{searchFilter ? "Hide Filters" : "Show Filters"}</span>
                                    <Checkbox checked={searchFilter} onCheckedChange={(val) => setSearchFilter(!!val)} />
                                </div>
                            </div>
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                            <div className="px-6 pb-6 pt-4 bg-white">
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                                    <div>
                                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">Search by</label>
                                        <Select value={filterCriteria.searchField} onValueChange={(v) => setFilterCriteria((p) => ({ ...p, searchField: v }))}>
                                            <SelectTrigger className="w-full"><SelectValue placeholder="Select field" /></SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="fullName">Client Name</SelectItem>
                                                <SelectItem value="policyNo">Policy/Claim No</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div>
                                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">Search text</label>
                                        <NewInput value={filterCriteria.searchValue} onChange={(e) => setFilterCriteria((p) => ({ ...p, searchValue: e.target.value }))} placeholder="Enter search term..." className="w-full" />
                                    </div>
                                    <div>
                                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">Start Date</label>
                                        <NewInput type="date" value={filterCriteria.startDate} onChange={(e) => setFilterCriteria((p) => ({ ...p, startDate: e.target.value }))} className="w-full" />
                                    </div>
                                    <div>
                                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 block">End Date</label>
                                        <NewInput type="date" value={filterCriteria.endDate} onChange={(e) => setFilterCriteria((p) => ({ ...p, endDate: e.target.value }))} className="w-full" />
                                    </div>
                                </div>
                                <div className="flex gap-4 mt-6 border-t border-gray-100 pt-4 justify-end">
                                    <Button variant="outline" className="text-gray-600 border-gray-300 hover:bg-gray-50" onClick={clearFilters}>Clear Filters</Button>
                                    <Button className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm" onClick={applyFilters}>
                                        <Search className="w-4 h-4 mr-2" /> Apply Filters
                                    </Button>
                                </div>
                            </div>
                        </CollapsibleContent>
                    </div>
                </Collapsible>
            </div>

            <div className="cn-table-container relative">
                {loadingPayments && (
                    <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-10 flex items-center justify-center">
                        <div className="flex flex-col items-center gap-3">
                            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
                            <p className="text-sm font-medium text-gray-600">Loading claim payments...</p>
                        </div>
                    </div>
                )}
                {displayList.length === 0 ? (
                    <div className="cn-empty">
                        <div className="bg-gray-100 p-4 rounded-full mb-4">
                            <Filter className="h-8 w-8 text-gray-400" />
                        </div>
                        <p className="font-medium text-gray-900">No claim payments found</p>
                        <p className="text-sm text-gray-500 mb-6">No payments match the current filters.</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr>
                                    <th className="w-[50px] text-center">#</th>
                                    <th className="w-[150px]">Claim No</th>
                                    <th className="w-[150px]">Policy No</th>
                                    <th className="max-w-[200px]">Insured Name</th>
                                    <th className="w-[120px]">Process Date</th>
                                    <th className="w-[130px] text-right">Claim Amount</th>
                                    <th className="w-[120px]">Payee Type</th>
                                    <th className="w-[120px]">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {displayList.map((p: any, idx: number) => (
                                    <tr
                                        key={p.claimPaidID}
                                        onClick={() => handleRowClick(p)}
                                        className="crl-row"
                                    >
                                        <td className="text-center text-xs text-gray-400 font-mono">{idx + 1}</td>
                                        <td className="font-medium text-indigo-900 text-xs">{p.claimNo}</td>
                                        <td className="text-xs text-gray-600 font-mono">{p.policyNo}</td>
                                        <td className="truncate max-w-[200px]" title={p.insuredName}>
                                            {p.insuredName}
                                        </td>
                                        <td className="text-xs text-gray-500">
                                            {formatDate(p.procDate)}
                                        </td>
                                        <td className="text-right font-semibold text-gray-900 text-xs">
                                            {new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" }).format(Number(p.claimAmount))}
                                        </td>
                                        <td className="text-xs text-gray-600">{p.payeeType}</td>
                                        <td>
                                            {getStatusBadge(p.status)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            <div className="cn-pagination">
                <span className="cn-pagination-info">
                    {filteredPayments ? (
                        <>Showing <span className="font-semibold">{filteredPayments.totalCount}</span> filtered results</>
                    ) : (
                        <>Page <span className="font-semibold">{pagination.page}</span> of <span className="font-semibold">{pagination.totalPages}</span></>
                    )}
                </span>
                <div className="flex gap-2">
                    <Button onClick={() => handlePageChange(pagination.page - 1)} disabled={!pagination.hasPrevious} size="sm" variant="outline" className="text-gray-700 border-gray-300">Previous</Button>
                    <Button onClick={() => handlePageChange(pagination.page + 1)} disabled={!pagination.hasNext} size="sm" variant="outline" className="text-gray-700 border-gray-300">Next</Button>
                </div>
            </div>
        </div>
    )
}

export default ClaimsPaymentsList
