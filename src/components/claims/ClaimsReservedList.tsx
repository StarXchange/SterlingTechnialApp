//@ts-nocheck
import { Filter, Search, FilePlus2, PlayCircle, Loader2 } from "lucide-react"
import { useEffect, useState } from "react"
import { useDispatch, useSelector } from "react-redux"
import { useNavigate } from "react-router-dom"
import type { AppDispatch, RootState } from "../../features/store"
import {
    setSelectedRiskFilter,
} from "../../features/reducers/underwriteReducers/underwritingSlice"
import { fetchReservations } from "../../features/reducers/claimsReducers/claimsSlice"
import { getAllRisks } from "../../features/reducers/adminReducers/riskSlice"
import { Button } from "../ui/new-button"
import { Input as NewInput } from "../ui/new-input"
import "./ClaimsNotifications.css"
import "./ClaimsReserved.css"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../ui/collapsible"
import { Checkbox } from "../ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/new-select"

const PROCESS_STATUS_CLASSES: Record<string, string> = {
    OPEN: "cn-status-pending",
    PENDING: "cn-status-pending",
    CLOSED: "cn-status-converted",
    ON_HOLD: "cn-status-calculated",
    CALCULATED: "cn-status-calculated",
    CONVERTED: "cn-status-converted",
}

const getProcessBadge = (status?: string) => {
    if (!status) return <span className="text-gray-300 text-xs">—</span>
    const cls = PROCESS_STATUS_CLASSES[status.toUpperCase().replace(/ /g, "_")] ?? ""
    return <span className={`cn-status-badge ${cls}`}>{status}</span>
}

const ESTIMATED_TYPE_LABELS: Record<string, string> = {
    total_loss: "Total Loss",
    partial_loss: "Partial Loss",
    excess_of_loss: "Excess of Loss",
    constructive_total_loss: "Constructive Total Loss",
}

type ClaimsReservedListProps = {
    businessId: string | null
    heading?: string
}

