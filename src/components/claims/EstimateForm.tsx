//@ts-nocheck
import { type ChangeEvent, type FormEvent, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "../../features/store";
import ReactSelect, { type SingleValue } from "react-select";
import CreatableSelect from "react-select/creatable";
import { Button } from "../ui/new-button";
import { Input } from "../ui/new-input";
import { getAllAgents } from "../../features/reducers/csuReducers/agentSlice";
import { getAllBranches } from "../../features/reducers/companyReducers/branchSlice";
import { getAllCustomers } from "../../features/reducers/csuReducers/customerSlice";
import { getAllProducts } from "../../features/reducers/productReducers/productSlice";
import { getSectionCalculationSummary } from "../../features/reducers/underwriteReducers/underwritingSlice";
import {
    fetchDebitNotes,
    fetchDebitNoteDetail,
    clearCurrentDebitNote,
    fetchEstimateCodes,
    fetchLossCauses,
    fetchLossNatures,
    fetchSettlementTypes,
    fetchFireCoverOptions,
    clearCurrentNotification,
    clearCurrentReservation,
    clearLookupInfo,
    lookupNotificationInfo,
    calculateEstimateAmount,
    createClaimEstimate,
    fetchClaimEstimates
} from "../../features/reducers/claimsReducers/claimsSlice";
import "./CreateClaimsNotification.css"; // reuse existing form styles
import "./CreateEstimate.css";

const today = new Date().toISOString().split("T")[0] ?? "";

export type EstimateFormData = {
    claimNo: string;
    policyNo: string;
    refDNCNNo: string;
    insuredName: string;
    party: string;
    ourShare: string;
    lossDetails: string;
    entryDate: string;
    notifyDate: string;
    lossDate: string;
    settlementType: string;
    natureOfLossCode: string;
    causesOfLossCode: string;
    insuranceClass: string;
    transId: string;
    registerClaimNo: string;
    newClaimNo: string;

    // Remaining that were needed for UI only
    insuredID: string;
    partyID: string;
    branchID: string;
    claimType: string;

    // fireEstimate Fields
    selectedDetailId: string;
    currencyCode: string;
    exchangeRate: string;
    foreignReportedAmount: string;
    surplusTreatyRate: string;
    facRate: string;
    estimateTypeCode: string;
    lossNatureCode: string;
    adjustedValue: string;
    engineerDeductions: string;
    insuredContribution: string;
    policyExcess: string;
    lessSalvage: string;
    coinsurerDeductions: string;
    otherDeductions: string;
    estimateAmount: string;
    claimOutstandStatus: string;
};


interface EstimateFormProps {
    claimNo?: string;
    onCancel?: () => void;
    onSuccess?: (data: EstimateFormData) => void;
}

const EstimateForm = ({ claimNo: initialClaimNo, onCancel, onSuccess }: EstimateFormProps) => {
    const dispatch = useDispatch<AppDispatch>();

    const { products } = useSelector((state: RootState) => state.products);
    const { branches } = useSelector((state: RootState) => state.branches);
    const { debitNotes, currentDebitNote, currentReservation, estimateCodes, lossCauses, lossNatures, settlementTypes, lookupInfo } = useSelector((state: RootState) => state.claims);
    const { agents } = useSelector((state: RootState) => state.parties);
    const { customers } = useSelector((state: RootState) => state.customers);

    const [customerSearch, setCustomerSearch] = useState("");
    const searchDebounceRef = useRef<NodeJS.Timeout | null>(null);
    const [policyDetailsCollapsed, setPolicyDetailsCollapsed] = useState(false);
    const [sectionsCollapsed, setSectionsCollapsed] = useState(false);
    const [lossParamsCollapsed, setLossParamsCollapsed] = useState(false);
    const [sections, setSections] = useState<any[]>([]);
    const [sectionsLoading, setSectionsLoading] = useState(false);
    const [isCalculating, setIsCalculating] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [selectedSectionID, setSelectedSectionID] = useState<string | null>(null);
    const [showRiskDetails, setShowRiskDetails] = useState(false);
    const [reportedAmountCollapsed, setReportedAmountCollapsed] = useState(false);
    const [additionalInfoCollapsed, setAdditionalInfoCollapsed] = useState(true);

    const isEditMode = !!initialClaimNo && initialClaimNo !== "create";

    const [form, setForm] = useState<EstimateFormData>({
        claimNo: isEditMode ? initialClaimNo || "" : "",
        policyNo: "",
        refDNCNNo: "",
        insuredName: "",
        party: "",
        ourShare: "100",
        lossDetails: "",
        entryDate: today,
        notifyDate: today,
        lossDate: today,
        settlementType: "",
        natureOfLossCode: "",
        causesOfLossCode: "",
        insuranceClass: "",
        transId: "",
        registerClaimNo: "",
        newClaimNo: "",

        insuredID: "",
        partyID: "",
        branchID: "",
        claimType: "",

        selectedDetailId: "0",
        currencyCode: "NGN",
        exchangeRate: "0",
        foreignReportedAmount: "0",
        surplusTreatyRate: "0",
        facRate: "0",
        estimateTypeCode: "",
        lossNatureCode: "",
        adjustedValue: "0",
        engineerDeductions: "0",
        insuredContribution: "0",
        policyExcess: "0",
        lessSalvage: "0",
        coinsurerDeductions: "0",
        otherDeductions: "0",
        estimateAmount: "",
        claimOutstandStatus: "",
    });

    // Fetch products if not loaded
    useEffect(() => {
        if (products.length === 0) {
            dispatch(getAllProducts() as any);
        }
    }, [dispatch, products.length]);

    const set = (field: keyof EstimateFormData) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        setForm((prev) => ({ ...prev, [field]: e.target.value }));

    const setField = (field: keyof EstimateFormData, val: any) =>
        setForm((prev) => ({ ...prev, [field]: val }));

    // Load dropdown data on mount
    useEffect(() => {
        dispatch(getAllBranches({ baseUrl: "https://gibsucrapi.newgibsonline.com/api" }) as any);
        dispatch(getAllAgents({ pageNumber: 1, pageSize: 100 }) as any);
        dispatch(getAllCustomers({ pageNumber: 1, pageSize: 50, insuredType: "individual" }) as any);
        dispatch(fetchDebitNotes({ page: 1, pageSize: 100 }) as any);
        dispatch(fetchEstimateCodes() as any);
        dispatch(fetchSettlementTypes() as any);

        // Cleanup on unmount
        return () => {
            dispatch(clearCurrentNotification());
            dispatch(clearCurrentReservation());
            dispatch(clearLookupInfo());
            dispatch(clearCurrentDebitNote());
        };
    }, [dispatch]);

    // Fetch Loss Causes and Natures based on selected Insurance Class (Sub Risk)
    useEffect(() => {
        let riskId = "F"; // Default to 'F' representing Fire
        if (form.insuranceClass && products && products.length > 0) {
            const matchingProduct = products.find((p: any) =>
                p.productName?.trim() === form.insuranceClass.trim() ||
                p.riskID === form.insuranceClass ||
                p.productID === form.insuranceClass
            );
            if (matchingProduct?.riskID) {
                riskId = matchingProduct.riskID;
            }
        }
        dispatch(fetchLossCauses(riskId) as any);
        dispatch(fetchLossNatures(riskId) as any);
    }, [form.insuranceClass, products, dispatch]);

    const estimateCodeOptions = estimateCodes.map((c: any) => ({ value: c.estCode, label: c.estDesc }));
    const causeOfLossOptions = lossCauses.map((c: any) => ({ value: c.lossCode, label: c.lossName }));
    const natureOfLossOptions = lossNatures.map((n: any) => ({ value: n.lossCode, label: n.lossName }));
    const settlementTypeOptions = settlementTypes.map((s: any) => ({ value: s.value, label: s.label }));
    const branchOptions = branches.map((b: any) => ({ value: String(b.branchID), label: String(b.description) }));

    // Auto-fill form from lookup (when DNCN selected)
    useEffect(() => {
        if (!lookupInfo) return;
        setForm((prev) => ({
            ...prev,
            policyNo: lookupInfo.policyNo ?? prev.policyNo,
            insuredName: lookupInfo.insuredName?.trim() || prev.insuredName,
            partyID: lookupInfo.party ?? prev.partyID,
            party: lookupInfo.party ?? prev.party,
            branchID: lookupInfo.branchID ?? prev.branchID,
            insuranceClass: lookupInfo.subRisk ?? prev.insuranceClass,
            ourShare: String(lookupInfo.ourShare ?? prev.ourShare),
            refDNCNNo: lookupInfo.refDNCNNo ?? prev.refDNCNNo,
        }));
    }, [lookupInfo]);

    // Auto-fill form from reservation or debit note
    useEffect(() => {
        if (!currentReservation && !currentDebitNote) return;

        setForm((prev) => ({
            ...prev,
            claimNo: currentReservation?.claimNo || prev.claimNo,
            policyNo: currentReservation?.policyNo || currentDebitNote?.policyNo || prev.policyNo,
            insuredID: currentReservation?.insuredID || currentDebitNote?.insuredID?.trim() || prev.insuredID,
            insuredName: (currentReservation?.insuredName?.trim()) || (currentDebitNote?.insuredName?.trim()) || prev.insuredName,
            partyID: currentReservation?.party || currentDebitNote?.partyID || prev.partyID,
            party: currentReservation?.party || currentDebitNote?.party || prev.party,
            branchID: currentReservation?.branchID || currentDebitNote?.branchID || prev.branchID,
            ourShare: String(currentReservation?.ourShare || currentDebitNote?.propRate || prev.ourShare),
            refDNCNNo: currentReservation?.refDNCNNo || currentDebitNote?.dncnNo || prev.refDNCNNo,
            insuranceClass: currentReservation?.subRisk || currentDebitNote?.subRisk || prev.insuranceClass,
            selectedDetailId: String(currentReservation?.detailID || prev.selectedDetailId),
            lossDetails: currentReservation?.lossDetails || prev.lossDetails,
            lossDate: currentReservation?.lossDate ? (currentReservation.lossDate.split("T")[0] ?? prev.lossDate) : prev.lossDate,
            notifyDate: currentReservation?.notifyDate ? (currentReservation.notifyDate.split("T")[0] ?? prev.notifyDate) : prev.notifyDate,
        }));
    }, [currentReservation, currentDebitNote]);

    // Fetch policy sections when policyNo is filled in
    useEffect(() => {
        const policyNo = form.policyNo.trim();
        if (!policyNo) { setSections([]); return; }
        setSectionsLoading(true);
        setSections([]);
        setSelectedSectionID(null);
        setShowRiskDetails(false);
        dispatch(getSectionCalculationSummary(policyNo) as any)
            .unwrap()
            .then((data: any) => {
                const list = Array.isArray(data) ? data : (data?.sections ?? []);
                setSections(list);
            })
            .catch(() => setSections([]))
            .finally(() => setSectionsLoading(false));
    }, [form.policyNo, dispatch]);

    // Debounced customer search
    useEffect(() => {
        if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
        const trimmed = customerSearch.trim();
        if (!trimmed) return;
        searchDebounceRef.current = setTimeout(() => {
            dispatch(getAllCustomers({ pageNumber: 1, pageSize: 50, insuredType: "individual", searchTerm: trimmed }) as any);
        }, 500);
    }, [customerSearch, dispatch]);

    // Calculate Estimate Amount on demand
    const handleCalculateEstimate = async () => {
        setIsCalculating(true);
        const payload = {
            adjustedValue: Number(form.adjustedValue) || 0,
            coinsurerDeductions: Number(form.coinsurerDeductions) || 0,
            lessSalvage: Number(form.lessSalvage) || 0,
            insuredContribution: Number(form.insuredContribution) || 0,
            policyExcess: Number(form.policyExcess) || 0,
            otherDeductions: Number(form.otherDeductions) || 0,
            engineerDeductions: Number(form.engineerDeductions) || 0,
        };
        console.log("handleCalculateEstimate dispatching payload:", payload);

        try {
            const res = await dispatch(calculateEstimateAmount(payload) as any).unwrap();
            console.log("handleCalculateEstimate got response:", res);
            setForm((prev) => ({ ...prev, estimateAmount: String(res) }));
            return true;
        } catch (err: any) {
            console.error("Failed to calculate Estimate Amount", err);
            return false;
        } finally {
            setIsCalculating(false);
        }
    };

    const agentOptions = agents.map((a: any) => ({ value: a.partyID, label: a.party as string | null }));
    if (form.partyID && !agentOptions.some(o => o.value === form.partyID)) {
        agentOptions.push({ value: form.partyID, label: currentReservation?.party || form.partyID });
    } else if (!form.partyID && currentReservation?.party && !agentOptions.some(o => o.label === currentReservation.party)) {
        // Fallback for when we only have a party name
        agentOptions.push({ value: "VIRTUAL_PARTY", label: currentReservation.party });
    }

    const customerOptions = customers.map((c: any) => ({
        value: c.insuredID,
        label: c.fullName ?? (c.firstName && c.lastName ? `${c.firstName} ${c.lastName}` : c.firstName ?? c.orgName ?? c.insuredID),
    }));
    if (form.insuredID && !customerOptions.some(o => o.value === form.insuredID)) {
        customerOptions.push({ value: form.insuredID, label: form.insuredName || form.insuredID });
    } else if (!form.insuredID && form.insuredName && !customerOptions.some(o => o.label === form.insuredName)) {
        // For cases where we only have a name (like some reservations)
        customerOptions.push({ value: "VIRTUAL_INSURED", label: form.insuredName });
    }

    const debitNoteOptions = debitNotes.map((d) => ({
        value: d.dncnNo,
        label: d.dncnNo,
        data: d,
    }));
    if (form.refDNCNNo && !debitNoteOptions.some(o => o.value === form.refDNCNNo)) {
        debitNoteOptions.push({ value: form.refDNCNNo, label: form.refDNCNNo, data: { dncnNo: form.refDNCNNo, policyNo: form.policyNo, insuredName: form.insuredName } as any });
    }

    const productOptions = products.map((p: any) => ({ value: p.riskID, label: p.productName as string | null }));
    if (form.insuranceClass && !productOptions.some(o => o.value === form.insuranceClass || o.label === form.insuranceClass)) {
        productOptions.push({ value: form.insuranceClass, label: form.insuranceClass });
    }

    const fmt = (n: number) =>
        new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 2 }).format(n);
    const fmtDate = (s: string) =>
        s ? new Date(s).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—";

    const formatDebitNoteOption = (opt: any, meta: any) => {
        if (meta?.context === "value") return <span style={{ fontWeight: 600 }}>{opt.data?.dncnNo ?? opt.label}</span>;
        const d = opt.data;
        if (!d) return <span>{opt.label}</span>;
        const commission = d.grossPremium - d.netAmount;
        return (
            <div style={{ padding: "4px 0", lineHeight: 1.4 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                    <span style={{ fontWeight: 700, fontSize: 13, color: "#1e40af" }}>{d.dncnNo}</span>
                    <span style={{
                        fontSize: 11, padding: "1px 8px", borderRadius: 99,
                        background: d.approvalStatus === "Approved" ? "#ecfdf5" : "#fffbeb",
                        color: d.approvalStatus === "Approved" ? "#059669" : "#d97706",
                        fontWeight: 600,
                    }}>{d.approvalStatus}</span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "2px 12px", fontSize: 11, color: "#374151" }}>
                    <span><span style={{ color: "#9ca3af", marginRight: 3 }}>Policy:</span>{d.policyNo}</span>
                    <span><span style={{ color: "#9ca3af", marginRight: 3 }}>Insured:</span>{d.insuredName?.trim()}</span>
                    <span><span style={{ color: "#9ca3af", marginRight: 3 }}>Date:</span>{fmtDate(d.billingDate)}</span>
                    <span><span style={{ color: "#9ca3af", marginRight: 3 }}>Gross:</span>{fmt(d.grossPremium)}</span>
                    <span><span style={{ color: "#9ca3af", marginRight: 3 }}>Commission:</span>{fmt(commission)}</span>
                    <span><span style={{ color: "#9ca3af", marginRight: 3 }}>Net:</span>{fmt(d.netAmount)}</span>
                </div>
            </div>
        );
    };

    const handleSubmit = async (e?: FormEvent) => {
        if (e) e.preventDefault();
        setIsSubmitting(true);

        // Construct payload matching backend JSON structure
        const payload = {
            claimNo: form.claimNo,
            policyNo: form.policyNo,
            refDNCNNo: form.refDNCNNo,
            insuredName: form.insuredName,
            party: form.party,
            ourShare: Number(form.ourShare) || 0,
            lossDetails: form.lossDetails,
            entryDate: new Date(form.entryDate).toISOString(),
            notifyDate: new Date(form.notifyDate).toISOString(),
            lossDate: new Date(form.lossDate).toISOString(),
            settlementType: form.settlementType,
            natureOfLossCode: form.natureOfLossCode,
            causesOfLossCode: form.causesOfLossCode,
            fireEstimate: {
                selectedDetailId: Number(form.selectedDetailId) || 0,
                currencyCode: form.currencyCode,
                exchangeRate: Number(form.exchangeRate) || 0,
                foreignReportedAmount: Number(form.foreignReportedAmount) || 0,
                surplusTreatyRate: Number(form.surplusTreatyRate) || 0,
                facRate: Number(form.facRate) || 0,
                estimateTypeCode: form.estimateTypeCode,
                lossNatureCode: form.natureOfLossCode,
                adjustedValue: Number(form.adjustedValue) || 0,
                engineerDeductions: Number(form.engineerDeductions) || 0,
                insuredContribution: Number(form.insuredContribution) || 0,
                policyExcess: Number(form.policyExcess) || 0,
                lessSalvage: Number(form.lessSalvage) || 0,
                coinsurerDeductions: Number(form.coinsurerDeductions) || 0,
                otherDeductions: Number(form.otherDeductions) || 0,
                estimateAmount: Number(form.estimateAmount) || 0,
                claimOutstandStatus: form.claimOutstandStatus
            },
            insuranceClass: form.insuranceClass,
            branchID: form.branchID,
            transId: form.transId,
            registerClaimNo: form.registerClaimNo,
            newClaimNo: form.newClaimNo
        };

        console.log("[REGISTER ESTIMATE][Request]:", payload);

        try {
            const result = await dispatch(createClaimEstimate(payload) as any).unwrap();
            console.log("[REGISTER ESTIMATE][Response][Success]:", result);

            if (onSuccess) {
                onSuccess(payload as any);
            }

            // Re-fetch list if needed
            if (form.claimNo) {
                dispatch(fetchClaimEstimates(form.claimNo) as any);
            }

            alert("Estimate successfully " + (isEditMode ? "updated" : "saved") + "!");
        } catch (error: any) {
            console.error("[REGISTER ESTIMATE][Response][Error]:", error);
            alert("Failed to submit estimate: " + (error?.message || error || "Unknown error"));
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="ccn-form">
            <section className="ccn-section">
                <h2 className="ccn-section-title">
                    Policy Details
                    <button
                        type="button"
                        className="ccn-collapse-btn"
                        onClick={() => setPolicyDetailsCollapsed((v) => !v)}
                        aria-label={policyDetailsCollapsed ? "Expand" : "Collapse"}
                    >
                        {policyDetailsCollapsed ? "▸" : "▾"}
                    </button>
                </h2>

                {!policyDetailsCollapsed && (
                    <div className="ccn-grid">

                        {/* Row 1 */}
                        <div className="ccn-field">
                            <label>Claim No</label>
                            <Input value={form.claimNo} onChange={set("claimNo")} placeholder="Claim No" disabled className="ccn-disabled-input" />
                        </div>
                        <div className="ccn-field">
                            <label>Entry Date</label>
                            <Input type="date" value={form.entryDate} onChange={set("entryDate")} disabled className="ccn-disabled-input" />
                        </div>
                        <div className="ccn-field">
                            <label>Loss Date</label>
                            <Input type="date" value={form.lossDate} onChange={set("lossDate")} disabled className="ccn-disabled-input" />
                        </div>
                        <div className="ccn-field">
                            <label>Notify Date</label>
                            <Input type="date" value={form.notifyDate} onChange={set("notifyDate")} disabled className="ccn-disabled-input" />
                        </div>

                        {/* Row 2: Policy No (span 2) | Our Share % | Ref DNCN No */}
                        <div className="ccn-field ccn-col-span-2">
                            <label>Policy No</label>
                            <Input value={form.policyNo} onChange={set("policyNo")} placeholder="Policy No" disabled className="ccn-disabled-input" />
                        </div>
                        <div className="ccn-field">
                            <label>Our Share (%)</label>
                            <Input type="number" value={form.ourShare} onChange={set("ourShare")} className="ccn-number" />
                        </div>
                        <div className="ccn-field">
                            <label>Ref DNCN No</label>
                            <ReactSelect
                                isDisabled
                                isClearable
                                options={debitNoteOptions}
                                value={debitNoteOptions.find((o) => o.value === form.refDNCNNo) || null}
                                onChange={(opt: any) => {
                                    if (!opt) {
                                        dispatch(clearCurrentDebitNote());
                                        dispatch(clearLookupInfo());
                                        setSections([]);
                                        setSelectedSectionID(null);
                                        setShowRiskDetails(false);
                                        setForm((prev) => ({ ...prev, refDNCNNo: "", policyNo: "", insuredID: "", insuredName: "", partyID: "", branchID: "", ourShare: "100" }));
                                        return;
                                    }
                                    setField("refDNCNNo", opt.data.dncnNo ?? "");
                                    dispatch(fetchDebitNoteDetail(opt.data.dncnNo));
                                    if (opt.data.dncnNo && opt.data.policyNo) {
                                        dispatch(lookupNotificationInfo({ dncnNo: opt.data.dncnNo, policyNo: opt.data.policyNo }) as any);
                                    }
                                }}
                                placeholder="Select debit note..."
                                classNamePrefix="react-select"
                                formatOptionLabel={formatDebitNoteOption}
                                menuPortalTarget={document.body}
                                menuPosition="fixed"
                                styles={{
                                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                                    menu: (base) => ({ ...base, minWidth: 560 }),
                                    option: (base) => ({ ...base, padding: "8px 12px" }),
                                }}
                                filterOption={(opt, input) =>
                                    !input ||
                                    opt.data.data?.dncnNo?.toLowerCase().includes(input.toLowerCase()) ||
                                    opt.data.data?.policyNo?.toLowerCase().includes(input.toLowerCase()) ||
                                    opt.data.data?.insuredName?.toLowerCase().includes(input.toLowerCase())
                                }
                            />
                        </div>

                        <div className="ccn-divider-cell" />

                        <div className="ccn-field ccn-col-span-2">
                            <label>Sub Risk Class (Product)</label>
                            <ReactSelect
                                isDisabled
                                isClearable
                                options={productOptions}
                                value={productOptions.find((o: any) => o.value === form.insuranceClass || o.label === (form.insuranceClass || currentReservation?.subRisk)) || null}
                                onChange={(opt: any) => setField("insuranceClass", opt?.label ?? "")}
                                placeholder="Select sub risk..."
                                classNamePrefix="react-select"
                            />
                        </div>

                        {/* Row 3 */}
                        <div className="ccn-field ccn-col-span-2">
                            <label>Insured Name</label>
                            <CreatableSelect
                                isDisabled
                                isClearable
                                inputValue={customerSearch}
                                onInputChange={(val) => setCustomerSearch(val)}
                                options={customerOptions}
                                value={customerOptions.find((o) => o.value === (form.insuredID || "VIRTUAL_INSURED")) || null}
                                onChange={(opt: any) => {
                                    setField("insuredID", opt?.value === "VIRTUAL_INSURED" ? "" : (opt?.value ?? ""));
                                    setField("insuredName", opt?.label ?? "");
                                }}
                                placeholder="Search insured..."
                                classNamePrefix="react-select"
                            />
                        </div>
                        <div className="ccn-field ccn-col-span-2">
                            <label>Party (Broker / Agent)</label>
                            <ReactSelect
                                isDisabled
                                isClearable
                                options={agentOptions}
                                value={agentOptions.find((o: any) => o.value === (form.partyID || "VIRTUAL_PARTY") || o.label === (form.party || currentReservation?.party)) || null}
                                onChange={(opt: any) => {
                                    setField("partyID", opt?.value === "VIRTUAL_PARTY" ? "" : (opt?.value ?? ""));
                                }}
                                placeholder="Select party / broker..."
                                classNamePrefix="react-select"
                            />
                        </div>

                        <div className="ccn-field ccn-col-span-2">
                            <label>Branch</label>
                            <ReactSelect
                                isDisabled
                                isClearable
                                options={branchOptions}
                                value={branchOptions.find((o: any) => o.value === form.branchID || o.label === form.branchID) || (currentReservation?.branchID ? branchOptions.find((o: any) => o.label === currentReservation.branchID) : null) || null}
                                onChange={(opt: SingleValue<{ value: string; label: string }>) => setField("branchID", opt?.value ?? "")}
                                placeholder="Select branch..."
                                classNamePrefix="react-select"
                            />
                        </div>

                    </div>
                )}
            </section>

            {/* ── Loss Parameters ───────────────────────────────── */}
            <section className="ccn-section">
                <h2 className="ccn-section-title">
                    Loss Parameters
                    <button type="button" className="ccn-collapse-btn" onClick={() => setLossParamsCollapsed((v) => !v)} aria-label={lossParamsCollapsed ? "Expand" : "Collapse"}>
                        {lossParamsCollapsed ? "▸" : "▾"}
                    </button>
                </h2>

                {!lossParamsCollapsed && (
                    <div className="ccn-grid">
                        <div className="ccn-field ccn-col-span-2">
                            <label>Estimate Type</label>
                            <ReactSelect
                                isClearable
                                options={estimateCodeOptions}
                                value={estimateCodeOptions.find((o: any) => o.value === form.estimateTypeCode) || null}
                                onChange={(opt: SingleValue<{ value: string; label: string }>) =>
                                    setField("estimateTypeCode", opt?.value ?? "")
                                }
                                placeholder="Select estimate type..."
                                classNamePrefix="react-select"
                            />
                        </div>
                        <div className="ccn-field ccn-col-span-2">
                            <label>Cause of Loss</label>
                            <ReactSelect
                                isClearable
                                options={causeOfLossOptions}
                                value={causeOfLossOptions.find((o: any) => o.value === form.causesOfLossCode) || null}
                                onChange={(opt: SingleValue<{ value: string; label: string }>) =>
                                    setField("causesOfLossCode", opt?.value ?? "")
                                }
                                placeholder="Select cause of loss..."
                                classNamePrefix="react-select"
                            />
                        </div>



                        <div className="ccn-field ccn-col-span-2">
                            <label>Nature of Loss</label>
                            <ReactSelect
                                isClearable
                                options={natureOfLossOptions}
                                value={natureOfLossOptions.find((o: any) => o.value === form.natureOfLossCode) || null}
                                onChange={(opt: SingleValue<{ value: string; label: string }>) =>
                                    setField("natureOfLossCode", opt?.value ?? "")
                                }
                                placeholder="Select nature of loss..."
                                classNamePrefix="react-select"
                            />
                        </div>
                        <div className="ccn-field ccn-col-span-2">
                            <label>Settlement Type</label>
                            <ReactSelect
                                isClearable
                                options={settlementTypeOptions}
                                value={settlementTypeOptions.find((o: any) => o.value === form.settlementType) || null}
                                onChange={(opt: SingleValue<{ value: string; label: string }>) =>
                                    setField("settlementType", opt?.value ?? "")
                                }
                                placeholder="Select settlement type..."
                                classNamePrefix="react-select"
                            />
                        </div>
                        <div className="ccn-field ccn-col-span-4">
                            <label>Loss Details</label>
                            <textarea
                                className="ce-textarea"
                                value={form.lossDetails}
                                onChange={set("lossDetails")}
                                placeholder="Describe the loss details..."
                                rows={3}
                            />
                        </div>
                    </div>
                )}
            </section>

            {/* ── Policy Sections ───────────────────────────────── */}
            <section className="ccn-section">
                <h2 className="ccn-section-title">
                    Policy Sections
                    {sectionsLoading && <span className="ccn-loading-badge">Loading…</span>}
                    <button type="button" className="ccn-collapse-btn" onClick={() => setSectionsCollapsed((v) => !v)} aria-label={sectionsCollapsed ? "Expand" : "Collapse"}>
                        {sectionsCollapsed ? "▸" : "▾"}
                    </button>
                </h2>

                {!sectionsCollapsed && (
                    !form.policyNo.trim() ? (
                        <p className="ccn-empty-note">Enter a Policy No above to load policy sections.</p>
                    ) : sections.length === 0 && !sectionsLoading ? (
                        <p className="ccn-empty-note">No sections found for this policy.</p>
                    ) : (
                        <>
                            <div className="ccn-table-wrap">
                                <table className="ccn-table">
                                    <thead>
                                        <tr>
                                            <th>Section Name</th>
                                            <th>Location</th>
                                            <th className="ccn-th-num">Risk Items</th>
                                            <th className="ccn-th-num">Sum Insured</th>
                                            <th className="ccn-th-num">Gross Premium</th>
                                            <th className="ccn-th-num">Net Premium</th>
                                            <th>Last Calculated</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {sections.map((sec, idx) => {
                                            const key = `${sec.sectionID}-${idx}`;
                                            const isSelected = selectedSectionID === key;
                                            return (
                                                <tr
                                                    key={key}
                                                    className={`ccn-tr${isSelected ? " ccn-tr-selected" : ""}`}
                                                    onClick={() => {
                                                        setSelectedSectionID(key);
                                                        setShowRiskDetails(false);
                                                    }}
                                                >
                                                    <td>{sec.sectionName}</td>
                                                    <td>{sec.location ?? "—"}</td>
                                                    <td className="ccn-td-num">{sec.riskItemCount ?? 0}</td>
                                                    <td className="ccn-td-num">{Number(sec.sectionSumInsured ?? 0).toLocaleString("en-NG", { minimumFractionDigits: 2 })}</td>
                                                    <td className="ccn-td-num">{Number(sec.sectionGrossPremium ?? 0).toLocaleString("en-NG", { minimumFractionDigits: 2 })}</td>
                                                    <td className="ccn-td-num">{Number(sec.sectionNetPremium ?? 0).toLocaleString("en-NG", { minimumFractionDigits: 2 })}</td>
                                                    <td>{sec.lastCalculated ? new Date(sec.lastCalculated).toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"}</td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            {/* Table action buttons */}
                            <div className="ccn-table-actions">
                                {!showRiskDetails ? (
                                    <Button type="button" variant="outline" disabled={!selectedSectionID} onClick={() => setShowRiskDetails(true)}>
                                        View Risk Details
                                    </Button>
                                ) : (
                                    <Button type="button" variant="outline" onClick={() => setShowRiskDetails(false)}>
                                        Close Risk Details
                                    </Button>
                                )}
                            </div>

                            {/* Risk Details panel */}
                            {showRiskDetails && selectedSectionID && (() => {
                                const idx = parseInt(selectedSectionID.split("-").pop() ?? "0", 10);
                                const sec = sections[idx];
                                return (
                                    <div className="ccn-risk-panel">
                                        <h3 className="ccn-risk-panel-title">
                                            Risk Items — {sec?.sectionName}
                                            <span className="ccn-risk-panel-loc">{sec?.location}</span>
                                        </h3>
                                        <div className="ccn-risk-panel-grid">
                                            <div className="ccn-risk-stat">
                                                <span className="ccn-risk-stat-label">Risk Item Count</span>
                                                <span className="ccn-risk-stat-value">{sec?.riskItemCount ?? 0}</span>
                                            </div>
                                            <div className="ccn-risk-stat">
                                                <span className="ccn-risk-stat-label">Sum Insured</span>
                                                <span className="ccn-risk-stat-value">₦{Number(sec?.sectionSumInsured ?? 0).toLocaleString("en-NG", { minimumFractionDigits: 2 })}</span>
                                            </div>
                                            <div className="ccn-risk-stat">
                                                <span className="ccn-risk-stat-label">Gross Premium</span>
                                                <span className="ccn-risk-stat-value">₦{Number(sec?.sectionGrossPremium ?? 0).toLocaleString("en-NG", { minimumFractionDigits: 2 })}</span>
                                            </div>
                                            <div className="ccn-risk-stat">
                                                <span className="ccn-risk-stat-label">Net Premium</span>
                                                <span className="ccn-risk-stat-value">₦{Number(sec?.sectionNetPremium ?? 0).toLocaleString("en-NG", { minimumFractionDigits: 2 })}</span>
                                            </div>
                                            <div className="ccn-risk-stat">
                                                <span className="ccn-risk-stat-label">Total Discounts</span>
                                                <span className="ccn-risk-stat-value">₦{Number(sec?.totalDiscounts ?? 0).toLocaleString("en-NG", { minimumFractionDigits: 2 })}</span>
                                            </div>
                                            <div className="ccn-risk-stat">
                                                <span className="ccn-risk-stat-label">Total Loadings</span>
                                                <span className="ccn-risk-stat-value">₦{Number(sec?.totalLoadings ?? 0).toLocaleString("en-NG", { minimumFractionDigits: 2 })}</span>
                                            </div>
                                            <div className="ccn-risk-stat">
                                                <span className="ccn-risk-stat-label">Calculated By</span>
                                                <span className="ccn-risk-stat-value">{sec?.calculatedBy ?? "—"}</span>
                                            </div>
                                            <div className="ccn-risk-stat">
                                                <span className="ccn-risk-stat-label">Last Calculated</span>
                                                <span className="ccn-risk-stat-value">{sec?.lastCalculated ? new Date(sec.lastCalculated).toLocaleString() : "—"}</span>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })()}
                        </>
                    )
                )
                }
            </section >


            {/* ── Reported Amount ───────────────────────────────── */}
            < section className="ccn-section" >
                <h2 className="ccn-section-title">
                    Reported Amount
                    <button type="button" className="ccn-collapse-btn" onClick={() => setReportedAmountCollapsed((v) => !v)} aria-label={reportedAmountCollapsed ? "Expand" : "Collapse"}>
                        {reportedAmountCollapsed ? "▸" : "▾"}
                    </button>
                </h2>

                {
                    !reportedAmountCollapsed && (<>
                        <div className="ccn-grid">
                            {/* Currency Type */}
                            <div className="ccn-field">
                                <label>Currency Type</label>
                                <ReactSelect
                                    options={[
                                        { value: "NGN", label: "NGN — Nigerian Naira" },
                                        { value: "USD", label: "USD — US Dollar" },
                                        { value: "GBP", label: "GBP — British Pound" },
                                        { value: "EUR", label: "EUR — Euro" },
                                    ]}
                                    value={{ value: form.currencyCode, label: form.currencyCode }}
                                    onChange={(opt: any) => setField("currencyCode", opt?.value ?? "NGN")}
                                    classNamePrefix="react-select"
                                />
                            </div>

                            <div className="ccn-field">
                                <label>Adjusted Value</label>
                                <Input type="number" value={form.adjustedValue} onChange={set("adjustedValue")} className="ccn-number" />
                            </div>
                            <div className="ccn-field">
                                <label>Engineer Deductions</label>
                                <Input type="number" value={form.engineerDeductions} onChange={set("engineerDeductions")} className="ccn-number" />
                            </div>
                            <div className="ccn-field">
                                <label>Insured Contribution</label>
                                <Input type="number" value={form.insuredContribution} onChange={set("insuredContribution")} className="ccn-number" />
                            </div>
                            <div className="ccn-field">
                                <label>Policy Excess</label>
                                <Input type="number" value={form.policyExcess} onChange={set("policyExcess")} className="ccn-number" />
                            </div>
                            <div className="ccn-field">
                                <label>Less Salvage</label>
                                <Input type="number" value={form.lessSalvage} onChange={set("lessSalvage")} className="ccn-number" />
                            </div>
                            <div className="ccn-field">
                                <label>Coinsurer Deductions</label>
                                <Input type="number" value={form.coinsurerDeductions} onChange={set("coinsurerDeductions")} className="ccn-number" />
                            </div>
                            <div className="ccn-field">
                                <label>Other Deductions</label>
                                <Input type="number" value={form.otherDeductions} onChange={set("otherDeductions")} className="ccn-number" />
                            </div>

                            <div className="ccn-divider-cell" />

                            {/* Estimate Amount */}
                            <div className="ccn-field flex flex-col items-center justify-center text-center w-full col-span-full">
                                <label className="text-center w-full">
                                    Estimate Amount
                                </label>
                                <Input
                                    disabled={true}
                                    readOnly={true}
                                    type="number"
                                    value={form.estimateAmount}
                                    placeholder="0.00"
                                    className="ccn-number disabled-input bg-gray-100 cursor-not-allowed text-center max-w-[200px]"
                                />
                                <div className="text-xs text-gray-500 mt-1 italic text-center">
                                    (Calculated on {isEditMode ? "Update" : "Save"})
                                </div>
                            </div>
                        </div>

                        {/* Section action row */}
                        <div className="ce-reported-actions justify-end flex w-full mt-4">
                            <Button
                                type="button"
                                className="bg-indigo-600 hover:bg-indigo-700 text-white min-w-[120px]"
                                disabled={isCalculating || isSubmitting}
                                onClick={async () => {
                                    const calcSuccess = await handleCalculateEstimate();
                                    if (calcSuccess) {
                                      
                                    }
                                }}
                            >
                                {isCalculating || isSubmitting ? (
                                    <div className="flex items-center space-x-2">
                                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                        <span>{isCalculating ? "Calculating..." : "Submitting..."}</span>
                                    </div>
                                ) : (
                                    isEditMode ? "Apply" : "Apply"
                                )}
                            </Button>
                        </div>
                    </>)
                }
            </section >

            {/* ── Additional Information ─────────────────────────── */}
            <section className="ccn-section">
                <h2 className="ccn-section-title">
                    Additional Information
                    <button type="button" className="ccn-collapse-btn" onClick={() => setAdditionalInfoCollapsed((v) => !v)} aria-label={additionalInfoCollapsed ? "Expand" : "Collapse"}>
                        {additionalInfoCollapsed ? "▸" : "▾"}
                    </button>
                </h2>

                {!additionalInfoCollapsed && (
                    <div className="ccn-grid" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
                        <div className="ccn-field">
                            <label>Detail ID</label>
                            <Input type="number" value={form.selectedDetailId} onChange={set("selectedDetailId")} className="ccn-number" />
                        </div>
                        <div className="ccn-field">
                            <label>Exchange Rate</label>
                            <Input type="number" value={form.exchangeRate} onChange={set("exchangeRate")} className="ccn-number" />
                        </div>
                        <div className="ccn-field">
                            <label>Foreign Reported Amount</label>
                            <Input type="number" value={form.foreignReportedAmount} onChange={set("foreignReportedAmount")} className="ccn-number" />
                        </div>
                        <div className="ccn-field">
                            <label>Surplus Treaty Rate</label>
                            <Input type="number" value={form.surplusTreatyRate} onChange={set("surplusTreatyRate")} className="ccn-number" />
                        </div>
                        <div className="ccn-field">
                            <label>Fac Rate</label>
                            <Input type="number" value={form.facRate} onChange={set("facRate")} className="ccn-number" />
                        </div>
                        <div className="ccn-field">
                            <label>Claim Outstanding Status</label>
                            <Input value={form.claimOutstandStatus} onChange={set("claimOutstandStatus")} />
                        </div>
                    </div>
                )}
            </section>


            {/* ── Actions */}
            <div className="ce-form-actions">
                <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>Cancel</Button>
                <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white" disabled={isSubmitting}>
                    {isSubmitting ? "Saving..." : (isEditMode ? "Update Estimate" : "Save Estimate")}
                </Button>
            </div>
        </form >
    );
};

export default EstimateForm;
