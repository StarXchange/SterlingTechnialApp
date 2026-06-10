//@ts-nocheck
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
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
import { fetchDebitNotes, fetchDebitNoteDetail, clearCurrentDebitNote, lookupNotificationInfo, clearLookupInfo, createNotification, updateNotification, fetchNotificationDetail, fetchCoinsuranceByNotification, fetchFacOutByNotification } from "../../features/reducers/claimsReducers/claimsSlice";
import { getSectionCalculationSummary, getPolicyByNumber } from "../../features/reducers/underwriteReducers/underwritingSlice";
import "./CreateClaimsNotification.css";

const today: string = new Date().toISOString().split("T")[0] ?? "";
const UNDERWRITING_API = "https://gibsucrapi.newgibsonline.com/api";

export type ClaimNotificationFormData = {
    entryDate: string; notifyDate: string; lossDate: string;
    refDNCNNum: string; policyNo: string; receiptNo: string;
    effectiveDate: string; expiryDate: string;
    insuredID: string; insuredName: string;
    partyID: string; branchID: string;
    businessCategoryID: string; subClassID: string;
    sumInsured: string; grossPremium: string;
    ourSharePct: string; premiumPaid: string;
    outstandingPremium: string; refDNCNNo: string;
    lossLocation: string; lossDetails: string;
    coverType: string;
    vehicleRegNo: string;
    classCode: string;
    notificationNo: string;
};

interface ClaimNotificationFormProps {
    claimNo?: string;
    notificationIdParam?: string;
    onCancel?: () => void;
    onSuccess?: (data: ClaimNotificationFormData) => void;
}

