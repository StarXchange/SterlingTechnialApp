//@ts-nocheck
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "../../features/store";
import { fetchReservationDetail, fetchClaimEstimates, fetchEstimateCodes, createClaimEstimate, approveClaimEstimate, closeClaimEstimate } from "../../features/reducers/claimsReducers/claimsSlice";
import { Search, FilePlus2, Printer, CheckCircle, XCircle, PlayCircle, ChevronLeft } from "lucide-react";
import { Input } from "../ui/new-input";
import { Button } from "../ui/new-button";
import EstimateTabs from "./EstimateTabs";
import EstimateForm from "./EstimateForm";
import "./ClaimsNotifications.css";
import "./ClaimsReserved.css";
import "./CreateEstimate.css";
import { useToast } from "../ui/use-toast";

// ── Helpers & Constants ─────────────────────────────────────

const PROCESS_STATUS_CLASSES: Record<string, string> = {
    OPEN: "cn-status-pending",
    PENDING: "cn-status-pending",
    CLOSED: "cn-status-neutral", // Grayed out logic typically instead of green
    ON_HOLD: "cn-status-calculated",
    CALCULATED: "cn-status-calculated",
    CONVERTED: "cn-status-converted",
    APPROVED: "cn-status-converted", // Green map
};

const getProcessBadge = (status?: string) => {
    if (!status) return <span className="text-gray-300 text-xs">—</span>;
    const cls = PROCESS_STATUS_CLASSES[status.toUpperCase().replace(/ /g, "_")] ?? "";
    return <span className={`cn-status-badge ${cls}`}>{status}</span>;
};

const ESTIMATED_TYPE_LABELS: Record<string, string> = {
    total_loss: "Total Loss",
    partial_loss: "Partial Loss",
    excess_of_loss: "Excess of Loss",
    constructive_total_loss: "Constructive Total Loss",
};

const formatDate = (s?: string) =>
    s ? new Date(s).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—";

const fmt = (n: number, currency = "NGN") =>
    new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: 2 }).format(n);

// ── Component ────────────────────────────────────────────────

