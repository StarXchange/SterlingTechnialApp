//@ts-nocheck
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "../../features/store";
import ReactSelect, { type SingleValue } from "react-select";
import CreatableSelect from "react-select/creatable";
import { Button } from "../ui/new-button";
import { Input } from "../ui/new-input";
import { getAllRisks } from "../../features/reducers/adminReducers/riskSlice";
import { getAllProducts } from "../../features/reducers/productReducers/productSlice";
import { getAllBranches } from "../../features/reducers/companyReducers/branchSlice";
import { getAllAgents } from "../../features/reducers/csuReducers/agentSlice";
import { getAllCustomers } from "../../features/reducers/csuReducers/customerSlice";
import { lookupNotificationInfo, clearLookupInfo, fetchNotificationDetail, fetchCoinsuranceByNotification, fetchFacOutByNotification, createReservation, fetchReservationDetail, updateReservation, fetchEstimateCodes, fetchFireCoverOptions, fetchDebitNotes, clearCurrentNotification, clearCurrentReservation, calculateEstimateAmount } from "../../features/reducers/claimsReducers/claimsSlice";
import { getSectionCalculationSummary, getPolicyByNumber } from "../../features/reducers/underwriteReducers/underwritingSlice";
import "./CreateClaimsNotification.css";

const UNDERWRITING_API = "https://gibsucrapi.newgibsonline.com/api";

const CURRENCY_OPTIONS = [
    { value: "NGN", label: "NGN – Nigerian Naira" },
    { value: "USD", label: "USD – US Dollar" },
    { value: "GBP", label: "GBP – British Pound" },
    { value: "EUR", label: "EUR – Euro" },
    { value: "GHS", label: "GHS – Ghanaian Cedi" },
];



const OUTSTANDING_STATUS_OPTIONS = [
    { value: "open", label: "Open" },
    { value: "pending", label: "Pending" },
    { value: "closed", label: "Closed" },
    { value: "on_hold", label: "On Hold" },
];

export type RegisterClaimFormData = {
    entryDate: string; notifyDate: string; lossDate: string;
    notificationNo: string; policyNo: string; refDNCNNo: string;
    detailID: string; lossDetails: string; lossLocation: string;
    sumInsured: string; grossPremium: string; amtSettled: string;
    outstanding: string; receiptNo: string; ourShare: string;
    classCode: string;

    // UI Helper fields (Non-JSON)
    effectiveDate: string; expiryDate: string;
    insuredID: string; insuredName: string;
    partyID: string; branchID: string;
    subClassID: string;

    // SubClassData fields
    fxType: string;
    causeOfLoss: string;
    lossType: string;
    estimateType: string;
    amtReserved: string;
    claimStatus: string;
    a2: string;
    a3: string;
    field13: string;
    field15: string;
    field16: string;
    selectedCovers: Record<string, string>; // sectionID -> coverCode

    // Calculation fields
    adjustedValue: string;
    coinsurerDeductions: string;
    lessSalvage: string;
    insuredContribution: string;
    policyExcess: string;
    otherDeductions: string;
    engineerDeductions: string;
};

interface RegisterClaimFormProps {
    claimNo?: string;
    estimationId?: string; // If this is present, we are editing a reservation
    notificationIdParam?: string;
    submitLabel?: string;
    onCancel?: () => void;
    onSuccess?: (data: RegisterClaimFormData) => void;
}