const ClaimsReservedList = ({ businessId, heading = "Registered Claims" }: ClaimsReservedListProps) => {
    const dispatch = useDispatch<AppDispatch>()
    const navigate = useNavigate()

    const [selectedRow, setSelectedRow] = useState<any>(null)

    const { loading: uLoading, searchTerm, activeTab, selectedRiskFilter } = useSelector(
        (state: RootState) => state.underwritings,
    )
    const { reservations, loadingReservations, pagination } = useSelector(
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
    const [filteredReservations, setFilteredReservations] = useState<any>(null)

    const clearFilters = () => {
        setFilterCriteria({ searchField: "fullName", searchValue: "", startDate: "", endDate: "" })
        setFilteredReservations(null)
    }

    useEffect(() => {
        dispatch(getAllRisks({ pageNumber: 1, pageSize: 100 }) as any)
    }, [dispatch])

    useEffect(() => {
        dispatch(fetchReservations({ page: pagination.page, pageSize: pagination.pageSize }) as any)
    }, [dispatch, pagination.page, pagination.pageSize, selectedRiskFilter])

    useEffect(() => {
        dispatch(setSelectedRiskFilter(businessId))
    }, [])

    const handlePageChange = (newPage: number) => {
        dispatch(fetchReservations({ page: newPage, pageSize: pagination.pageSize }) as any)
    }

    const filteredReservationsList = reservations.filter((res) => {
        const safeLower = (val?: string) => val?.toLowerCase() ?? ""
        const matchesSearch =
            safeLower(res.policyNo || "").includes(searchTerm.toLowerCase()) ||
            safeLower(res.insuredName || "").includes(searchTerm.toLowerCase())
        if (selectedRiskFilter != null && selectedRiskFilter !== "") return matchesSearch && res.subRisk === selectedRiskFilter;
        return matchesSearch
    })

    const applyFilters = () => {
        let filtered = [...filteredReservationsList]
        if (filterCriteria.searchValue.trim()) {
            filtered = filtered.filter((res) => {
                const v = filterCriteria.searchValue.toLowerCase()
                if (filterCriteria.searchField === "fullName")
                    return `${res.insuredName || ""}`.toLowerCase().includes(v)
                return res.policyNo?.toLowerCase().includes(v)
            })
        }
        if (filterCriteria.startDate)
            filtered = filtered.filter((res) => new Date(res.entryDate) >= new Date(filterCriteria.startDate))
        if (filterCriteria.endDate)
            filtered = filtered.filter((res) => new Date(res.entryDate) <= new Date(filterCriteria.endDate))
        setFilteredReservations({ items: filtered, totalCount: filtered.length })
    }

    useEffect(() => {
        setFilteredReservations(null)
    }, [activeTab, searchTerm, selectedRiskFilter, reservations])

    const formatDate = (dateString?: string) => {
        if (!dateString) return "—"
        try { return new Date(dateString).toLocaleDateString() } catch { return "—" }
    }

    const handleRowClick = (res: any) => {
        setSelectedRow(res);
        // Optional: navigating on click if they expect it to "open" immediately
        // navigate(`/claims/reserved/estimate/${res.registerID}`);
    }

    const goToEstimate = () => {
        const claimRef = selectedRow?.registerID;
        if (claimRef) {
            navigate(`/claims/reserved/estimate/${claimRef}`);
        }
    }

    const handleProcessClaim = () => {
        if (selectedRow) {
            const finalClaimNo =selectedRow.registerID  || selectedRow.claimNo;
            if (finalClaimNo) {
                navigate(`/claims/payments/process/claim/${encodeURIComponent(finalClaimNo)}`);
            }
        }
    }

    // Action handlers

    if (loadingReservations && !reservations.length)
        return <div className="cn-loading">Loading registered claims...</div>

    return (
        <div className="cn-container crl-root">
            <div className="cn-header">
                <div><h1>{heading}</h1></div>
            </div>

            {/* ── Filter bar ───────────────────────────────────── */}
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
                                    <Checkbox checked={searchFilter} />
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
                                                <SelectItem value="policyNo">Policy No</SelectItem>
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

            {/* ── Table ────────────────────────────────────────── */}
            <div className="cn-table-container relative">
                {loadingReservations && (
                    <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-10 flex items-center justify-center">
                        <div className="flex flex-col items-center gap-3">
                            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
                            <p className="text-sm font-medium text-gray-600">Loading registered claims...</p>
                        </div>
                    </div>
                )}
                {(filteredReservations?.items || filteredReservationsList).length === 0 ? (
                    <div className="cn-empty">
                        <div className="bg-gray-100 p-4 rounded-full mb-4">
                            <Filter className="h-8 w-8 text-gray-400" />
                        </div>
                        <p className="font-medium text-gray-900">No registered claims found</p>
                        <p className="text-sm text-gray-500 mb-6">No claims match the current filters.</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr>
                                    <th className="w-[50px] text-center">#</th>
                                    <th className="w-[150px]">Claim No</th>
                                    <th className="w-[100px]">Entry Date</th>
                                    <th className="max-w-[180px]">Client Name</th>
                                    <th className="max-w-[150px]">Broker</th>
                                    <th className="w-[130px]">Estimate Type</th>
                                    <th className="w-[100px]">Notify Date</th>
                                    <th className="w-[130px] text-right">Estimate Amount</th>
                                    <th className="w-[130px]">Process Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(filteredReservations?.items || filteredReservationsList).map((res: any, idx: number) => (
                                    <tr
                                        key={res.registerID}
                                        onClick={() => handleRowClick(res)}
                                        onDoubleClick={() => navigate(`/claims/reserved/estimate/${res.registerID}`)}
                                        className={`crl-row ${selectedRow?.registerID === res.registerID ? "crl-row--selected" : ""}`}
                                    >
                                        <td className="text-center text-xs text-gray-400 font-mono">{idx + 1}</td>
                                        <td className="font-medium text-indigo-900 text-xs text-blue-600 cursor-pointer hover:underline" onClick={(e) => { e.stopPropagation(); navigate(`/claims/reserved/estimate/${res.registerID}`); }}>
                                            {res.claimNo
                                                ? res.claimNo
                                                : <span className="text-gray-400 italic">{res.registerID ?? "—"}</span>}
                                        </td>
                                        <td className="text-xs text-gray-500">
                                            {formatDate(res.entryDate)}
                                        </td>
                                        <td className="truncate max-w-[180px]" title={res.insuredName ?? ""}>
                                            {res.insuredName ?? <span className="text-gray-300">—</span>}
                                        </td>
                                        <td className="truncate max-w-[150px] text-xs text-gray-600">
                                            {res.party ?? <span className="text-gray-300">—</span>}
                                        </td>
                                        <td className="text-xs">
                                            {res.estimateType
                                                ? (ESTIMATED_TYPE_LABELS[res.estimateType] ?? res.estimateType)
                                                : <span className="text-gray-300">—</span>}
                                        </td>
                                        <td className="text-xs text-gray-500">
                                            {formatDate(res.notifyDate)}
                                        </td>
                                        <td className="text-right font-semibold text-gray-900 text-xs">
                                            {res.amtReserved !== null && res.amtReserved !== undefined
                                                ? new Intl.NumberFormat("en-NG", { style: "currency", currency: res.fxType ?? "NGN" }).format(Number(res.amtReserved))
                                                : <span className="text-gray-300">—</span>}
                                        </td>
                                        <td>
                                            {getProcessBadge(res.payStatus ?? res.claimStatus)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* ── Pagination ───────────────────────────────────── */}
            <div className="cn-pagination" style={{ marginBottom: selectedRow ? "60px" : "0" }}>
                <span className="cn-pagination-info">
                    {filteredReservations ? (
                        <>Showing <span className="font-semibold">{filteredReservations.totalCount}</span> filtered results</>
                    ) : (
                        <>Page <span className="font-semibold">{pagination.page}</span> of <span className="font-semibold">{pagination.totalPages}</span> (<span className="font-semibold">{pagination.totalCount}</span> total)</>
                    )}
                </span>
                <div className="flex gap-2">
                    <Button onClick={() => handlePageChange(pagination.page - 1)} disabled={!pagination.hasPrevious} size="sm" variant="outline" className="text-gray-700 border-gray-300">Previous</Button>
                    <Button onClick={() => handlePageChange(pagination.page + 1)} disabled={!pagination.hasNext} size="sm" variant="outline" className="text-gray-700 border-gray-300">Next</Button>
                </div>
            </div>

            {/* ── Action Bar ───────────────────────────────────── */}
            <div className={`crl-action-bar ${selectedRow ? "crl-action-bar--visible" : ""}`}>
                <div className="crl-action-bar__info">
                    <span className="crl-action-bar__label">Selected:</span>
                    <span className="crl-action-bar__name">{selectedRow?.insuredName || "None"}</span>
                    {selectedRow && <span className="crl-action-bar__ref">{selectedRow.claimNo || selectedRow.registerID}</span>}
                </div>
                <div style={{ color: "#6366f1", fontWeight: 300, fontSize: 18, userSelect: "none" }}>|</div>
                <div className="crl-action-bar__actions">
                    <button className="crl-action-btn crl-action-btn--primary" onClick={goToEstimate}>
                        <FilePlus2 size={15} /> View Estimates
                    </button>
                    <button className="crl-action-bar__close" onClick={() => setSelectedRow(null)}>
                        ✕
                    </button>
                </div>
            </div>
        </div>
    )
}

export default ClaimsReservedList