const EstimateDetailsList = () => {
    const { claimNo } = useParams<{ claimNo?: string }>();
    const dispatch = useDispatch<AppDispatch>();
    const { currentReservation, claimEstimates, loadingClaimEstimates } = useSelector((state: RootState) => state.claims);

    const [view, setView] = useState<"list" | "form">("list");
    const [search, setSearch] = useState("");
    const [selectedRow, setSelectedRow] = useState<any>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const { toast } = useToast();

    // Fetch reservation first to get the claimNo
    useEffect(() => {
        if (claimNo) dispatch(fetchReservationDetail(claimNo) as any);
        dispatch(fetchEstimateCodes() as any);
    }, [claimNo, dispatch]);

    // Once we have the real claimNo from the reservation, fetch its estimates
    useEffect(() => {
        const realClaimNo = currentReservation?.claimNo;
        if (realClaimNo) {
            dispatch(fetchClaimEstimates(realClaimNo) as any);
        }
    }, [currentReservation?.claimNo, dispatch]);

    // Log the estimate list whenever it updates
    useEffect(() => {
        console.log("[EstimateDetailsList] claimEstimates:", claimEstimates);
    }, [claimEstimates]);

    const filtered = claimEstimates.filter((e) => {
        const q = search.toLowerCase();
        const safeLower = (val?: string | null) => val?.toLowerCase() ?? "";
        return (
            !q ||
            safeLower(e.estimateNo).includes(q) ||
            safeLower(e.insuredName).includes(q) ||
            safeLower(e.settlementType).includes(q)
        );
    });

    const handleNewEstimate = () => { setView("form"); setSelectedRow(null); };
    const handleBackToList = () => { setView("list"); };

    const handleApprove = async () => {
        if (!selectedRow?.claimReservedId) return;

        if (!window.confirm(`Are you sure you want to approve estimate ${selectedRow.estimateNo}?`)) return;

        setIsProcessing(true);
        try {
            await dispatch(approveClaimEstimate({
                claimReservedId: String(selectedRow.claimReservedId),
                approvedBy: "Admin" // TODO: Replace with actual logged-in user if available in context
            }) as any).unwrap();

            toast({
                title: "Success",
                description: `Estimate ${selectedRow.estimateNo} approved successfully.`,
                variant: "default"
            });

            // Refresh the list to reflect any newly-set statuses
            const realClaimNo = currentReservation?.claimNo || claimNo;
            if (realClaimNo) Object(dispatch)(fetchClaimEstimates(realClaimNo));
        } catch (error: any) {
            toast({
                title: "Approval Failed",
                description: error?.message || "Could not approve the estimate.",
                variant: "destructive"
            });
        } finally {
            setIsProcessing(false);
        }
    };

    const handleUnApprove = async () => {
        if (!selectedRow?.claimReservedId) return;

        if (!window.confirm(`Are you sure you want to un-approve/close estimate ${selectedRow.estimateNo}?`)) return;

        setIsProcessing(true);
        try {
            await dispatch(closeClaimEstimate({
                claimReservedId: String(selectedRow.claimReservedId),
                closedBy: "Admin" // TODO: Replace with actual logged-in user if available
            }) as any).unwrap();

            toast({
                title: "Success",
                description: `Estimate ${selectedRow.estimateNo} un-approved successfully.`,
                variant: "default"
            });

            // Refresh the list to reflect any newly-set statuses
            const realClaimNo = currentReservation?.claimNo || claimNo;
            if (realClaimNo) Object(dispatch)(fetchClaimEstimates(realClaimNo));
        } catch (error: any) {
            toast({
                title: "Un-approve Failed",
                description: error?.message || "Could not un-approve the estimate.",
                variant: "destructive"
            });
        } finally {
            setIsProcessing(false);
        }
    };

    const navigate = useNavigate();
    const handleProcessClaim = () => {
        if (selectedRow?.claimReservedId) {
            navigate(`/claims/payments/process/estimate/${selectedRow.claimReservedId}`);
        }
    };

    const handlePrintDV = () => console.log("Print DV:", selectedRow?.estimateNo);

    const clientName = selectedRow ? `${selectedRow.insuredName || ""}`.trim() : "";

    return (
        <div className="flex flex-col h-full bg-white rounded-xl max-h-[700px] border border-slate-200 shadow-sm overflow-hidden mb-20">
            <div className="flex-none bg-white z-10">
                <EstimateTabs />
            </div>

            <div className="flex-1 overflow-y-auto relative bg-[#f9fafb] no-scrollbar">
                <div className="w-full mx-auto min-h-full px-20 py-6">
                    <div className="ccn-page-header" style={{ paddingLeft: 0, paddingRight: 0 }}>
                        <div>
                            <h1>{view === "list" ? "Fire Estimate Details" : "New Estimate Form"}</h1>
                            <p>{view === "list" ? "Estimate records for this claim" : "Enter new estimate parameters"}</p>
                        </div>
                        {view === "form" && (
                            <Button variant="outline" onClick={handleBackToList}>
                                <ChevronLeft className="w-4 h-4 mr-2" /> Back to List
                            </Button>
                        )}
                    </div>

                    {view === "list" ? (
                        <>
                            <div className="mb-6 flex items-center gap-3">
                                <Search className="w-4 h-4 text-gray-400 flex-shrink-0" />
                                <Input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search by estimate no, client or broker…"
                                    className="max-w-sm"
                                />
                            </div>

                            <div className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-sm">
                                <div className="cn-table-container relative" style={{ borderRadius: 0, border: "none", margin: 0 }}>
                                    {loadingClaimEstimates && filtered.length === 0 ? (
                                        <div className="cn-empty">
                                            <p className="font-medium text-gray-900">Loading estimates...</p>
                                        </div>
                                    ) : filtered.length === 0 ? (
                                        <div className="cn-empty">
                                            <div className="bg-gray-100 p-4 rounded-full mb-4"><Search className="h-8 w-8 text-gray-400" /></div>
                                            <p className="font-medium text-gray-900">No estimate details found</p>
                                        </div>
                                    ) : (
                                        <div className="overflow-x-auto">
                                            <table className="w-full">
                                                <thead>
                                                    <tr>
                                                        <th className="w-[50px] text-center">#</th>
                                                        <th className="w-[150px]">Estimate Num</th>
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
                                                    {filtered.map((est: any, idx) => {
                                                        const isSelected = selectedRow?.estimateNo === est.estimateNo;
                                                        return (
                                                            <tr
                                                                key={est.estimateNo ?? est.claimReservedID}
                                                                onClick={() => setSelectedRow(est)}
                                                                className={`crl-row ${isSelected ? "crl-row--selected" : ""}`}
                                                            >
                                                                <td className="text-center text-xs text-gray-400 font-mono">{idx + 1}</td>
                                                                <td className="font-medium text-indigo-900 text-xs">{est.estimateNo ?? "—"}</td>
                                                                <td className="text-xs text-gray-500">{formatDate(est.entryDate)}</td>
                                                                <td className="truncate max-w-[180px] text-xs" title={est.insuredName ?? ""}>
                                                                    {est.insuredName ?? <span className="text-gray-300">—</span>}
                                                                </td>
                                                                <td className="truncate max-w-[150px] text-xs text-gray-600">{est.subRisk ?? <span className="text-gray-300">—</span>}</td>
                                                                <td className="text-xs">{est.lossTypeDesc ?? est.lossType ?? <span className="text-gray-300">—</span>}</td>
                                                                <td className="text-xs text-gray-500">{formatDate(est.entryDate)}</td>
                                                                <td className="text-right font-semibold text-gray-900 text-xs">
                                                                    {fmt(est.amtReserved || 0)}
                                                                </td>
                                                                <td>{getProcessBadge(est.payStatus)}</td>
                                                            </tr>
                                                        );
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="ccn-form">
                            <EstimateForm
                                claimNo={claimNo}
                                onCancel={handleBackToList}
                                onSuccess={(data) => {
                                    dispatch(createClaimEstimate(data))
                                        .unwrap()
                                        .then(() => {
                                            const realClaimNo = currentReservation?.claimNo || claimNo;
                                            if (realClaimNo) dispatch(fetchClaimEstimates(realClaimNo));
                                            handleBackToList();
                                        })
                                        .catch((err) => {
                                            console.error("Failed to create estimate:", err);
                                            alert("Failed to create estimate: " + err);
                                        });
                                }}
                            />
                        </div>
                    )}
                </div>
            </div>

            <div className="flex-none bg-[#f8f8ff] border-t border-slate-200 z-10">
                <div
                    className="crl-action-bar crl-action-bar--visible"
                    style={{
                        position: "relative", left: 0, right: 0, bottom: 0, transform: "none",
                        borderRadius: 0, boxShadow: "none", background: "transparent", width: "100%", opacity: 1, pointerEvents: "all"
                    }}
                >
                    <div className="crl-action-bar__info">
                        <span className="crl-action-bar__label">Selected:</span>
                        <span className="crl-action-bar__name">{view === "form" ? "New Entry" : (clientName || "None")}</span>
                        {selectedRow && view === "list" && <span className="crl-action-bar__ref">{selectedRow.estimateNo}</span>}
                    </div>
                    <div style={{ color: "#6366f1", fontWeight: 300, fontSize: 18, userSelect: "none" }}>|</div>
                    <div className="crl-action-bar__actions">
                        <button className="crl-action-btn crl-action-btn--primary" onClick={handleNewEstimate} disabled={view === "form" || isProcessing}>
                            <FilePlus2 size={15} /> New Estimate
                        </button>
                        <button className="crl-action-btn crl-action-btn--success" onClick={handleApprove} disabled={!selectedRow || view === "form" || isProcessing}>
                            <CheckCircle size={15} /> {isProcessing ? "Processing..." : "Approve"}
                        </button>
                        <button className="crl-action-btn crl-action-btn--warning" onClick={handleUnApprove} disabled={!selectedRow || view === "form" || isProcessing}>
                            <XCircle size={15} /> {isProcessing ? "Processing..." : "Un-approve"}
                        </button>
                        <button className="crl-action-btn crl-action-btn--indigo" onClick={handleProcessClaim} disabled={!selectedRow || view === "form" || isProcessing}>
                            <PlayCircle size={15} /> Process Claim
                        </button>
                        <button className="crl-action-btn crl-action-btn--neutral" onClick={handlePrintDV} disabled={!selectedRow || view === "form"}>
                            <Printer size={15} /> Print DV
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EstimateDetailsList;