const ClaimNotificationForm = ({ claimNo, notificationIdParam, onCancel, onSuccess }: ClaimNotificationFormProps) => {
    const navigate = useNavigate();
    const dispatch = useDispatch<AppDispatch>();

    // Redux state
    const { risks } = useSelector((state: RootState) => state.risks);
    const { products } = useSelector((state: RootState) => state.products);
    const { branches } = useSelector((state: RootState) => state.branches);
    const { customers } = useSelector((state: RootState) => state.customers);
    const { agents } = useSelector((state: RootState) => state.parties);
    const { debitNotes, currentDebitNote, lookupInfo, currentNotification, coinsuranceParticipants, facOutParticipants } = useSelector((state: RootState) => state.claims);

    const [customerSearch, setCustomerSearch] = useState<string>("");
    const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [sections, setSections] = useState<any[]>([]);
    const [selectedSectionID, setSelectedSectionID] = useState<string | null>(null);
    const [showRiskDetails, setShowRiskDetails] = useState(false);
    const [sectionsLoading, setSectionsLoading] = useState(false);
    const [formCollapsed, setFormCollapsed] = useState(false);
    const [sectionsCollapsed, setSectionsCollapsed] = useState(false);
    const [lossDetailsCollapsed, setLossDetailsCollapsed] = useState(false);
    const [coinsuranceCollapsed, setCoinsuranceCollapsed] = useState(false);
    const [facOutCollapsed, setFacOutCollapsed] = useState(false);

    const [form, setForm] = useState<ClaimNotificationFormData>({
        entryDate: today,
        notifyDate: today,
        lossDate: today,
        refDNCNNum: "",
        policyNo: "",
        receiptNo: "",
        effectiveDate: "",
        expiryDate: "",
        insuredID: "",
        insuredName: "",
        partyID: "",
        branchID: "",
        businessCategoryID: "",
        subClassID: "",
        sumInsured: "0.00",
        grossPremium: "0.00",
        ourSharePct: "0",
        premiumPaid: "0.00",
        outstandingPremium: "0.00",
        refDNCNNo: "",
        lossLocation: "",
        lossDetails: "",
        coverType: "",
        vehicleRegNo: "",
        classCode: "",
        notificationNo: "",
    });

    const set = (field: keyof ClaimNotificationFormData) => (e: ChangeEvent<HTMLInputElement>) =>
        setForm((prev) => ({ ...prev, [field]: e.target.value }));

    const setField = (field: keyof ClaimNotificationFormData, val: any) =>
        setForm((prev) => ({ ...prev, [field]: val }));

    // Load data on mount
    useEffect(() => {
        dispatch(getAllRisks({ pageNumber: 1, pageSize: 100, baseUrl: UNDERWRITING_API }) as any);
        dispatch(getAllBranches({ baseUrl: UNDERWRITING_API }) as any);
        dispatch(getAllAgents({ pageNumber: 1, pageSize: 100, baseUrl: UNDERWRITING_API }) as any);
        dispatch(getAllCustomers({ pageNumber: 1, pageSize: 50, insuredType: "individual", baseUrl: UNDERWRITING_API }) as any);
        dispatch(fetchDebitNotes({ page: 1, pageSize: 100 }) as any);
    }, [dispatch]);

    // Fetch products whenever Business Category changes
    useEffect(() => {
        if (form.businessCategoryID) {
            dispatch(getAllProducts({ riskId: form.businessCategoryID, pageNumber: 1, pageSize: 100 }) as any);
        }
    }, [form.businessCategoryID, dispatch]);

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

    // If opened from a notification row, fetch its details and participants
    useEffect(() => {
        if (!notificationIdParam) return;
        dispatch(fetchNotificationDetail(Number(notificationIdParam)) as any);
        dispatch(fetchCoinsuranceByNotification(Number(notificationIdParam)) as any);
        dispatch(fetchFacOutByNotification(Number(notificationIdParam)) as any);
    }, [notificationIdParam, dispatch]);

    // Apply notification data once it is fetched for editing
    useEffect(() => {
        if (!currentNotification || !notificationIdParam) return;

        setForm((prev) => ({
            ...prev,
            policyNo: currentNotification.policyNo ?? prev.policyNo,
            receiptNo: currentNotification.refReceiptNo ?? prev.receiptNo,
            insuredName: currentNotification.insuredName?.trim() || prev.insuredName,
            partyID: currentNotification.party ?? prev.partyID,
            businessCategoryID: currentNotification.branchID ?? prev.businessCategoryID,
            subClassID: currentNotification.subRisk ?? prev.subClassID,
            sumInsured: currentNotification.sumInsured?.toFixed(2) ?? prev.sumInsured,
            grossPremium: currentNotification.grossPremium?.toFixed(2) ?? prev.grossPremium,
            outstandingPremium: currentNotification.outstanding?.toFixed(2) ?? prev.outstandingPremium,
            refDNCNNo: currentNotification.refDNCNNo ?? prev.refDNCNNo,
            refDNCNNum: currentNotification.refDNCNNo ?? prev.refDNCNNum,
            effectiveDate: currentNotification.startDate ? (currentNotification.startDate.split("T")[0] ?? "") : (prev.effectiveDate ?? ""),
            expiryDate: currentNotification.endDate ? (currentNotification.endDate.split("T")[0] ?? "") : (prev.expiryDate ?? ""),
            lossDate: currentNotification.lossDate ? (currentNotification.lossDate.split("T")[0] ?? "") : (prev.lossDate ?? ""),
            lossLocation: currentNotification.lossLocation ?? prev.lossLocation,
            lossDetails: currentNotification.lossDetails ?? prev.lossDetails,
            entryDate: currentNotification.entryDate ? (currentNotification.entryDate.split("T")[0] ?? "") : (prev.entryDate ?? ""),
            notifyDate: currentNotification.notifyDate ? (currentNotification.notifyDate.split("T")[0] ?? "") : (prev.notifyDate ?? ""),
            coverType: (currentNotification as any).coverType ?? prev.coverType,
            vehicleRegNo: (currentNotification as any).vehicleRegNo ?? prev.vehicleRegNo,
            classCode: (currentNotification as any).classCode ?? prev.classCode,
            notificationNo: (currentNotification as any).notificatnNo ?? (currentNotification as any).claimNo ?? prev.notificationNo,
        }));

        if (currentNotification.refDNCNNo && currentNotification.policyNo) {
            dispatch(lookupNotificationInfo({ dncnNo: currentNotification.refDNCNNo, policyNo: currentNotification.policyNo }) as any);
        }

        if (currentNotification.policyNo) {
            dispatch(getPolicyByNumber(currentNotification.policyNo) as any)
                .unwrap()
                .then((policy: any) => {
                    if (policy?.riskID) {
                        setForm((prev) => ({ ...prev, businessCategoryID: policy.riskID }));
                    }
                })
                .catch((err: any) => console.error("Could not fetch policy details for editing:", err));
        }

    }, [currentNotification, notificationIdParam, dispatch]);

    // Auto-fill form when lookup info arrives
    useEffect(() => {
        if (!lookupInfo) return;
        console.log("[LookupInfo Autofill] subRisk/classCode will be set to:", lookupInfo.subRisk);
        setForm((prev) => ({
            ...prev,
            policyNo: lookupInfo.policyNo ?? prev.policyNo,
            receiptNo: lookupInfo.receiptNo ?? prev.receiptNo,
            insuredName: lookupInfo.insuredName?.trim() || prev.insuredName,
            partyID: lookupInfo.party ?? prev.partyID,
            branchID: lookupInfo.branchID ?? prev.branchID,
            subClassID: lookupInfo.subRisk ?? prev.subClassID,
            classCode: lookupInfo.subRisk ?? prev.classCode,
            sumInsured: lookupInfo.sumInsured?.toFixed(2) ?? prev.sumInsured,
            grossPremium: lookupInfo.grossPremium?.toFixed(2) ?? prev.grossPremium,
            ourSharePct: String(lookupInfo.ourShare ?? prev.ourSharePct),
            premiumPaid: lookupInfo.amountSettled?.toFixed(2) ?? prev.premiumPaid,
            outstandingPremium: lookupInfo.outstanding?.toFixed(2) ?? prev.outstandingPremium,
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
                    setForm((prev) => ({ ...prev, businessCategoryID: policy.riskID }));
                }
            })
            .catch((err: any) => console.error("Could not fetch policy details:", err));
    }, [lookupInfo, dispatch]);

    // Build select options
    const branchOptions = branches.map((b) => ({ value: b.branchID, label: b.description }));
    const agentOptions = agents.map((a) => ({ value: a.partyID, label: a.party }));
    const businessCategoryOptions = risks.map((r) => ({ value: r.riskID, label: r.riskName }));
    const subClassOptions = products
        .filter((p) => p.riskID === form.businessCategoryID)
        .map((p) => ({ value: p.productID, label: p.productName }));

    // When backend sub-class options load, reconcile subClassID:
    // autofill may have set it to a product *name* — correct it to the actual product ID (value)
    useEffect(() => {
        if (!subClassOptions.length || !form.subClassID) return;
        console.log("[SubClass Reconcile] subClassOptions loaded:", subClassOptions);
        console.log("[SubClass Reconcile] current subClassID:", form.subClassID);
        const found = subClassOptions.find(
            (o) => o.value === form.subClassID || o.label === form.subClassID
        );
        console.log("[SubClass Reconcile] matched option:", found);
        if (found && found.value !== form.subClassID) {
            console.log("[SubClass Reconcile] correcting subClassID →", found.value);
            setField("subClassID", found.value);
            setField("classCode", found.value);
        } else if (found) {
            console.log("[SubClass Reconcile] subClassID already correct:", found.value);
        } else {
            console.warn("[SubClass Reconcile] no match found for subClassID:", form.subClassID);
        }
    }, [subClassOptions.length, form.businessCategoryID, form.subClassID]);
    const customerOptions = customers.map((c) => ({
        value: c.insuredID,
        label: c.fullName ?? (c.firstName && c.lastName ? `${c.firstName} ${c.lastName}` : c.firstName ?? c.orgName ?? c.insuredID),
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

    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        const payload = {
            entryDate: form.entryDate ? new Date(form.entryDate).toISOString() : new Date().toISOString(),
            notifyDate: form.notifyDate ? new Date(form.notifyDate).toISOString() : new Date().toISOString(),
            lossDate: form.lossDate ? new Date(form.lossDate).toISOString() : new Date().toISOString(),
            dncnNo: form.refDNCNNum,
            policyNo: form.policyNo,
            lossDetails: form.lossDetails,
            lossLocation: form.lossLocation,
            sumInsured: Number(form.sumInsured) || 0,
            grossPremium: Number(form.grossPremium) || 0,
            outstanding: Number(form.outstandingPremium) || 0,
            coverType: form.coverType || "",
            vehicleRegNo: form.vehicleRegNo || "",
            classCode: form.subClassID || "",
            subClassData: {
                insuredName: form.insuredName || "",
                party: form.partyID || "",
                branchID: form.branchID || "",
                subRisk: form.subClassID || "",
                receiptNo: form.receiptNo || "",
                ourShare: String(form.ourSharePct || "0"),
                premiumPaid: String(form.premiumPaid || "0"),
                additionalProp1: null,
                additionalProp2: null,
                additionalProp3: null,
            },
        };

        console.group("🗂️ Claim Notification – Submit");
        console.log("Mode:", notificationIdParam ? `EDIT (id: ${notificationIdParam})` : "CREATE");
        console.log("Request payload →", JSON.parse(JSON.stringify(payload)));
        console.groupEnd();

        try {
            let result: any;
            if (notificationIdParam) {
                result = await dispatch(updateNotification({ id: Number(notificationIdParam), data: payload }) as any).unwrap();
            } else {
                result = await dispatch(createNotification(payload) as any).unwrap();
            }
            console.group("✅ Claim Notification – Response");
            console.log("Response →", result);
            console.groupEnd();
            if (onSuccess) onSuccess(form);
        } catch (err: any) {
            console.group("❌ Claim Notification – Error");
            console.error("Error →", err);
            console.groupEnd();
            alert(err?.message || "Failed to save claim notification.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="ccn-form">
            <section className="ccn-section">
                <h2 className="ccn-section-title">
                    Claim Notification
                    <button type="button" className="ccn-collapse-btn" onClick={() => setFormCollapsed((v) => !v)} aria-label={formCollapsed ? "Expand" : "Collapse"}>
                        {formCollapsed ? "▸" : "▾"}
                    </button>
                </h2>

                {!formCollapsed && <div className="ccn-grid">
                    <div className="ccn-field">
                        <label>Notification No</label>
                        <Input value={form.notificationNo || claimNo || "[AUTO]"} disabled className="ccn-auto-field" />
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
                        <label>Ref DNCN Num</label>
                        <CreatableSelect
                            isClearable
                            options={debitNoteOptions}
                            value={debitNoteOptions.find((o) => o.value === form.refDNCNNum) || (form.refDNCNNum ? { value: form.refDNCNNum, label: form.refDNCNNum, data: { dncnNo: form.refDNCNNum } } : null)}
                            onChange={(opt: any) => {
                                if (!opt) {
                                    dispatch(clearLookupInfo());
                                    setSections([]);
                                    setSelectedSectionID(null);
                                    setShowRiskDetails(false);
                                    setForm((prev) => ({
                                        ...prev,
                                        refDNCNNum: "",
                                        policyNo: "",
                                        insuredName: "",
                                        insuredID: "",
                                        partyID: "",
                                        branchID: "",
                                        subClassID: "",
                                        grossPremium: "0.00",
                                        premiumPaid: "0.00",
                                        sumInsured: "0.00",
                                        ourSharePct: "0",
                                        effectiveDate: "",
                                        expiryDate: "",
                                    }));
                                    return;
                                }
                                const d = opt.data;
                                setForm((prev) => ({
                                    ...prev,
                                    refDNCNNum: d?.dncnNo ?? opt.value ?? "",
                                    policyNo: d?.policyNo ?? prev.policyNo,
                                    insuredName: d?.insuredName?.trim() ?? prev.insuredName,
                                    receiptNo: d?.receiptNo ?? prev.receiptNo,
                                }));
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
                            value={
                                customerOptions.find((o) => o.value === form.insuredID) ||
                                (form.insuredName ? { value: form.insuredID || form.insuredName, label: form.insuredName } : null)
                            }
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
                            onChange={(opt: SingleValue<{ value: string; label: string }>) =>
                                setField("branchID", opt?.value ?? "")
                            }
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
                                console.log("[SubClass Dropdown] selected option:", opt, "→ value:", val);
                                setField("subClassID", val);
                                setField("classCode", val);
                            }}
                            isDisabled={!lookupInfo}
                            placeholder={lookupInfo ? "Select sub class / product..." : "Select a DNCN note first"}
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
                        <label>Our Share (%)</label>
                        <Input type="number" value={form.ourSharePct} onChange={set("ourSharePct")} className="ccn-number" />
                    </div>
                    <div className="ccn-field">
                        <label>Premium Paid</label>
                        <Input type="number" value={form.premiumPaid} onChange={set("premiumPaid")} step="0.01" className="ccn-number" />
                    </div>

                    <div className="ccn-field ccn-col-span-2">
                        <label>Outstanding Premium</label>
                        <Input type="number" value={form.outstandingPremium} onChange={set("outstandingPremium")} step="0.01" className="ccn-number" />
                    </div>
                    <div className="ccn-field ccn-col-span-2">
                        <label>Ref DNCNNo</label>
                        <Input value={form.refDNCNNo} onChange={set("refDNCNNo")} placeholder="Ref DNCNNo" />
                    </div>

                    <div className="ccn-divider-cell" />

                    <div className="ccn-field ccn-col-span-2">
                        <label>Cover Type</label>
                        <ReactSelect
                            isClearable
                            options={[
                                { value: "Comprehensive", label: "Comprehensive" },
                                { value: "Third Party", label: "Third Party" },
                                { value: "Third Party Fire & Theft", label: "Third Party Fire & Theft" },
                            ]}
                            value={form.coverType ? { value: form.coverType, label: form.coverType } : null}
                            onChange={(opt: any) => setField("coverType", opt?.value ?? "")}
                            placeholder="Select Cover Type..."
                            classNamePrefix="react-select"
                        />
                    </div>
                    <div className="ccn-field">
                        <label>Vehicle Reg No</label>
                        <Input value={form.vehicleRegNo} onChange={set("vehicleRegNo")} placeholder="e.g. ABC-123-XY" />
                    </div>
                    <div className="ccn-field">
                        <label>Class Code</label>
                        <Input value={form.classCode || form.subClassID} onChange={set("classCode")} placeholder="Class Code" />
                    </div>
                </div>}
            </section>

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
                                        {sections.map((sec, idx) => {
                                            const isSelected = selectedSectionID === `${sec.sectionID}-${idx}`;
                                            return (
                                                <tr
                                                    key={`${sec.sectionID}-${idx}`}
                                                    className={`ccn-tr${isSelected ? " ccn-tr-selected" : ""}`}
                                                    onClick={() => {
                                                        setSelectedSectionID(`${sec.sectionID}-${idx}`);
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
                                onChange={(e) => setForm((prev) => ({ ...prev, lossLocation: e.target.value }))}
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
                <Button variant="outline" type="button" onClick={onCancel}>Cancel</Button>
                <Button type="submit" className="ccn-submit-btn" disabled={isSubmitting}>
                    {isSubmitting ? "Saving..." : "Save Notification"}
                </Button>
            </div>
        </form>
    );
};

export default ClaimNotificationForm;