const RegisterClaimForm = ({ claimNo, estimationId, notificationIdParam, submitLabel, onCancel, onSuccess }: RegisterClaimFormProps) => {
    const dispatch = useDispatch<AppDispatch>();

    // Redux state
    const { products } = useSelector((state: RootState) => state.products);
    const { branches } = useSelector((state: RootState) => state.branches);
    const { customers } = useSelector((state: RootState) => state.customers);
    const { agents } = useSelector((state: RootState) => state.parties);
    const { debitNotes, lookupInfo, currentNotification, currentReservation, coinsuranceParticipants, facOutParticipants, estimateCodes, fireCoverOptions, loadingFireCoverOptions } = useSelector((state: RootState) => state.claims);

    const [customerSearch, setCustomerSearch] = useState<string>("");
    const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [sections, setSections] = useState<any[]>([]);
    const [selectedSectionID, setSelectedSectionID] = useState<string | null>(null);
    const [showRiskDetails, setShowRiskDetails] = useState(false);
    const [sectionsLoading, setSectionsLoading] = useState(false);

    // Collapse toggles
    const [formCollapsed, setFormCollapsed] = useState(false);
    const [sectionsCollapsed, setSectionsCollapsed] = useState(false);
    const [lossDetailsCollapsed, setLossDetailsCollapsed] = useState(false);
    const [registeredAmtCollapsed, setRegisteredAmtCollapsed] = useState(false);
    const [coinsuranceCollapsed, setCoinsuranceCollapsed] = useState(false);
    const [facOutCollapsed, setFacOutCollapsed] = useState(false);
    const [coverOptionsCollapsed, setCoverOptionsCollapsed] = useState(false);
    const [additionalInfoCollapsed, setAdditionalInfoCollapsed] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [form, setForm] = useState<RegisterClaimFormData>({
        entryDate: currentNotification?.entryDate ? currentNotification.entryDate.split("T")[0] : new Date().toISOString().split("T")[0],
        notifyDate: currentNotification?.notifyDate ? currentNotification.notifyDate.split("T")[0] : new Date().toISOString().split("T")[0],
        lossDate: currentNotification?.lossDate ? currentNotification.lossDate.split("T")[0] : new Date().toISOString().split("T")[0],
        notificationNo: currentNotification?.notificatnNo ?? "[AUTO]",
        policyNo: currentNotification?.policyNo ?? "",
        refDNCNNo: currentNotification?.refDNCNNo ?? "",
        detailID: "0",
        lossDetails: "",
        lossLocation: "",
        sumInsured: "0.00",
        grossPremium: "0.00",
        amtSettled: "0.00",
        outstanding: "0.00",
        receiptNo: "",
        ourShare: "100",
        classCode: "",

        effectiveDate: "",
        expiryDate: "",
        insuredID: "",
        insuredName: "",
        partyID: "",
        branchID: "",
        subClassID: "",

        fxType: "NGN",
        causeOfLoss: "",
        lossType: "",
        estimateType: "",
        amtReserved: "0.00",
        claimStatus: "open",
        a2: "0",
        a3: "0",
        field13: "",
        field15: "",
        field16: "",
        selectedCovers: {},
        adjustedValue: "0",
        coinsurerDeductions: "0",
        lessSalvage: "0",
        insuredContribution: "0",
        policyExcess: "0",
        otherDeductions: "0",
        engineerDeductions: "0",
    });

    const set = (field: keyof RegisterClaimFormData) => (e: ChangeEvent<HTMLInputElement>) =>
        setForm((prev) => ({ ...prev, [field]: e.target.value }));

    const setField = (field: keyof RegisterClaimFormData, val: any) =>
        setForm((prev) => ({ ...prev, [field]: val }));

    // Load data on mount
    useEffect(() => {
        dispatch(getAllRisks({ pageNumber: 1, pageSize: 100, baseUrl: UNDERWRITING_API }) as any);
        dispatch(getAllBranches({ baseUrl: UNDERWRITING_API }) as any);
        dispatch(getAllAgents({ pageNumber: 1, pageSize: 100, baseUrl: UNDERWRITING_API }) as any);
        dispatch(getAllCustomers({ pageNumber: 1, pageSize: 50, insuredType: "individual", baseUrl: UNDERWRITING_API }) as any);
        dispatch(fetchDebitNotes({ page: 1, pageSize: 100 }) as any);
        dispatch(fetchEstimateCodes() as any);

        // Cleanup on unmount
        return () => {
            dispatch(clearCurrentNotification());
            dispatch(clearCurrentReservation());
            dispatch(clearLookupInfo());
        };
    }, [dispatch]);

    const estimateCodeOptions = estimateCodes.map((c: any) => ({ value: c.estCode, label: `${c.estDesc} (${c.estCode})` }));

    const formatCoverOptionLabel = (option: any) => (
        <div className="ccn-dt-row">
            <div className="ccn-dt-cell" title={option.coverName}>{option.coverName}</div>
            <div className="ccn-dt-cell ccn-dt-num">₦{Number(option.coverValue ?? 0).toLocaleString()}</div>
            <div className="ccn-dt-cell ccn-dt-num">{Number(option.itemRate ?? 0).toFixed(4)}</div>
            <div className="ccn-dt-cell ccn-dt-num">₦{Number(option.premiumValue ?? 0).toLocaleString()}</div>
            <div className="ccn-dt-cell ccn-dt-num">₦{Number(option.netPremiumValue ?? 0).toLocaleString()}</div>
        </div>
    );

    // If opened from a notification row, fetch its details and participants
    useEffect(() => {
        if (!notificationIdParam) return;
        dispatch(fetchNotificationDetail(Number(notificationIdParam)) as any);
        dispatch(fetchCoinsuranceByNotification(Number(notificationIdParam)) as any);
        dispatch(fetchFacOutByNotification(Number(notificationIdParam)) as any);
    }, [notificationIdParam, dispatch]);

    // Fetch cover options for all sections when the section list load
    useEffect(() => {
        if (!sections || sections.length === 0 || !form.subClassID || !products || products.length === 0) return;

        // Find the subRiskID from products matching the name in form.subClassID
        const matchingProduct = products.find(p => p.productName.trim() === form.subClassID?.trim());
        const subRiskId = matchingProduct?.productID;

        if (!subRiskId) {
            console.warn("Could not find matching product for subclass name:", form.subClassID);
            return;
        }

        sections.forEach((sec: any) => {
            if (sec.sectionID) {
                dispatch(fetchFireCoverOptions({ subRiskId, sectionId: sec.sectionID }) as any);
            }
        });
    }, [sections, form.subClassID, products, dispatch]);

    // If opened for editing a reservation, fetch reservation detail
    useEffect(() => {
        if (!estimationId) return;
        dispatch(fetchReservationDetail(estimationId) as any);
    }, [estimationId, dispatch]);

    // Apply notification data once it is fetched
    useEffect(() => {
        if (!currentNotification) return;
        console.log("[RegisterClaimForm] currentNotification fetched:", currentNotification);

        setForm((prev) => ({
            ...prev,
            notificationNo: currentNotification.notificatnNo ?? currentNotification.claimNo ?? prev.notificationNo,
            policyNo: currentNotification.policyNo ?? prev.policyNo,
            receiptNo: currentNotification.refReceiptNo ?? prev.receiptNo,
            insuredName: currentNotification.insuredName?.trim() || prev.insuredName,
            partyID: currentNotification.party ?? prev.partyID,
            classCode: currentNotification.branchID ?? prev.classCode,
            subClassID: currentNotification.subRisk ?? prev.subClassID,
            sumInsured: currentNotification.sumInsured?.toFixed(2) ?? prev.sumInsured,
            grossPremium: currentNotification.grossPremium?.toFixed(2) ?? prev.grossPremium,
            outstanding: currentNotification.outstanding?.toFixed(2) ?? prev.outstanding,
            refDNCNNo: currentNotification.refDNCNNo ?? prev.refDNCNNo,
            effectiveDate: currentNotification.startDate ? (currentNotification.startDate.split("T")[0] ?? "") : (prev.effectiveDate ?? ""),
            expiryDate: currentNotification.endDate ? (currentNotification.endDate.split("T")[0] ?? "") : (prev.expiryDate ?? ""),
            lossDate: currentNotification.lossDate ? (currentNotification.lossDate.split("T")[0] ?? "") : (prev.lossDate ?? ""),
            lossLocation: currentNotification.lossLocation ?? prev.lossLocation,
            lossDetails: currentNotification.lossDetails ?? prev.lossDetails,
        }));

        // Fetch lookup info to populate coinsurance/fac out and debit note structures consistently
        if (currentNotification.refDNCNNo && currentNotification.policyNo) {
            dispatch(lookupNotificationInfo({ dncnNo: currentNotification.refDNCNNo, policyNo: currentNotification.policyNo }) as any);
        }

        if (currentNotification.policyNo) {
            dispatch(getPolicyByNumber(currentNotification.policyNo) as any)
                .unwrap()
                .then((policy: any) => {
                    if (policy?.riskID) {
                        setForm((prev) => ({ ...prev, classCode: policy.riskID }));
                    }
                })
                .catch((err: any) => console.error("Could not fetch policy details for editing:", err));
        }

    }, [currentNotification, dispatch]);

    // Apply reservation data once it is fetched
    useEffect(() => {
        if (!currentReservation || !estimationId) return;
        console.log(currentReservation);

        setForm((prev) => ({
            ...prev,
            policyNo: currentReservation.policyNo ?? prev.policyNo,
            receiptNo: currentReservation.receiptNo ?? prev.receiptNo,
            insuredName: currentReservation.insuredName?.trim() || prev.insuredName,
            partyID: currentReservation.party ?? prev.partyID,
            classCode: currentReservation.branchID ?? prev.classCode,
            subClassID: currentReservation.subRisk ?? prev.subClassID,
            sumInsured: currentReservation.sumInsured?.toFixed(2) ?? prev.sumInsured,
            grossPremium: currentReservation.grossPremium?.toFixed(2) ?? prev.grossPremium,
            outstanding: currentReservation.outstanding?.toFixed(2) ?? prev.outstanding,
            refDNCNNo: currentReservation.refDNCNNo ?? prev.refDNCNNo,
            effectiveDate: currentReservation.startDate ? (currentReservation.startDate.split("T")[0] ?? "") : (prev.effectiveDate ?? ""),
            expiryDate: currentReservation.endDate ? (currentReservation.endDate.split("T")[0] ?? "") : (prev.expiryDate ?? ""),
            lossDate: currentReservation.lossDate ? (currentReservation.lossDate.split("T")[0] ?? "") : (prev.lossDate ?? ""),
            lossLocation: currentReservation.lossLocation ?? prev.lossLocation,
            lossDetails: currentReservation.lossDetails ?? prev.lossDetails,
            amtReserved: currentReservation.amtReserved?.toFixed(2) ?? prev.amtReserved,
            claimStatus: currentReservation.payStatus ?? prev.claimStatus,
            fxType: currentReservation.fxType ?? prev.fxType,
            causeOfLoss: currentReservation.causeOfLoss ?? prev.causeOfLoss,
            estimateType: currentReservation.estimateType ?? prev.estimateType,
            a2: String(currentReservation.a2 ?? prev.a2),
            a3: String(currentReservation.a3 ?? prev.a3),
            field13: currentReservation.field13 ?? prev.field13,
            field15: currentReservation.field15 ?? prev.field15,
            field16: currentReservation.field16 ?? prev.field16,
            lossType: currentReservation.lossType ?? prev.lossType,
            ourShare: String(currentReservation.ourShare ?? prev.ourShare),
            amtSettled: currentReservation.amtSettled?.toFixed(2) ?? prev.amtSettled,
            notificationNo: currentReservation.claimNo ?? prev.notificationNo,
        }));

        if (currentReservation.refDNCNNo && currentReservation.policyNo) {
            dispatch(lookupNotificationInfo({ dncnNo: currentReservation.refDNCNNo, policyNo: currentReservation.policyNo }) as any);
        }

        if (currentReservation.policyNo) {
            dispatch(getPolicyByNumber(currentReservation.policyNo) as any)
                .unwrap()
                .then((policy: any) => {
                    if (policy?.riskID) {
                        setForm((prev) => ({ ...prev, businessCategoryID: policy.riskID }));
                    }
                })
                .catch((err: any) => console.error("Could not fetch policy details for editing:", err));
        }
    }, [currentReservation, estimationId, dispatch]);

    // Fetch products when business category changes
    useEffect(() => {
        if (form.classCode) {
            dispatch(getAllProducts({ riskId: form.classCode, pageNumber: 1, pageSize: 100 }) as any);
        }
    }, [form.classCode, dispatch]);

    // Debounced customer search
    useEffect(() => {
        if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
        const trimmed = (customerSearch ?? "").trim();
        if (!trimmed) return;
        searchDebounceRef.current = setTimeout(() => {
            dispatch(getAllCustomers({ pageNumber: 1, pageSize: 50, insuredType: "individual", searchTerm: trimmed }) as any);
        }, 2000);
        return () => { if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current); };
    }, [customerSearch, dispatch]);

    // Auto-fill when lookup info loads
    useEffect(() => {
        if (!lookupInfo) return;
        console.log("[RegisterClaim LookupInfo] subRisk/subClassID will be set to:", lookupInfo.subRisk);
        setForm((prev) => ({
            ...prev,
            policyNo: lookupInfo.policyNo ?? prev.policyNo,
            receiptNo: lookupInfo.receiptNo ?? prev.receiptNo,
            insuredName: lookupInfo.insuredName?.trim() || prev.insuredName,
            partyID: lookupInfo.party ?? prev.partyID,
            branchID: lookupInfo.branchID ?? prev.branchID,
            subClassID: lookupInfo.subRisk ?? prev.subClassID,
            sumInsured: lookupInfo.sumInsured?.toFixed(2) ?? prev.sumInsured,
            grossPremium: lookupInfo.grossPremium?.toFixed(2) ?? prev.grossPremium,
            ourShare: String(lookupInfo.ourShare ?? prev.ourShare),
            amtSettled: lookupInfo.amountSettled?.toFixed(2) ?? prev.amtSettled,
            outstanding: lookupInfo.outstanding?.toFixed(2) ?? prev.outstanding,
            refDNCNNo: lookupInfo.refDNCNNo ?? prev.refDNCNNo,
            effectiveDate: lookupInfo.startDate ? (lookupInfo.startDate.split("T")[0] ?? "") : (prev.effectiveDate ?? ""),
            expiryDate: lookupInfo.endDate ? (lookupInfo.endDate.split("T")[0] ?? "") : (prev.expiryDate ?? ""),
        }));
    }, [lookupInfo]);

    // Fetch sections when lookup is loaded
    useEffect(() => {
        if (!lookupInfo?.policyNo) return;
        setSectionsLoading(true);
        setSections([]);
        setSelectedSectionID(null);
        setShowRiskDetails(false);
        dispatch(getSectionCalculationSummary(lookupInfo.policyNo) as any)
            .unwrap()
            .then((data: any) => {
                const list = Array.isArray(data) ? data : (data?.sections ?? []);
                setSections(list);
            })
            .catch(() => setSections([]))
            .finally(() => setSectionsLoading(false));

        dispatch(getPolicyByNumber(lookupInfo.policyNo) as any)
            .unwrap()
            .then((policy: any) => {
                if (policy?.riskID) {
                    setForm((prev) => ({ ...prev, classCode: policy.riskID }));
                }
            })
            .catch((err: any) => console.error("Could not fetch policy details:", err));
    }, [lookupInfo, dispatch]);

    const branchOptions = branches.map((b: any) => ({ value: String(b.branchID), label: String(b.description) }));
    const agentOptions = agents.map((a) => ({ value: a.partyID, label: String(a.party ?? "") }));
    const subClassOptions = products
        .filter((p) => p.riskID === form.classCode)
        .map((p) => ({ value: p.productID, label: p.productName }));

    // Reconcile subClassID: autofill sets it to a product *name* (label),
    // correct it to the actual productID (value) once backend options are loaded
    useEffect(() => {
        if (!subClassOptions.length || !form.subClassID) return;
        console.log("[RegisterClaim SubClass Reconcile] options:", subClassOptions);
        console.log("[RegisterClaim SubClass Reconcile] current subClassID:", form.subClassID);
        const found = subClassOptions.find(
            (o) => o.value === form.subClassID || o.label === form.subClassID
        );
        console.log("[RegisterClaim SubClass Reconcile] matched:", found);
        if (found && found.value !== form.subClassID) {
            console.log("[RegisterClaim SubClass Reconcile] correcting →", found.value);
            setField("subClassID", found.value);
        } else if (found) {
            console.log("[RegisterClaim SubClass Reconcile] already correct:", found.value);
        } else {
            console.warn("[RegisterClaim SubClass Reconcile] no match for:", form.subClassID);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [subClassOptions.length, form.classCode, form.subClassID]);
    const customerOptions = customers.map((c) => ({
        value: c.insuredID,
        label: (c as any).fullName ?? ((c as any).firstName && (c as any).lastName ? `${(c as any).firstName} ${(c as any).lastName}` : (c as any).firstName ?? (c as any).orgName ?? c.insuredID) ?? "",
    }));
    const debitNoteOptions = debitNotes.map((d) => ({
        value: d.dncnNo,
        label: d.dncnNo,
        data: d,
    }));

    const fmt = (n: number) =>
        new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 2 }).format(n);

    const fmtDate = (s: string) =>
        s ? new Date(s).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—";

    const formatDebitNoteOption = (opt: any, meta: any) => {
        if (meta?.context === "value") {
            return <span style={{ fontWeight: 600 }}>{opt.data?.dncnNo ?? opt.label}</span>;
        }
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

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        const payload = {
            entryDate: form.entryDate ? new Date(form.entryDate).toISOString() : new Date().toISOString(),
            notifyDate: form.notifyDate ? new Date(form.notifyDate).toISOString() : new Date().toISOString(),
            lossDate: form.lossDate ? new Date(form.lossDate).toISOString() : new Date().toISOString(),
            notificationNo: form.notificationNo === "[AUTO]" ? (claimNo || form.policyNo || "") : form.notificationNo,
            policyNo: form.policyNo,
            refDNCNNo: form.refDNCNNo,
            detailID: selectedSectionID ? selectedSectionID.split("-")[0] : "0",
            lossDetails: form.lossDetails,
            lossLocation: form.lossLocation,
            sumInsured: Number(form.sumInsured) || 0,
            grossPremium: Number(form.grossPremium) || 0,
            amtSettled: Number(form.amtSettled) || 0,
            outstanding: Number(form.outstanding) || 0,
            receiptNo: form.receiptNo,
            ourShare: Number(form.ourShare) || 0,
            classCode: String(form.subClassID || ""),
            subClassData: {
                amtReserved: Number(form.amtReserved) || 0,
                lossType: form.lossType || "",
                claimStatus: form.claimStatus || "",
                fxType: form.fxType || "NGN",
                causeOfLoss: form.causeOfLoss || "",
                estimateType: form.estimateType || "",
                field13: null,
                field15: null,
                field16: null,
                a2: null,
                a3: null,
            },
        };

        console.group("🗂️ Claim Reservation – Submit");
        console.log("Mode:", estimationId ? `EDIT (id: ${estimationId})` : "CREATE");
        console.log("Request payload →", JSON.parse(JSON.stringify(payload)));
        console.groupEnd();

        try {
            let result: any;
            if (estimationId) {
                result = await dispatch(updateReservation({ id: estimationId, payload }) as any).unwrap();
            } else {
                result = await dispatch(createReservation(payload) as any).unwrap();
            }
            console.group("✅ Claim Reservation – Response");
            console.log("Response →", result);
            console.groupEnd();
            alert("Claim successfully " + (estimationId ? "updated" : "registered") + "!");
            if (onSuccess) onSuccess(form);
        } catch (error: any) {
            console.group("❌ Claim Reservation – Error");
            console.error("Error →", error);
            console.groupEnd();
            alert("Failed to " + (estimationId ? "update" : "register") + " claim: " + (error?.message || "Unknown error"));
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <form className="ccn-form" onSubmit={handleSubmit}>
            {/* ── Claim Notification Info ─────────────────────────────── */}
            <section className="ccn-section">
                <h2 className="ccn-section-title">
                    Claim Notification Info
                    <button type="button" className="ccn-collapse-btn" onClick={() => setFormCollapsed((v) => !v)} aria-label={formCollapsed ? "Expand" : "Collapse"}>
                        {formCollapsed ? "▸" : "▾"}
                    </button>
                </h2>
                {!formCollapsed && (
                    <div className="ccn-grid">
                        <div className="ccn-field">
                            <label>{estimationId ? "Claim No" : "Notification No"}</label>
                            <Input value={estimationId ? (currentReservation?.claimNo || claimNo || "—") : (form.notificationNo || "[AUTO]")} disabled className="ccn-auto-field" />
                        </div>
                        <div className="ccn-field">
                            <label>Entry Date</label>
                            <Input type="date" value={form.entryDate} onChange={set("entryDate")} />
                        </div>
                        <div className="ccn-field">
                            <label>Notify Date</label>
                            <Input type="date" value={form.notifyDate} onChange={set("notifyDate")} />
                        </div>
                        <div className="ccn-field">
                            <label>Loss Date</label>
                            <Input type="date" value={form.lossDate} onChange={set("lossDate")} />
                        </div>

                        <div className="ccn-field">
                            <label>Ref DNCN No</label>
                            <CreatableSelect
                                isClearable
                                options={debitNoteOptions}
                                value={debitNoteOptions.find((o) => o.value === form.refDNCNNo) || (form.refDNCNNo ? { value: form.refDNCNNo, label: form.refDNCNNo, data: { dncnNo: form.refDNCNNo } } : null)}
                                onChange={(opt: any) => {
                                    if (!opt) {
                                        dispatch(clearLookupInfo());
                                        setSections([]);
                                        setSelectedSectionID(null);
                                        setShowRiskDetails(false);
                                        setForm((prev) => ({
                                            ...prev,
                                            refDNCNNo: "",
                                            policyNo: "",
                                            insuredName: "",
                                            insuredID: "",
                                            partyID: "",
                                            branchID: "",
                                            subClassID: "",
                                            grossPremium: "0.00",
                                            amtSettled: "0.00",
                                            sumInsured: "0.00",
                                            ourShare: "100",
                                            effectiveDate: "",
                                            expiryDate: "",
                                        }));
                                        return;
                                    }
                                    const d = opt.data;
                                    setForm((prev) => ({ ...prev, refDNCNNo: d?.dncnNo ?? opt.value ?? "" }));
                                    if (d?.dncnNo && d?.policyNo) {
                                        dispatch(lookupNotificationInfo({ dncnNo: d.dncnNo, policyNo: d.policyNo }) as any);
                                    }
                                }}
                                placeholder="Select debit note..."
                                classNamePrefix="react-select"
                                formatOptionLabel={formatDebitNoteOption}
                                menuPortalTarget={document.body}
                                menuPosition="fixed"
                                styles={{
                                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                                    menu: (base) => ({ ...base, minWidth: 700 }),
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
                        <div className="ccn-field">
                            <label>Policy No</label>
                            <Input value={form.policyNo} onChange={set("policyNo")} placeholder="Policy No" />
                        </div>
                        <div className="ccn-field ccn-col-span-2">
                            <label>Receipt No</label>
                            <Input value={form.receiptNo} onChange={set("receiptNo")} placeholder="Receipt No" />
                        </div>


                        <div className="ccn-field ccn-col-span-2">
                            <label>Effective Date</label>
                            <Input type="date" value={form.effectiveDate} onChange={set("effectiveDate")} />
                        </div>
                        <div className="ccn-field ccn-col-span-2">
                            <label>Expiry Date</label>
                            <Input type="date" value={form.expiryDate} onChange={set("expiryDate")} />
                        </div>

                        <div className="ccn-divider-cell" />

                        <div className="ccn-field ccn-col-span-2">
                            <label>Insured Name</label>
                            <CreatableSelect
                                isClearable
                                inputValue={customerSearch}
                                onInputChange={(val) => setCustomerSearch(val)}
                                options={customerOptions}
                                value={customerOptions.find((o) => o.value === form.insuredID) || (form.insuredName ? { value: form.insuredID, label: form.insuredName } : null)}
                                onChange={(opt: any) => {
                                    setField("insuredID", opt?.value ?? "");
                                    setField("insuredName", opt?.label ?? "");
                                }}
                                placeholder="Search insured..."
                                classNamePrefix="react-select"
                            />
                        </div>
                        <div className="ccn-field ccn-col-span-2">
                            <label>Party</label>
                            <CreatableSelect
                                isClearable
                                options={agentOptions}
                                value={agentOptions.find((o) => o.value === form.partyID) || (form.partyID ? { value: form.partyID, label: form.partyID } : null)}
                                onChange={(opt: any) => setField("partyID", opt?.value ?? opt?.label ?? "")}
                                placeholder="Select party / agent..."
                                classNamePrefix="react-select"
                            />
                        </div>

                        <div className="ccn-field ccn-col-span-2">
                            <label>Branch</label>
                            <ReactSelect
                                isClearable
                                options={branchOptions}
                                value={branchOptions.find((o) => o.value === form.branchID) || null}
                                onChange={(opt: SingleValue<{ value: string; label: string }>) => setField("branchID", opt?.value ?? "")}
                                placeholder="Select branch..."
                                classNamePrefix="react-select"
                            />
                        </div>
                        <div className="ccn-field ccn-col-span-2">
                            <label>Sub Class / Product</label>
                            <CreatableSelect
                                isClearable
                                options={subClassOptions}
                                value={subClassOptions.find((o) => o.value === form.subClassID) || (form.subClassID ? { value: form.subClassID, label: form.subClassID } : null)}
                                onChange={(opt: any) => {
                                    const val = opt?.value ?? "";
                                    console.log("[RegisterClaim SubClass Dropdown] selected:", opt, "→", val);
                                    setField("subClassID", val);
                                }}
                                isDisabled={!lookupInfo && !currentNotification}
                                placeholder={(lookupInfo || currentNotification) ? "Select sub class / product..." : "Select a DNCN note first"}
                                classNamePrefix="react-select"
                            />
                        </div>

                        <div className="ccn-divider-cell" />

                        <div className="ccn-field">
                            <label>Sum Insured</label>
                            <Input type="number" value={form.sumInsured} onChange={set("sumInsured")} step="0.01" className="ccn-number" />
                        </div>
                        <div className="ccn-field">
                            <label>Gross Premium</label>
                            <Input type="number" value={form.grossPremium} onChange={set("grossPremium")} step="0.01" className="ccn-number" />
                        </div>
                        <div className="ccn-field">
                            <label>Our Share</label>
                            <Input type="number" value={form.ourShare} onChange={set("ourShare")} className="ccn-number" />
                        </div>
                        <div className="ccn-field">
                            <label>Amt Settled</label>
                            <Input type="number" value={form.amtSettled} onChange={set("amtSettled")} step="0.01" className="ccn-number" />
                        </div>

                        <div className="ccn-field ccn-col-span-2">
                            <label>Outstanding</label>
                            <Input type="number" value={form.outstanding} onChange={set("outstanding")} step="0.01" className="ccn-number" />
                        </div>
                        <div className="ccn-field ccn-col-span-2">
                            <label>Ref DNCNNo</label>
                            <Input value={form.refDNCNNo} onChange={set("refDNCNNo")} placeholder="Ref DNCNNo" />
                        </div>
                    </div>
                )}
            </section>

            {/* ── Policy Sections ──────────────────────────────────────── */}
            <section className="ccn-section">
                <h2 className="ccn-section-title">
                    Policy Sections
                    {sectionsLoading && <span className="ccn-loading-badge">Loading…</span>}
                    <button type="button" className="ccn-collapse-btn" onClick={() => setSectionsCollapsed((v) => !v)} aria-label={sectionsCollapsed ? "Expand" : "Collapse"}>
                        {sectionsCollapsed ? "▸" : "▾"}
                    </button>
                </h2>
                {!sectionsCollapsed && (
                    !lookupInfo ? (
                        <p className="ccn-empty-note">Select a DNCN note above to load policy sections.</p>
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
                                        {sections.map((sec: any, idx) => {
                                            const isSelected = selectedSectionID === `${sec.sectionID}-${idx}`;
                                            return (
                                                <tr
                                                    key={`${sec.sectionID}-${idx}`}
                                                    className={`ccn-tr${isSelected ? " ccn-tr-selected" : ""}`}
                                                    onClick={() => {
                                                        setSelectedSectionID(`${sec.sectionID}-${idx}`);
                                                        setShowRiskDetails(false);
                                                    }}
                                                    style={{ cursor: "pointer" }}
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

                            <div className="ccn-table-actions">
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={!selectedSectionID}
                                    onClick={() => setShowRiskDetails((v) => !v)}
                                >
                                    {showRiskDetails ? "Close Risk Details" : "View Risk Details"}
                                </Button>
                            </div>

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
                )}
            </section>

            {/* ── Loss Details ─────────────────────────────────────────── */}
            <section className="ccn-section">
                <h2 className="ccn-section-title">
                    Loss Details
                    <button type="button" className="ccn-collapse-btn" onClick={() => setLossDetailsCollapsed((v) => !v)} aria-label={lossDetailsCollapsed ? "Expand" : "Collapse"}>
                        {lossDetailsCollapsed ? "▸" : "▾"}
                    </button>
                </h2>
                {!lossDetailsCollapsed && (
                    <div className="ccn-grid">
                        <div className="ccn-field ccn-col-span-2">
                            <label>Loss Location</label>
                            <Input
                                value={form.lossLocation}
                                onChange={set("lossLocation")}
                                placeholder="e.g. Ikeja, Lagos"
                            />
                        </div>
                        <div className="ccn-field ccn-col-span-4">
                            <label>Loss Details</label>
                            <textarea
                                className="ccn-textarea"
                                value={form.lossDetails}
                                onChange={(e) => setForm((prev) => ({ ...prev, lossDetails: e.target.value }))}
                                placeholder="Describe the loss in detail…"
                                rows={6}
                            />
                        </div>
                    </div>
                )}
            </section>

            {/* ── Registered Amount ────────────────────────────────────── */}
            <section className="ccn-section ccn-section-highlight">
                <h2 className="ccn-section-title">
                    Registered Amount
                    <button type="button" className="ccn-collapse-btn" onClick={() => setRegisteredAmtCollapsed((v) => !v)} aria-label={registeredAmtCollapsed ? "Expand" : "Collapse"}>
                        {registeredAmtCollapsed ? "▸" : "▾"}
                    </button>
                </h2>
                {!registeredAmtCollapsed && (
                    <div className="ccn-grid">
                        <div className="ccn-field ccn-col-span-2">
                            <label>Amt Reserved</label>
                            <Input
                                type="number"
                                value={form.amtReserved}
                                onChange={set("amtReserved")}
                                step="0.01"
                                className="ccn-number"
                                placeholder="0.00"
                            />
                        </div>
                        <div className="ccn-field ccn-col-span-2">
                            <label>FX Type</label>
                            <ReactSelect
                                options={CURRENCY_OPTIONS}
                                value={CURRENCY_OPTIONS.find((o) => o.value === form.fxType) || null}
                                onChange={(opt: SingleValue<{ value: string; label: string }>) => setField("fxType", opt?.value ?? "NGN")}
                                classNamePrefix="react-select"
                                placeholder="Select currency..."
                            />
                        </div>
                        <div className="ccn-field ccn-col-span-2">
                            <label>Estimate Type</label>
                            <ReactSelect
                                options={estimateCodeOptions}
                                value={estimateCodeOptions.find((o: any) => o.value === form.estimateType) || null}
                                onChange={(opt: SingleValue<{ value: string; label: string }>) => setField("estimateType", opt?.value ?? "")}
                                classNamePrefix="react-select"
                                placeholder="Select type..."
                                isClearable
                            />
                        </div>

                        <div className="ccn-field ccn-col-span-2">
                            <label>Loss Type</label>
                            <ReactSelect
                                isClearable
                                options={[
                                    { value: "Total Loss", label: "Total Loss" },
                                    { value: "Partial Loss", label: "Partial Loss" },
                                    { value: "Third Party", label: "Third Party" },
                                    { value: "Fire", label: "Fire" },
                                    { value: "Theft", label: "Theft" },
                                    { value: "Flood", label: "Flood" },
                                    { value: "Accident", label: "Accident" },
                                    { value: "Others", label: "Others" },
                                ]}
                                value={form.lossType ? { value: form.lossType, label: form.lossType } : null}
                                onChange={(opt: SingleValue<{ value: string; label: string }>) => setField("lossType", opt?.value ?? "")}
                                classNamePrefix="react-select"
                                placeholder="Select loss type..."
                            />
                        </div>

                        <div className="ccn-field ccn-col-span-2">
                            <label>Claim Status</label>
                            <ReactSelect
                                options={OUTSTANDING_STATUS_OPTIONS}
                                value={OUTSTANDING_STATUS_OPTIONS.find((o) => o.value === form.claimStatus) || null}
                                onChange={(opt: SingleValue<{ value: string; label: string }>) => setField("claimStatus", opt?.value ?? "")}
                                classNamePrefix="react-select"
                                placeholder="Select status..."
                            />
                        </div>

                    </div>
                )}
            </section>


            {/* ── Co-insurance Participant Detail Analysis ─────────────── */}
            <section className="ccn-section">
                <h2 className="ccn-section-title">
                    Co-insurance Participant Detail Analysis
                    <button type="button" className="ccn-collapse-btn" onClick={() => setCoinsuranceCollapsed((v) => !v)} aria-label={coinsuranceCollapsed ? "Expand" : "Collapse"}>
                        {coinsuranceCollapsed ? "▸" : "▾"}
                    </button>
                </h2>
                {!coinsuranceCollapsed && (
                    (coinsuranceParticipants && coinsuranceParticipants.length > 0) ? (
                        <div className="ccn-table-wrap">
                            <table className="ccn-table">
                                <thead>
                                    <tr>
                                        <th>Participant</th>
                                        <th className="ccn-th-num">Share (%)</th>
                                        <th className="ccn-th-num">Sum Insured</th>
                                        <th className="ccn-th-num">Premium</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {coinsuranceParticipants.map((p: any, i: number) => (
                                        <tr key={i} className="ccn-tr">
                                            <td>{p.participantName ?? p.party ?? "—"}</td>
                                            <td className="ccn-td-num">{p.sharePercent ?? p.propRate ?? p.proportionRate ?? "—"}</td>
                                            <td className="ccn-td-num">{Number(p.sumInsured ?? 0).toLocaleString("en-NG", { minimumFractionDigits: 2 })}</td>
                                            <td className="ccn-td-num">{Number(p.premium ?? p.grossPremium ?? 0).toLocaleString("en-NG", { minimumFractionDigits: 2 })}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <p className="ccn-empty-note ccn-empty-pending">No co-insurance participants on this policy.</p>
                    )
                )}
            </section>

            {/* ── Fac Out Participant Detail Analysis ──────────────────── */}
            <section className="ccn-section">
                <h2 className="ccn-section-title">
                    Fac Out Participant Detail Analysis
                    <button type="button" className="ccn-collapse-btn" onClick={() => setFacOutCollapsed((v) => !v)} aria-label={facOutCollapsed ? "Expand" : "Collapse"}>
                        {facOutCollapsed ? "▸" : "▾"}
                    </button>
                </h2>
                {!facOutCollapsed && (
                    (facOutParticipants && facOutParticipants.length > 0) ? (
                        <div className="ccn-table-wrap">
                            <table className="ccn-table">
                                <thead>
                                    <tr>
                                        <th>Participant</th>
                                        <th className="ccn-th-num">Share (%)</th>
                                        <th className="ccn-th-num">Sum Insured</th>
                                        <th className="ccn-th-num">Premium</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {facOutParticipants.map((p: any, i: number) => (
                                        <tr key={i} className="ccn-tr">
                                            <td>{p.participantName ?? p.party ?? "—"}</td>
                                            <td className="ccn-td-num">{p.sharePercent ?? p.propRate ?? p.proportionRate ?? "—"}</td>
                                            <td className="ccn-td-num">{Number(p.sumInsured ?? 0).toLocaleString("en-NG", { minimumFractionDigits: 2 })}</td>
                                            <td className="ccn-td-num">{Number(p.premium ?? p.grossPremium ?? 0).toLocaleString("en-NG", { minimumFractionDigits: 2 })}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <p className="ccn-empty-note ccn-empty-pending">No facultative reinsurance participants on this policy.</p>
                    )
                )}
            </section>



            <div className="ccn-actions">
                <Button variant="outline" type="button" onClick={onCancel} disabled={isSubmitting}>Cancel</Button>
                <Button type="submit" className="ccn-submit-btn" disabled={isSubmitting}>
                    {isSubmitting ? (
                        <div className="flex items-center gap-2">
                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                            {estimationId ? "Updating..." : "Registering..."}
                        </div>
                    ) : (
                        submitLabel || (estimationId ? "Update Reservation" : "Register Claim")
                    )}
                </Button>
            </div>
        </form>
    );
};

export default RegisterClaimForm;
