//@ts-nocheck
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "../../features/store";
import { Button } from "../ui/new-button";
import { Input } from "../ui/new-input";
import { getAllRisks } from "../../features/reducers/adminReducers/riskSlice";
import { getAllBranches } from "../../features/reducers/companyReducers/branchSlice";
import { getAllAgents } from "../../features/reducers/csuReducers/agentSlice";
import { getAllCustomers } from "../../features/reducers/csuReducers/customerSlice";
import ReactSelect, { type SingleValue } from "react-select";
import CreatableSelect from "react-select/creatable";
import {
    lookupNotificationInfo,
    processClaimPayment,
    fetchReservationDetail,
    selectLossNatures,
    selectSettlementTypes,
    selectPaymentTypes,
    selectPayeeOptions,
    selectPaymentModes,
    selectClaimTypes,
    fetchEstimateCodes,
    fetchLossCauses,
    fetchLossNatures,
    fetchSettlementTypes,
    fetchPaymentTypes,
    fetchPayeeOptions,
    fetchPaymentModes,
    fetchClaimTypes,
    calculatePaymentAmount,
    fetchDebitNotes,
    fetchClaimPaymentDetail,
    fetchClaimEstimateById,
    confirmClaimPayment,
    updateClaimPayment,
    clearCurrentReservation,
    clearCurrentPayment,
    clearCurrentEstimate,
    clearLookupInfo
} from "../../features/reducers/claimsReducers/claimsSlice";
import { getSectionCalculationSummary, getPolicyByNumber } from "../../features/reducers/underwriteReducers/underwritingSlice";
import { getAllProducts } from "../../features/reducers/productReducers/productSlice";
import { useToast } from "../ui/use-toast";
import "./CreateClaimsNotification.css";

const today: string = new Date().toISOString().split("T")[0] ?? "";
const UNDERWRITING_API = "https://gibsucrapi.newgibsonline.com/api";

export type ClaimPaymentFormData = {
    claimNo: string;
    policyNo: string;
    refDNCNNo: string;
    insuredName: string;
    subRiskID: string;
    subRisk: string;
    partyID: string;
    party: string;
    branchID: string;
    procDate: string;
    payType: string;
    payMode: string;
    claimType: string;
    payeeType: string;
    payee: string;
    payeeOption: string;
    bankAccountName: string;
    accountNumber: string;
    deptRecommendation: string;
    ourShare: string;
    currency: string;
    exchangeRate: string;
    foreignSumInsured: number;
    claimAmount: number;
    facRecovery: number;
    treatyRecovery: number;
    adjustedAmount: number;
    totalAmount: number;
    engineerDeductions: number;
    insuredContribution: number;
    policyExcess: number;
    lessSalvage: number;
    coinDeduction: number;
    otherDeductions: number;
    dischargeSignedDate: string;
    dischargeSentDate: string;
    dischargeReceivedDate: string;
    coinsuranceDistribution: any[];
    sourceTransId: string;
};

interface ClaimPaymentFormProps {
    claimPaidID?: string;
    claimNo?: string;
    estimateNo?: string;
    estimateId?: string;  // claimReservedId — used to fetch & autofill from estimate detail
    onCancel?: () => void;
    onSuccess?: (data: any) => void;
}

