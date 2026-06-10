//@ts-nocheck
import { Filter, Search, Eye, FilePlus2, Edit } from "lucide-react"
import { useEffect, useState } from "react"
import { useDispatch, useSelector } from "react-redux"
import { useNavigate } from "react-router-dom"
import type { RootState } from "../../features/store"
import {
    setSelectedRiskFilter,
} from "../../features/reducers/underwriteReducers/underwritingSlice"
import { fetchNotifications } from "../../features/reducers/claimsReducers/claimsSlice"
import { getAllRisks } from "../../features/reducers/adminReducers/riskSlice"
import { Button } from "../ui/new-button"
import { Input as NewInput } from "../ui/new-input"
import "./ClaimsNotifications.css"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../ui/collapsible"
import { Checkbox } from "../ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/new-select"
import { Loader2 } from "lucide-react"

type ClaimsNotificationsListProps = {
    businessId: string | null
    heading?: string
    subheading?: string
    hideNewButton?: boolean
}

const ClaimsNotificationsList = ({ businessId, heading = "Notifications", subheading, hideNewButton = false }: ClaimsNotificationsListProps) => {
    const dispatch = useDispatch()
    const navigate = useNavigate()

    const { loading, searchTerm, activeTab, selectedRiskFilter } = useSelector(
        (state: RootState) => state.underwritings,
    )
    const { notifications, loadingNotifications } = useSelector((state: RootState) => state.claims)
    const { risks } = useSelector((state: RootState) => state.risks)

    const [page, setPage] = useState(1);
    const pageSize = 50;

    const [searchFilter, setSearchFilter] = useState(true)
    const [filterCriteria, setFilterCriteria] = useState({
        searchField: "fullName",
        searchValue: "",
        startDate: "",
        endDate: "",
        status: "all",
    })
    const [filteredPolicies, setFilteredPolicies] = useState<any>(null)

    const clearFilters = () => {
        setFilterCriteria({ searchField: "fullName", searchValue: "", startDate: "", endDate: "", status: "all" })
        setFilteredPolicies(null)
    }

    useEffect(() => {
        dispatch(getAllRisks({ pageNumber: 1, pageSize: 100 }) as any)
    }, [dispatch])

    useEffect(() => {
        dispatch(fetchNotifications({ page, pageSize }) as any)
    }, [dispatch, page, selectedRiskFilter])

    useEffect(() => {
        dispatch(setSelectedRiskFilter(businessId))
    }, [])

    const handlePageChange = (newPage: number) => {
        setPage(newPage)
    }

    const filteredNotificationsList = notifications.filter((notif) => {
        const safeLower = (val?: string) => val?.toLowerCase() ?? ""
        const matchesSearch =
            safeLower(notif.policyNo || "").includes(searchTerm.toLowerCase()) ||
            safeLower(notif.insuredName || "").includes(searchTerm.toLowerCase())

        if (selectedRiskFilter != null) {
            return matchesSearch && selectedRiskFilter == notif.businessCategoryID
        }
        return matchesSearch
    })

    const applyFilters = () => {
        let filtered = [...filteredNotificationsList]
        if (filterCriteria.searchValue.trim()) {
            filtered = filtered.filter((notif) => {
                const v = filterCriteria.searchValue.toLowerCase()
                if (filterCriteria.searchField === "fullName")
                    return (notif.insuredName || "").toLowerCase().includes(v)
                return notif.policyNo?.toLowerCase().includes(v)
            })
        }
        if (filterCriteria.startDate)
            filtered = filtered.filter((p) => new Date(p.entryDate) >= new Date(filterCriteria.startDate))
        if (filterCriteria.endDate)
            filtered = filtered.filter((p) => new Date(p.entryDate) <= new Date(filterCriteria.endDate))
        if (filterCriteria.status !== "all") {
            // not implemented for notifications
        }
        setFilteredPolicies({ items: filtered, totalCount: filtered.length })
    }

    useEffect(() => {
        setFilteredPolicies(null)
    }, [activeTab, searchTerm, selectedRiskFilter, notifications])

    const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString()

    const getStatusBadge = (status: string) => {
        const cls: Record<string, string> = {
            PENDING: "cn-status-pending",
            CALCULATED: "cn-status-calculated",
            CONVERTED: "cn-status-converted",
        }
        return <span className={`cn-status-badge ${cls[status] || ""}`}>{status}</span>
    }

    if (loadingNotifications && !notifications.length)
        return <div className="cn-loading">Loading notifications...</div>

    return (
        <div className="cn-container">
            <div className="cn-header">
                <div>
                    <h1>{heading}</h1>
                    {subheading && <p style={{ fontSize: 13, color: "#6b7280", margin: "2px 0 0" }}>{subheading}</p>}
                </div>
                {!hideNewButton && (
                    <button onClick={() => navigate("/claims/notifications/create")} className="cn-new-btn">
                        <span>+</span> New Notification
                    </button>
                )}
            </div>

            <div className="cn-controls">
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

            <div className="cn-table-container relative">
                {loadingNotifications && (
                    <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-10 flex items-center justify-center">
                        <div className="flex flex-col items-center gap-3">
                            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
                            <p className="text-sm font-medium text-gray-600">Loading notifications...</p>
                        </div>
                    </div>
                )}
                {(filteredPolicies?.items || filteredNotificationsList).length === 0 ? (
                    <div className="cn-empty">
                        <div className="bg-gray-100 p-4 rounded-full mb-4">
                            <Filter className="h-8 w-8 text-gray-400" />
                        </div>
                        <p className="font-medium text-gray-900">No notifications found</p>
                        <p className="text-sm text-gray-500 mb-6">No notifications match the current filters.</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr>
                                    <th className="w-[50px] text-center">#</th>
                                    <th className="w-[140px]">Policy No</th>
                                    <th className="max-w-[180px]">Client Name</th>
                                    <th className="max-w-[150px]">Business</th>
                                    <th className="w-[100px]">Loss Date</th>
                                    <th className="max-w-[160px]">Loss Details</th>
                                    <th className="w-[130px]">Notification Status</th>
                                    <th className="text-center w-[200px]">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(filteredPolicies?.items || filteredNotificationsList).map((notif: any, idx: number) => (
                                    <tr key={notif.notificationID}>
                                        <td className="text-center text-xs text-gray-400 font-mono">{idx + 1}</td>
                                        <td className="font-medium text-indigo-900 text-xs">{notif.policyNo}</td>
                                        <td className="truncate max-w-[180px]" title={notif.insuredName}>
                                            {notif.insuredName}
                                        </td>
                                        <td className="truncate max-w-[150px]">
                                            {notif.subRisk}
                                        </td>
                                        <td className="text-xs text-gray-500">{formatDate(notif.lossDate)}</td>
                                        <td className="text-xs text-gray-600 truncate max-w-[160px]" title={notif.lossDetails ?? ""}>
                                            {notif.lossDetails ? notif.lossDetails : <span className="text-gray-300">—</span>}
                                        </td>
                                        <td>
                                            {getStatusBadge("PENDING")}
                                        </td>
                                        <td>
                                            <div className="flex justify-center gap-1">
                                                <Button
                                                    onClick={() => navigate(`/claims/notifications/edit/${encodeURIComponent(notif.notificationID)}`)}
                                                    variant="outline"
                                                    size="sm"
                                                    className="border-gray-300 text-gray-700 hover:bg-gray-50"
                                                >
                                                    <Edit className="w-3 h-3 mr-1" /> Edit
                                                </Button>
                                                <Button
                                                    onClick={() => navigate(`/claims/notifications/register/${encodeURIComponent(notif.notificationID)}`)}
                                                    variant="outline"
                                                    size="sm"
                                                    className="border-indigo-300 text-indigo-700 hover:bg-indigo-50"
                                                >
                                                    <FilePlus2 className="w-3 h-3 mr-1" /> Register Claim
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

            <div className="cn-pagination">
                <span className="cn-pagination-info">
                    {filteredPolicies ? (
                        <>Showing <span className="font-semibold">{filteredPolicies.totalCount}</span> filtered results</>
                    ) : (
                        <>Page <span className="font-semibold">{page}</span> ({notifications.length} items on this page)</>
                    )}
                </span>
                <div className="flex gap-2">
                    <Button onClick={() => handlePageChange(page - 1)} disabled={page <= 1} size="sm" variant="outline" className="text-gray-700 border-gray-300">Previous</Button>
                    <Button onClick={() => handlePageChange(page + 1)} disabled={notifications.length < pageSize} size="sm" variant="outline" className="text-gray-700 border-gray-300">Next</Button>
                </div>
            </div>
        </div>
    )
}

export default ClaimsNotificationsList