const ClaimPaymentForm = ({ claimPaidID, claimNo, estimateId, onCancel, onSuccess }: ClaimPaymentFormProps) => {
    const dispatch = useDispatch<AppDispatch>();

    // Redux state
    const {
        lookupInfo,
        currentReservation,
        currentPayment,
        currentEstimate,
        loadingPayments,
        debitNotes
    } = useSelector((state: RootState) => state.claims);
    const { products } = useSelector((state: RootState) => state.products);
    const { branches } = useSelector((state: RootState) => state.branches);
    const { customers } = useSelector((state: RootState) => state.customers);
    const { agents } = useSelector((state: RootState) => state.parties);
    const settlementTypes = useSelector(selectSettlementTypes);
    const paymentTypes = useSelector(selectPaymentTypes);
    const payeeOptions = useSelector(selectPayeeOptions);
    const paymentModes = useSelector(selectPaymentModes);
    const claimTypesLookup = useSelector(selectClaimTypes);
    const { toast } = useToast();

    const [calculating, setCalculating] = useState(false);
    const [customerSearch, setCustomerSearch] = useState<string>("");
    const [sections, setSections] = useState<any[]>([]);
    const [selectedSectionID, setSelectedSectionID] = useState<string | null>(null);
    const [showRiskDetails, setShowRiskDetails] = useState(false);
    const [sectionsLoading, setSectionsLoading] = useState(false);

    // Edit Mode State - internal only
    const [isEditing, setIsEditing] = useState<boolean>(!claimPaidID);

    // Collapse toggles
    const [formCollapsed, setFormCollapsed] = useState(false);
    const [policyDetailsCollapsed, setPolicyDetailsCollapsed] = useState(false);
    const [sectionsCollapsed, setSectionsCollapsed] = useState(false);
    const [lossDetailsCollapsed, setLossDetailsCollapsed] = useState(false);
    const [paymentAmountCollapsed, setPaymentAmountCollapsed] = useState(false);
    const [reportedAmountCollapsed, setReportedAmountCollapsed] = useState(false);
    const [additionalInfoCollapsed, setAdditionalInfoCollapsed] = useState(false);


    const [form, setForm] = useState<ClaimPaymentFormData>({
        claimNo: "",
        policyNo: "",
        refDNCNNo: "",
        insuredName: "",
        subRiskID: "",
        subRisk: "",
        partyID: "",
        party: "",
        branchID: "",
        procDate: today,
        payType: "SETTLED",
        payMode: "Bank Transfer",
        claimType: "Partial Loss",
        payeeType: "INSURED",
        payee: "",
        payeeOption: "",
        bankAccountName: "",
        accountNumber: "",
        deptRecommendation: "",
        ourShare: "100",
        currency: "NGN",
        exchangeRate: "1",
        foreignSumInsured: 0,
        claimAmount: 0,
        facRecovery: 0,
        treatyRecovery: 0,
        adjustedAmount: 0,
        totalAmount: 0,
        engineerDeductions: 0,
        insuredContribution: 0,
        policyExcess: 0,
        lessSalvage: 0,
        coinDeduction: 0,
        otherDeductions: 0,
        dischargeSignedDate: "",
        dischargeSentDate: "",
        dischargeReceivedDate: "",
        coinsuranceDistribution: [],
        sourceTransId: "",
        chequeNo: "",
        paymentDate: "",
    });

    const set = (field: keyof ClaimPaymentFormData) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const val = e.target.value;
        setForm((prev) => ({ ...prev, [field]: val }));
    };

    const setField = (field: keyof ClaimPaymentFormData, val: any) => {
        setForm((prev) => ({ ...prev, [field]: val }));
    };

    // Helper functions from RegisterClaimForm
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

    const branchOptions = branches.map((b: any) => ({ value: String(b.branchID), label: String(b.description) }));
    const subClassOptions = products
        .filter((p) => p.riskID === form.businessCategoryID)
        .map((p) => ({ value: p.productID, label: p.productName }));
    const customerOptions = customers.map((c) => ({
        value: c.insuredID,
        label: (c as any).fullName ?? ((c as any).firstName && (c as any).lastName ? `${(c as any).firstName} ${(c as any).lastName}` : (c as any).firstName ?? (c as any).orgName ?? c.insuredID) ?? "",
    }));
    const debitNoteOptions = debitNotes.map((d) => ({
        value: d.dncnNo,
        label: d.dncnNo,
        data: d,
    }));

    // Load data on mount
    useEffect(() => {
        dispatch(getAllRisks({ pageNumber: 1, pageSize: 100, baseUrl: UNDERWRITING_API }) as any);
        dispatch(getAllBranches({ baseUrl: UNDERWRITING_API }) as any);
        dispatch(getAllAgents({ pageNumber: 1, pageSize: 100, baseUrl: UNDERWRITING_API }) as any);
        dispatch(getAllCustomers({ pageNumber: 1, pageSize: 50, insuredType: "individual", baseUrl: UNDERWRITING_API }) as any);
        dispatch(fetchDebitNotes({ page: 1, pageSize: 100 }) as any);
        dispatch(fetchSettlementTypes() as any);
        dispatch(fetchPaymentTypes() as any);
        dispatch(fetchPayeeOptions() as any);
        dispatch(fetchPaymentModes() as any);
        dispatch(fetchClaimTypes() as any);
        if (claimPaidID) {
            dispatch(fetchClaimPaymentDetail(Number(claimPaidID)) as any);
        } else if (estimateId) {
            dispatch(fetchClaimEstimateById(estimateId) as any);
        } else if (claimNo) {
            dispatch(fetchReservationDetail(claimNo) as any);
        }

        // Cleanup function to run on unmount
        return () => {
            dispatch(clearCurrentReservation());
            dispatch(clearCurrentPayment());
            dispatch(clearCurrentEstimate());
            dispatch(clearLookupInfo());
        };
    }, [dispatch, claimNo, claimPaidID, estimateId]);

    // Autofill from estimate detail when coming from Process Claim
    useEffect(() => {
        if (!currentEstimate) return;
        console.log("[ClaimPaymentForm] autofilling from estimate:", currentEstimate);
        setForm((prev) => ({
            ...prev,
            claimNo: currentEstimate.claimNo ?? prev.claimNo,
            policyNo: currentEstimate.policyNo ?? prev.policyNo,
            refDNCNNo: currentEstimate.refDNCNNo ?? prev.refDNCNNo,
            insuredName: currentEstimate.insuredName ?? prev.insuredName,
            party: currentEstimate.party ?? prev.party,
            ourShare: String(currentEstimate.ourShare ?? prev.ourShare),
            adjustedAmount: currentEstimate.adjustedValue ?? prev.adjustedAmount,
            totalAmount: currentEstimate.claimAmount ?? currentEstimate.amtReserved ?? prev.totalAmount,
            engineerDeductions: currentEstimate.engineerDeductions ?? prev.engineerDeductions,
            insuredContribution: currentEstimate.insuredContribution ?? prev.insuredContribution,
            policyExcess: currentEstimate.policyExcess ?? prev.policyExcess,
            lessSalvage: currentEstimate.lessSalvage ?? prev.lessSalvage,
            otherDeductions: currentEstimate.otherDeductions ?? prev.otherDeductions,
            subRiskID: currentEstimate.subRiskID ?? prev.subRiskID,
            sourceTransId: currentEstimate.transID ?? prev.sourceTransId,
        }));
        console.log("[ClaimPaymentForm][estimate autofill] subRiskID from estimate:", currentEstimate.subRiskID);
        // Also trigger lookupInfo to fill coinsurance/DNCN data
        if (currentEstimate.refDNCNNo && currentEstimate.policyNo) {
            dispatch(lookupNotificationInfo({ dncnNo: currentEstimate.refDNCNNo, policyNo: currentEstimate.policyNo }) as any);
        }
    }, [currentEstimate]);

    // Apply notification data once it is fetched (merged)
    useEffect(() => {
        if (!lookupInfo) return;
        console.log("[ClaimPaymentForm][lookupInfo] subRisk value:", lookupInfo.subRisk);
        setForm((prev) => ({
            ...prev,
            policyNo: lookupInfo.policyNo ?? prev.policyNo,
            receiptNo: lookupInfo.receiptNo ?? prev.receiptNo,
            insuredName: lookupInfo.insuredName?.trim() || prev.insuredName,
            partyID: lookupInfo.party ?? prev.partyID,
            party: lookupInfo.party ?? prev.party,
            businessCategoryID: lookupInfo.branchID ?? prev.businessCategoryID,
            branchID: lookupInfo.branchID ?? prev.branchID,
            subRiskID: lookupInfo.subRisk ?? prev.subRiskID,
            subRisk: lookupInfo.subRisk ?? prev.subRisk,
            sumInsured: lookupInfo.sumInsured ? String(lookupInfo.sumInsured) : prev.sumInsured,
            grossPremium: lookupInfo.grossPremium ? String(lookupInfo.grossPremium) : prev.grossPremium,
            ourShare: lookupInfo.ourShare ? String(lookupInfo.ourShare) : prev.ourShare,
            outstandingPremium: lookupInfo.outstanding ? String(lookupInfo.outstanding) : prev.outstandingPremium,
            effectiveDate: lookupInfo.startDate ? (lookupInfo.startDate.split("T")[0] ?? "") : (prev.effectiveDate ?? ""),
            expiryDate: lookupInfo.endDate ? (lookupInfo.endDate.split("T")[0] ?? "") : (prev.expiryDate ?? ""),
            coinsuranceDistribution: lookupInfo.coinsuranceParticipants ?? [],
        }));
    }, [lookupInfo]);

    // Fetch sections when lookup is loaded (from RegisterClaimForm)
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

    // Fetch products when business category changes (from RegisterClaimForm)
    useEffect(() => {
        if (form.businessCategoryID) {
            dispatch(getAllProducts({ riskId: form.businessCategoryID, pageNumber: 1, pageSize: 100 }) as any);
        }
    }, [form.businessCategoryID, dispatch]);

    // Reconcile subRiskID: autofill may set it as a product name, not the product ID.
    // When products load, correct it to the actual backend productID.
    useEffect(() => {
        if (!products.length || !form.subRiskID) return;
        // Already a valid productID — no correction needed
        const byValue = products.find((p) => p.productID === form.subRiskID);
        if (byValue) {
            console.log("[ClaimPaymentForm][reconcile subRiskID] already correct:", form.subRiskID);
            return;
        }
        // Try matching by product name (label)
        const byLabel = products.find((p) => p.productName === form.subRiskID);
        if (byLabel) {
            console.log("[ClaimPaymentForm][reconcile subRiskID] correcting", form.subRiskID, "→", byLabel.productID);
            setForm((prev) => ({ ...prev, subRiskID: byLabel.productID, subRisk: byLabel.productName }));
        }
    }, [products, form.subRiskID]);


    // Apply reservation data if processing from claim
    useEffect(() => {
        if (!claimNo || !currentReservation) return;
        console.log(currentReservation);

        setForm(prev => ({
            ...prev,
            claimNo: currentReservation.claimNo || prev.claimNo,
            policyNo: currentReservation.policyNo || prev.policyNo,
            insuredName: currentReservation.insuredName || prev.insuredName,
            subRisk: currentReservation.subRisk || prev.subRisk,
            refDNCNNo: currentReservation.refDNCNNo || prev.refDNCNNo,
            adjustedAmount: currentReservation.amtReserved || prev.adjustedAmount,
            branchID: currentReservation.branchID || prev.branchID,
            currency: currentReservation.fxType || prev.currency,
            party: currentReservation.party || prev.party,
            sourceTransId: String((currentReservation as any).sourceTransId || currentReservation.claimNo || prev.sourceTransId),
            subRiskID: String((currentReservation as any).subRiskID || prev.subRiskID),
            exchangeRate: String((currentReservation as any).exchangeRate || prev.exchangeRate),
            ourShare: String((currentReservation as any).ourShare || prev.ourShare),
            totalAmount: (currentReservation as any).amtReserved || prev.totalAmount,
            facRecovery: (currentReservation as any).facRecovery || prev.facRecovery,
            treatyRecovery: (currentReservation as any).treatyRecovery || prev.treatyRecovery,
            engineerDeductions: (currentReservation as any).engineerDeductions || prev.engineerDeductions,
            insuredContribution: (currentReservation as any).insuredContribution || prev.insuredContribution,
            policyExcess: (currentReservation as any).policyExcess || prev.policyExcess,
            lessSalvage: (currentReservation as any).lessSalvage || prev.lessSalvage,
            coinDeduction: (currentReservation as any).coinDeduction || prev.coinDeduction,
            otherDeductions: (currentReservation as any).otherDeductions || prev.otherDeductions,
            deptRecommendation: (currentReservation as any).deptRecommendation || prev.deptRecommendation,
            coinsuranceDistribution: (currentReservation as any).coinsuranceDistribution || (currentReservation as any).coinsuranceParticipants || prev.coinsuranceDistribution,
        }));

        if (currentReservation.refDNCNNo && currentReservation.policyNo) {
            dispatch(lookupNotificationInfo({ dncnNo: currentReservation.refDNCNNo, policyNo: currentReservation.policyNo }) as any);
        }
    }, [claimNo, currentReservation, dispatch]);

    useEffect(() => {
        if (!claimPaidID || !currentPayment) return;

        setForm((prev) => ({
            ...prev,
            claimNo: currentPayment.claimNo || prev.claimNo,
            policyNo: currentPayment.policyNo || prev.policyNo,
            refDNCNNo: currentPayment.refDNCNNo || prev.refDNCNNo,
            branchID: currentPayment.branchID || prev.branchID,
            insuredName: currentPayment.insuredName || prev.insuredName,
            subRisk: currentPayment.subRisk || prev.subRisk,
            subRiskID: (currentPayment as any).subRiskID || prev.subRiskID,
            party: currentPayment.party || prev.party,
            partyID: (currentPayment as any).partyID || prev.partyID,
            sourceTransId: (currentPayment as any).transID || (currentPayment as any).sourceTransId || prev.sourceTransId,
            procDate: currentPayment.procDate ? currentPayment.procDate.split("T")[0] : prev.procDate,
            payType: currentPayment.payType || prev.payType,
            payMode: currentPayment.payMode || prev.payMode,
            claimType: currentPayment.claimType || prev.claimType,
            payeeType: currentPayment.payeeType || prev.payeeType,
            payee: currentPayment.payee || prev.payee,
            payeeOption: currentPayment.payeeOption || prev.payeeOption,
            ourShare: String(currentPayment.ourShare) !== "undefined" ? String(currentPayment.ourShare) : prev.ourShare,
            bankAccountName: currentPayment.bankAccountName || prev.bankAccountName,
            accountNumber: currentPayment.accountNumber || prev.accountNumber,
            deptRecommendation: currentPayment.deptRecommendation || prev.deptRecommendation,
            currency: currentPayment.currency || prev.currency,
            exchangeRate: String(currentPayment.exchangeRate) !== "undefined" ? String(currentPayment.exchangeRate) : prev.exchangeRate,
            foreignSumInsured: currentPayment.foreignSumInsured || prev.foreignSumInsured,
            claimAmount: currentPayment.claimAmount || prev.claimAmount,
            facRecovery: currentPayment.facRecovery || prev.facRecovery,
            treatyRecovery: currentPayment.treatyRecovery || prev.treatyRecovery,
            adjustedAmount: currentPayment.adjustedAmount || prev.adjustedAmount,
            totalAmount: currentPayment.totalAmount || prev.totalAmount,
            engineerDeductions: currentPayment.engineerDeductions || prev.engineerDeductions,
            insuredContribution: currentPayment.insuredContribution || prev.insuredContribution,
            policyExcess: currentPayment.policyExcess || prev.policyExcess,
            coinDeduction: currentPayment.coinDeduction || prev.coinDeduction,
            otherDeductions: currentPayment.otherDeductions || prev.otherDeductions,
            dischargeSignedDate: (currentPayment.dischargeSignedDate || (currentPayment as any).dischargeDate1) ? (currentPayment.dischargeSignedDate || (currentPayment as any).dischargeDate1).split("T")[0] : prev.dischargeSignedDate,
            dischargeSentDate: (currentPayment.dischargeSentDate || (currentPayment as any).dischargeDate2) ? (currentPayment.dischargeSentDate || (currentPayment as any).dischargeDate2).split("T")[0] : prev.dischargeSentDate,
            dischargeReceivedDate: (currentPayment.dischargeReceivedDate || (currentPayment as any).dischargeDate3) ? (currentPayment.dischargeReceivedDate || (currentPayment as any).dischargeDate3).split("T")[0] : prev.dischargeReceivedDate,
            chequeNo: (currentPayment as any).chequeNo || prev.chequeNo,
            paymentDate: (currentPayment as any).paymentDate ? (currentPayment as any).paymentDate.split("T")[0] : prev.paymentDate,
            coinsuranceDistribution: currentPayment.coinsuranceDistribution || prev.coinsuranceDistribution,
        }));
    }, [claimPaidID, currentPayment]);

    const handleCalculatePayment = async () => {
        setCalculating(true);
        try {
            const payload = {
                totalAmount: Number(form.totalAmount) || 0,
                facRecovery: Number(form.facRecovery) || 0,
                treatyRecovery: Number(form.treatyRecovery) || 0,
                coinDeduction: Number(form.coinDeduction) || 0,
                lessSalvage: Number(form.lessSalvage) || 0,
                insuredContribution: Number(form.insuredContribution) || 0,
                policyExcess: Number(form.policyExcess) || 0,
                otherDeductions: Number(form.otherDeductions) || 0,
                engineerDeductions: Number(form.engineerDeductions) || 0,
                ourSharePercent: Number(form.ourShare) || 0,
            };
            const result = await dispatch(calculatePaymentAmount(payload) as any).unwrap();

            // The API returns the calculated claim amount
            setForm(prev => ({ ...prev, claimAmount: result }));

            toast({
                title: "Calculation Success",
                description: `Successfully calculated. Claim Amount: ₦${Number(result).toLocaleString()}`,
                variant: "default"
            });
        } catch (error: any) {
            // Assuming 'toast' is imported or globally available. If not, this will cause an error.
            toast({
                title: "Calculation Failed",
                description: error?.message || "Could not calculate payment.",
                variant: "destructive"
            });
            console.error("Calculation Failed:", error);
        } finally {
            setCalculating(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            console.group("💸 Claim Payment – Submit");
            console.log("Mode:", claimPaidID ? `EDIT (id: ${claimPaidID})` : "PROCESS NEW");

            if (claimPaidID) {
                // strict mapping for the PUT/Edit payload matching the GET object
                const updatePayload = {
                    claimPaidID: Number(claimPaidID),
                    claimNo: form.claimNo,
                    policyNo: form.policyNo,
                    refDNCNNo: form.refDNCNNo,
                    branchID: form.branchID,
                    insuredName: form.insuredName,
                    subRisk: form.subRisk,
                    party: form.party,
                    procDate: form.procDate ? new Date(form.procDate).toISOString() : new Date().toISOString(),
                    payType: form.payType,
                    payMode: form.payMode,
                    claimType: form.claimType,
                    payeeType: form.payeeType,
                    payee: form.payee,
                    payeeOption: form.payeeOption,
                    ourShare: form.ourShare,
                    bankAccountName: form.bankAccountName,
                    accountNumber: form.accountNumber,
                    deptRecommendation: form.deptRecommendation,
                    currency: form.currency,
                    exchangeRate: String(form.exchangeRate),
                    foreignSumInsured: Number(form.foreignSumInsured) || 0,
                    claimAmount: Number(form.claimAmount) || 0,
                    facRecovery: Number(form.facRecovery) || 0,
                    treatyRecovery: Number(form.treatyRecovery) || 0,
                    adjustedAmount: Number(form.adjustedAmount) || 0,
                    totalAmount: Number(form.totalAmount) || 0,
                    engineerDeductions: Number(form.engineerDeductions) || 0,
                    insuredContribution: Number(form.insuredContribution) || 0,
                    policyExcess: Number(form.policyExcess) || 0,
                    lessSalvage: Number(form.lessSalvage) || 0,
                    coinDeduction: Number(form.coinDeduction) || 0,
                    otherDeductions: Number(form.otherDeductions) || 0,
                    dischargeDate1: form.dischargeSignedDate ? new Date(form.dischargeSignedDate).toISOString() : null,
                    dischargeDate2: form.dischargeSentDate ? new Date(form.dischargeSentDate).toISOString() : null,
                    dischargeDate3: form.dischargeReceivedDate ? new Date(form.dischargeReceivedDate).toISOString() : null,
                    chequeNo: form.chequeNo || null,
                    paymentDate: form.paymentDate ? new Date(form.paymentDate).toISOString() : null,
                };

                console.log("Request payload (EDIT) →", JSON.parse(JSON.stringify(updatePayload)));
                await dispatch(updateClaimPayment({ id: Number(claimPaidID), payload: updatePayload })).unwrap();
            } else {
                // keep the original creation process payload to preserve stability
                const createPayload = {
                    ...form,
                    procDate: form.procDate ? new Date(form.procDate).toISOString() : new Date().toISOString(),
                    dischargeSignedDate: form.dischargeSignedDate ? new Date(form.dischargeSignedDate).toISOString() : null,
                    dischargeSentDate: form.dischargeSentDate ? new Date(form.dischargeSentDate).toISOString() : null,
                    dischargeReceivedDate: form.dischargeReceivedDate ? new Date(form.dischargeReceivedDate).toISOString() : null,
                };
                console.log("Request payload (CREATE) →", JSON.parse(JSON.stringify(createPayload)));
                await dispatch(processClaimPayment(createPayload)).unwrap();
            }

            console.groupEnd();

            if (onSuccess) onSuccess(form);
            setIsEditing(false);
        } catch (err) {
            console.error("Failed to submit payment:", err);
            console.groupEnd();
        }
    };


    return (
        <form onSubmit={handleSubmit} className="ccn-form">
            <fieldset disabled={!isEditing} style={{ border: 'none', padding: 0, margin: 0 }}>
                {/* ── Section 1: General Info ─────────────────────────── */}
                <section className="ccn-section">
                    <h2 className="ccn-section-title">
                        General Info
                        <button type="button" className="ccn-collapse-btn" onClick={() => setFormCollapsed(!formCollapsed)}>
                            {formCollapsed ? "▸" : "▾"}
                        </button>
                    </h2>
                    {!formCollapsed && (
                        <div className="ccn-grid">
                            <div className="ccn-field">
                                <label>Claim No</label>
                                <Input value={form.claimNo || "[AUTO]"} disabled className="ccn-auto-field" />
                            </div>
                            <div className="ccn-field">
                                <label>Proc Date</label>
                                <Input type="date" value={form.procDate} onChange={set("procDate")} />
                            </div>

                            {!claimPaidID && (
                                <div className="ccn-field">
                                    <label>Source Trans ID</label>
                                    <Input value={form.sourceTransId} onChange={set("sourceTransId")} placeholder="Source ID" />
                                </div>
                            )}

                            <div className="ccn-divider-cell" />

                            <div className="ccn-field">
                                <label>Claim Type</label>
                                <ReactSelect
                                    isClearable
                                    isDisabled={!isEditing}
                                    options={claimTypesLookup.map(ct => ({ value: ct.value, label: ct.label }))}
                                    value={form.claimType ? { value: form.claimType, label: form.claimType } : null}
                                    onChange={(opt: any) => setField("claimType", opt?.value ?? "")}
                                    placeholder="Select Type..."
                                    classNamePrefix="react-select"
                                />
                            </div>
                            <div className="ccn-field">
                                <label>Pay Type</label>
                                <ReactSelect
                                    isClearable
                                    isDisabled={!isEditing}
                                    options={paymentTypes.map(pt => ({ value: pt.value, label: pt.label }))}
                                    value={form.payType ? { value: form.payType, label: form.payType } : null}
                                    onChange={(opt: any) => setField("payType", opt?.value ?? "")}
                                    placeholder="Select Pay Type..."
                                    classNamePrefix="react-select"
                                />
                            </div>
                            <div className="ccn-field ccn-col-span-2">
                                <label>Ref DNCN No</label>
                                <CreatableSelect
                                    isClearable
                                    isDisabled={!isEditing}
                                    options={debitNoteOptions}
                                    value={debitNoteOptions.find((o: any) => o.value === form.refDNCNNo) || (form.refDNCNNo ? { value: form.refDNCNNo, label: form.refDNCNNo, data: { dncnNo: form.refDNCNNo } } : null)}
                                    onChange={(opt: any) => {
                                        if (!opt) {
                                            dispatch(clearLookupInfo());
                                            setSections([]);
                                            setSelectedSectionID(null);
                                            setShowRiskDetails(false);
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
                                />
                            </div>
                        </div>
                    )}
                </section>

                {/* ── Section 2: Policy & Insured Details ──────────────────────────────── */}
                <section className="ccn-section">
                    <h2 className="ccn-section-title">
                        Policy &amp; Insured Details
                        <button type="button" className="ccn-collapse-btn" onClick={() => setPolicyDetailsCollapsed((v) => !v)}>
                            {policyDetailsCollapsed ? "▸" : "▾"}
                        </button>
                    </h2>
                    {!policyDetailsCollapsed && (<div className="ccn-grid">
                        <div className="ccn-field">
                            <label>Policy No</label>
                            <Input value={form.policyNo} onChange={set("policyNo")} placeholder="Policy No" />
                        </div>
                        <div className="ccn-field ccn-col-span-2">
                            <label>Insured Name</label>
                            <CreatableSelect
                                isClearable
                                isDisabled={!isEditing}
                                inputValue={customerSearch}
                                onInputChange={(val) => setCustomerSearch(val)}
                                options={customerOptions}
                                value={customerOptions.find((o: any) => o.value === form.insuredName) || (form.insuredName ? { value: form.insuredName, label: form.insuredName } : null)}
                                onChange={(opt: any) => {
                                    setField("insuredName", opt?.label ?? "");
                                }}
                                placeholder="Search insured..."
                                classNamePrefix="react-select"
                            />
                        </div>
                        <div className="ccn-field ccn-col-span-2">
                            <label>Party</label>
                            <ReactSelect
                                isClearable
                                isDisabled={!isEditing}
                                options={[
                                    ...agents.map((a: any) => ({ value: a.partyID ?? a.agentID ?? a.id, label: a.agentName ?? a.fullName ?? a.name ?? a.partyID })),
                                ]}
                                value={
                                    agents.map((a: any) => ({ value: a.partyID ?? a.agentID ?? a.id, label: a.agentName ?? a.fullName ?? a.name ?? a.partyID }))
                                        .find(o => String(o.value) === String(form.partyID) || o.label === form.party) ||
                                    (form.party ? { value: form.party, label: form.party } : (form.partyID ? { value: form.partyID, label: form.partyID } : null))
                                }
                                onChange={(opt: SingleValue<{ value: string; label: string }>) => {
                                    setField("partyID", opt?.value ?? "");
                                    setField("party", opt?.label ?? "");
                                }}
                                placeholder="Select party..."
                                classNamePrefix="react-select"
                            />
                        </div>

                        <div className="ccn-field ccn-col-span-2">
                            <label>Branch</label>
                            <ReactSelect
                                isClearable
                                isDisabled={!isEditing}
                                options={branchOptions}
                                value={branchOptions.find((o: any) => String(o.value) === String(form.branchID)) || (form.branchID ? { value: form.branchID, label: form.branchID } : null)}
                                onChange={(opt: SingleValue<{ value: string; label: string }>) => setField("branchID", opt?.value ?? "")}
                                placeholder="Select branch..."
                                classNamePrefix="react-select"
                            />
                        </div>
                        <div className="ccn-field ccn-col-span-2">
                            <label>Sub Risk</label>
                            <ReactSelect
                                isClearable
                                isDisabled={!isEditing}
                                options={products.map((p) => ({ value: String(p.productID), label: p.productName }))}
                                value={
                                    products.map((p) => ({ value: String(p.productID), label: p.productName }))
                                        .find((o) => String(o.value) === String(form.subRiskID) || o.label === form.subRisk) ||
                                    (form.subRisk ? { value: form.subRisk, label: form.subRisk } : (form.subRiskID ? { value: String(form.subRiskID), label: String(form.subRiskID) } : null))
                                }
                                onChange={(opt: SingleValue<{ value: string; label: string }>) => {
                                    setField("subRiskID", opt?.value ?? "");
                                    setField("subRisk", opt?.label ?? "");
                                }}
                                placeholder="Select sub risk..."
                                classNamePrefix="react-select"
                            />
                        </div>
                        <div className="ccn-field">
                            <label>Sub Risk ID</label>
                            <Input value={form.subRiskID || "—"} disabled className="ccn-auto-field" />
                        </div>
                    </div>
                    )}
                </section>

                {/* ── Section 3: Risk Items ─────────────────────────────────────────── */}
                <section className="ccn-section">
                    <h2 className="ccn-section-title">
                        Risk Items
                        {sectionsLoading && <span className="ccn-loading-badge">Loading…</span>}
                        <button type="button" className="ccn-collapse-btn" onClick={() => setSectionsCollapsed(!sectionsCollapsed)}>
                            {sectionsCollapsed ? "▸" : "▾"}
                        </button>
                    </h2>
                    {!sectionsCollapsed && (
                        sectionsLoading ? (
                            <div className="ccn-loader-box">Loading risks...</div>
                        ) : (
                            sections.length === 0 ? (
                                <div className="ccn-empty-state">No risk sections linked to this policy.</div>
                            ) : (
                                <>
                                    <div className="ccn-table-wrapper">
                                        <table className="ccn-table">
                                            <thead>
                                                <tr>
                                                    <th>Select</th>
                                                    <th>Section</th>
                                                    <th>Sub-Section</th>
                                                    <th>Sum Insured</th>
                                                    <th>Location</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {sections.map((s: any, idx) => (
                                                    <tr
                                                        key={`${s.sectionID}-${idx}`}
                                                        className={`ccn-tr${selectedSectionID === `sec-${idx}` ? " ccn-tr-selected" : ""}`}
                                                        onClick={() => {
                                                            setSelectedSectionID(`sec-${idx}`);
                                                            setShowRiskDetails(false);
                                                        }}
                                                        style={{ cursor: "pointer" }}
                                                    >
                                                        <td>
                                                            <input
                                                                type="radio"
                                                                name="selectedSection"
                                                                checked={selectedSectionID === `sec-${idx}`}
                                                                onChange={() => setSelectedSectionID(`sec-${idx}`)}
                                                            />
                                                        </td>
                                                        <td>{s.sectionName}</td>
                                                        <td>{s.subSectionName || "—"}</td>
                                                        <td className="ccn-td-num">₦{Number(s.sectionSumInsured ?? 0).toLocaleString("en-NG", { minimumFractionDigits: 2 })}</td>
                                                        <td>{s.location ?? "—"}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>

                                    <div className="ccn-table-actions">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            disabled={!selectedSectionID}
                                            onClick={() => setShowRiskDetails(!showRiskDetails)}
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
                                                </div>
                                            </div>
                                        );
                                    })()}
                                </>
                            )
                        )
                    )}
                </section>

                {/* ── Section 4: Loss & Discharge ────────────────────────────── */}
                <section className="ccn-section">
                    <h2 className="ccn-section-title">
                        Loss & Discharge
                        <button type="button" className="ccn-collapse-btn" onClick={() => setLossDetailsCollapsed(!lossDetailsCollapsed)}>
                            {lossDetailsCollapsed ? "▸" : "▾"}
                        </button>
                    </h2>
                    {!lossDetailsCollapsed && (
                        <div className="ccn-grid">
                            <div className="ccn-field">
                                <label>Discharge Signed Date</label>
                                <Input type="date" value={form.dischargeSignedDate} onChange={set("dischargeSignedDate")} />
                            </div>
                            <div className="ccn-field">
                                <label>Discharge Sent Date</label>
                                <Input type="date" value={form.dischargeSentDate} onChange={set("dischargeSentDate")} />
                            </div>
                            <div className="ccn-field">
                                <label>Discharge Received Date</label>
                                <Input type="date" value={form.dischargeReceivedDate} onChange={set("dischargeReceivedDate")} />
                            </div>
                        </div>
                    )}
                </section>

                {/* ── Section 5: Payment & Financials ──────────────────────────── */}
                <section className="ccn-section">
                    <h2 className="ccn-section-title">
                        Payment & Financials
                        <button type="button" className="ccn-collapse-btn" onClick={() => setPaymentAmountCollapsed(!paymentAmountCollapsed)}>
                            {paymentAmountCollapsed ? "▸" : "▾"}
                        </button>
                    </h2>
                    {!paymentAmountCollapsed && (
                        <div className="ccn-grid">
                            {/* --- Payee Info Group --- */}
                            <div className="ccn-field">
                                <label>Payee Type</label>
                                <select className="ccn-select" value={form.payeeType} onChange={set("payeeType")}>
                                    <option value="INSURED">Insured</option>
                                    <option value="SETTLED">Settled</option>
                                    <option value="THIRD_PARTY">Third Party</option>
                                    <option value="REPAIRER">Repairer</option>
                                </select>
                            </div>
                            <div className="ccn-field ccn-col-span-2">
                                <label>Payee Name</label>
                                <Input value={form.payee} onChange={set("payee")} placeholder="Full Name" />
                            </div>
                            <div className="ccn-field">
                                <label>Payee Option</label>
                                <ReactSelect
                                    isClearable
                                    isDisabled={!isEditing}
                                    options={payeeOptions.map(po => ({ value: po.value, label: po.label }))}
                                    value={form.payeeOption ? { value: form.payeeOption, label: form.payeeOption } : null}
                                    onChange={(opt: any) => setField("payeeOption", opt?.value ?? "")}
                                    placeholder="Select Option..."
                                    classNamePrefix="react-select"
                                />
                            </div>

                            <div className="ccn-divider-cell" />

                            {/* --- Bank Details Group --- */}
                            <div className="ccn-field">
                                <label>Pay Mode</label>
                                <ReactSelect
                                    isClearable
                                    isDisabled={!isEditing}
                                    options={paymentModes.map(pm => ({ value: pm.value, label: pm.label }))}
                                    value={form.payMode ? { value: form.payMode, label: form.payMode } : null}
                                    onChange={(opt: any) => setField("payMode", opt?.value ?? "")}
                                    placeholder="Select Mode..."
                                    classNamePrefix="react-select"
                                />
                            </div>
                            <div className="ccn-field ccn-col-span-2">
                                <label>Bank Account Name</label>
                                <Input value={form.bankAccountName} onChange={set("bankAccountName")} />
                            </div>
                            <div className="ccn-field ccn-col-span-1">
                                <label>Account Number</label>
                                <Input value={form.accountNumber} onChange={set("accountNumber")} />
                            </div>

                            {/* --- Currency & Core Financials Group --- */}
                            <div className="ccn-field">
                                <label>Currency</label>
                                <select className="ccn-select" value={form.currency} onChange={set("currency")}>
                                    <option value="NGN">NGN – Nigerian Naira</option>
                                    <option value="USD">USD – US Dollar</option>
                                    <option value="GBP">GBP – British Pound</option>
                                </select>
                            </div>
                            <div className="ccn-field">
                                <label>Exchange Rate</label>
                                <Input type="number" value={form.exchangeRate} onChange={set("exchangeRate")} step="0.0001" />
                            </div>
                            <div className="ccn-field">
                                <label>Foreign Sum Insured</label>
                                <Input type="number" value={form.foreignSumInsured} onChange={(e) => setField("foreignSumInsured", Number(e.target.value))} className="ccn-number" />
                            </div>

                            <div className="ccn-divider-cell" />
                        </div>
                    )}
                </section>

                {/* ── Section 6: Reported Amount ────────────────────────────── */}
                <section className="ccn-section">
                    <h2 className="ccn-section-title">
                        Reported Amount
                        <button type="button" className="ccn-collapse-btn" onClick={() => setReportedAmountCollapsed((v) => !v)} aria-label={reportedAmountCollapsed ? "Expand" : "Collapse"}>
                            {reportedAmountCollapsed ? "▸" : "▾"}
                        </button>
                    </h2>

                    {!reportedAmountCollapsed && (
                        <>
                            <div className="ccn-grid">
                                <div className="ccn-field">
                                    <label>Total Amount</label>
                                    <Input type="number" value={form.totalAmount} onChange={(e) => setField("totalAmount", parseFloat(e.target.value) || 0)} step="0.01" style={{ fontWeight: 'bold', color: '#3b82f6', fontSize: '1.1em' }} />
                                </div>
                                <div className="ccn-field">
                                    <label>Adjusted Amount</label>
                                    <Input type="number" value={form.adjustedAmount} onChange={(e) => setField("adjustedAmount", parseFloat(e.target.value) || 0)} step="0.01" style={{ fontWeight: 'bold', color: '#10b981' }} />
                                </div>
                                <div className="ccn-field">
                                    <label>Our Share (%)</label>
                                    <Input type="number" value={form.ourShare} onChange={set("ourShare")} />
                                </div>

                                <div className="ccn-divider-cell" />

                                <div className="ccn-field">
                                    <label>Fac Recovery</label>
                                    <Input type="number" value={form.facRecovery} onChange={(e) => setField("facRecovery", parseFloat(e.target.value) || 0)} step="0.01" />
                                </div>
                                <div className="ccn-field">
                                    <label>Treaty Recovery</label>
                                    <Input type="number" value={form.treatyRecovery} onChange={(e) => setField("treatyRecovery", parseFloat(e.target.value) || 0)} step="0.01" />
                                </div>

                                <div className="ccn-divider-cell" />

                                <div className="ccn-field">
                                    <label>Engineer Deductions</label>
                                    <Input type="number" value={form.engineerDeductions} onChange={(e) => setField("engineerDeductions", parseFloat(e.target.value) || 0)} step="0.01" />
                                </div>
                                <div className="ccn-field">
                                    <label>Insured Contribution</label>
                                    <Input type="number" value={form.insuredContribution} onChange={(e) => setField("insuredContribution", parseFloat(e.target.value) || 0)} step="0.01" />
                                </div>
                                <div className="ccn-field">
                                    <label>Policy Excess</label>
                                    <Input type="number" value={form.policyExcess} onChange={(e) => setField("policyExcess", parseFloat(e.target.value) || 0)} step="0.01" />
                                </div>
                                <div className="ccn-field">
                                    <label>Less Salvage</label>
                                    <Input type="number" value={form.lessSalvage} onChange={(e) => setField("lessSalvage", parseFloat(e.target.value) || 0)} step="0.01" />
                                </div>
                                <div className="ccn-field">
                                    <label>Coin Deduction</label>
                                    <Input type="number" value={form.coinDeduction} onChange={(e) => setField("coinDeduction", parseFloat(e.target.value) || 0)} step="0.01" />
                                </div>
                                <div className="ccn-field">
                                    <label>Other Deductions</label>
                                    <Input type="number" value={form.otherDeductions} onChange={(e) => setField("otherDeductions", parseFloat(e.target.value) || 0)} step="0.01" />
                                </div>

                                <div className="ccn-divider-cell" />

                                {/* Claim Amount */}
                                <div className="ccn-field flex flex-col items-center justify-center text-center w-full col-span-full ccn-col-span-4" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gridColumn: '1 / -1', margin: '1rem 0' }}>
                                    <label className="text-center w-full" style={{ marginBottom: '8px', fontWeight: 'bold' }}>
                                        Claim Amount
                                    </label>
                                    <Input
                                        disabled={true}
                                        readOnly={true}
                                        type="number"
                                        value={form.claimAmount}
                                        placeholder="0.00"
                                        className="ccn-number disabled-input bg-gray-100 cursor-not-allowed text-center max-w-[200px]"
                                        style={{ maxWidth: '200px', textAlign: 'center', backgroundColor: '#f3f4f6', cursor: 'not-allowed', alignSelf: 'center' }}
                                    />
                                    <div className="text-xs text-gray-500 mt-1 italic text-center" style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '4px', fontStyle: 'italic' }}>
                                        (Calculated dynamically)
                                    </div>
                                </div>
                            </div>

                            {/* Section action row */}
                            <div className="ce-reported-actions justify-end flex w-full mt-4" style={{ display: 'flex', justifyContent: 'flex-end', width: '100%', marginTop: '1rem', padding: '0.5rem 1rem' }}>
                                <Button
                                    type="button"
                                    className="bg-indigo-600 hover:bg-indigo-700 text-white min-w-[120px]"
                                    disabled={calculating}
                                    onClick={handleCalculatePayment}
                                    style={{ backgroundColor: '#4f46e5', color: 'white', minWidth: '120px' }}
                                >
                                    {calculating ? (
                                        <div className="flex items-center space-x-2" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" style={{ width: '1rem', height: '1rem', border: '2px solid white', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
                                            <span>Calculating...</span>
                                        </div>
                                    ) : (
                                        "Apply"
                                    )}
                                </Button>
                            </div>
                        </>
                    )}
                </section>

                {/* ── Section 7: Additional Info ────────────────────────────── */}
                <section className="ccn-section">
                    <h2 className="ccn-section-title">
                        Additional Info
                        <button type="button" className="ccn-collapse-btn" onClick={() => setAdditionalInfoCollapsed(!additionalInfoCollapsed)}>
                            {additionalInfoCollapsed ? "▸" : "▾"}
                        </button>
                    </h2>
                    {!additionalInfoCollapsed && (
                        <div className="ccn-grid">
                            <div className="ccn-field ccn-col-span-4">
                                <label>Dept Recommendation</label>
                                <textarea
                                    className="ccn-textarea"
                                    value={form.deptRecommendation || ""}
                                    onChange={(e) => setForm((prev) => ({ ...prev, deptRecommendation: e.target.value }))}
                                    placeholder="Recommendation details…"
                                    rows={3}
                                />
                            </div>
                        </div>
                    )}
                </section>
            </fieldset>


            {/* ── Actions */}
            <div className="ce-form-actions" style={{ marginTop: '2rem', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>

                {claimPaidID ? (
                    <>
                        {!isEditing && (
                            <Button type="button" variant="outline" onClick={() => setIsEditing(true)}>Edit Details</Button>
                        )}
                        {isEditing && (
                            <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white" disabled={loadingPayments}>
                                {loadingPayments ? "Saving..." : "Save Updates"}
                            </Button>
                        )}
                    </>
                ) : (
                    <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white" disabled={loadingPayments}>
                        {loadingPayments ? "Processing..." : "Process Payment"}
                    </Button>
                )}
            </div>
        </form >
    );
};

export default ClaimPaymentForm;
