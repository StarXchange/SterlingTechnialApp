//@ts-nocheck
//@ts-nocheck
// @ts-nocheck
import React, { useState, useEffect } from "react";
import Select, { SingleValue } from "react-select";
import { useSelector, useDispatch } from "react-redux";
import { useParams, useLocation, useOutletContext } from "react-router-dom";
import {
    ChevronDown,
    ChevronRight,
    Save,
    Loader2,
    Eye,
    Edit,
    Trash2,
    FileText,
    User,
    Calendar,
    DollarSign,
    Building,
    Briefcase,
    CreditCard,
    Info,
    Clock,
    BriefcaseIcon,
    Users,
    Plus,
    Calculator
} from "lucide-react";
import type { RootState, AppDispatch } from "../../../features/store";
import {
    fetchDebitNotes,
    createDebitNote,
    getDebitNoteMapping,
    fetchPolicyCalculations,
    getCoinsuranceDistribution,
    deleteDebitNote,
    fetchDebitNoteById,
    updateDebitNote,
    getPolBizType,
    recalculateDebitNote,
    calculateCoinsurance
} from "../../../features/reducers/underwriteReducers/underwritingSlice";
import { getAllBranches } from "../../../features/reducers/companyReducers/branchSlice";
import { getAllAgents } from "../../../features/reducers/csuReducers/agentSlice";
import { fetchMktStaffs, selectMarketingStaff } from "../../../features/reducers/companyReducers/marketingStaffSlice";
import { toast } from "@/components/ui/use-toast";
import Input from "@/components/ui/Input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/new-button";
import { Checkbox } from "@/components/ui/checkbox";
import "./DebitNote.css";
import { useAppSelector } from "../../../hooks/use-apps";

// --- CONFIGURATION ---
export const MAX_PROPORTION_LIMIT = 100; // Change this value to update the total proportion limit

// Interface based on User Payload
interface CoinsuranceDistribution {
    partyID: string;
    partyName: string;
    propRate: number;
    propValue: number;
    propPremium: number;
    commRate: number;
    commValue: number;
    orcRate: number;
    orcValue: number;
    vatRate: number;
    vatValue: number;
    netPremium: number;
    isLead: boolean;
}

interface MarketingDistribution {
    mktUnitID: string;
    mktUnitName: string;
    busProp: number;
    sumInsured: number;
    grossPremium: number;
    commission: number;
    netPremium: number;
}

interface DebitNoteState {
    dncnNo?: string;
    policyNo: string;
    detailID: string;
    billingDate: string;
    paymentType: string;
    creditRefNo: string;
    creditStartDate: string;
    branchID: string;
    bizSource: string;
    partyID: string;
    mktStaffID: string;
    mktUnitID: string;
    insuredID: string; // Readonly usually
    useOptionalInsured: boolean;
    insuredName: string; // Readonly usually
    startDate: string;
    endDate: string;
    sumInsured: number;
    grossPremium: number;
    totalRiskSumInsured: number;
    totalRiskPremium: number;
    commissionRate: number;
    commissionAmount: number;
    vatRate: number;
    vatAmount: number;
    businessProportion: number;
    orcRate: number;
    orcAmount: number;
    netPremium: number;
    narration: string;
    exchangeRate: number;
    currency: string;
    foreignSumInsured: number;
    foreignPremium: number;
    bankID: string;
    sourceType: string;
    totalTrackingCost: number;
    ncdfLevyRate: number;
    ncdfLevyAmount: number;
    naicomLevyRate: number;
    naicomLevyAmount: number;
    coinsuranceDistribution: CoinsuranceDistribution[];
    marketingDistribution: MarketingDistribution[];
}

const DebitNote = () => {
    const { policyNo } = useParams<{ policyNo: string }>();
    const location = useLocation();
    const dispatch = useDispatch<AppDispatch>();
    const { debitNotes, calculationHistory, loading: storeLoading, businessType: businessTypeOptions, currentPolicy } = useSelector((state: RootState) => state.underwritings);

    // Fetch Select Options
    const { branches } = useSelector((state: RootState) => state.branches);
    const { agents } = useSelector((state: RootState) => state.parties);
    const { mktStaffs } = useAppSelector(selectMarketingStaff); // Need to fetch

    // View State
    const [viewMode, setViewMode] = useState<'list' | 'add' | 'edit' | 'view'>(() => {
        return location.state?.detailID ? 'add' : 'list';
    });
    const [selectedNote, setSelectedNote] = useState<any>(null);
    const [localLoading, setLocalLoading] = useState(false);
    const [NAICOMLevy, setNAICOMLevy] = useState(false);
    const [listLoading, setListLoading] = useState(false);

    // Get context from PolicyLayout
    const { isReadOnly } = useOutletContext<{ isReadOnly: boolean }>() || { isReadOnly: false };

    // Form State
    const [formData, setFormData] = useState<DebitNoteState>({
        policyNo: "",
        detailID: "",
        billingDate: new Date().toISOString(),
        paymentType: "",
        creditRefNo: "",
        creditStartDate: new Date().toISOString(),
        branchID: "",
        bizSource: "DIRECT",
        partyID: "",
        mktStaffID: "",
        mktUnitID: "",
        insuredID: "",
        useOptionalInsured: false,
        insuredName: "",
        startDate: new Date().toISOString(),
        endDate: new Date().toISOString(),
        sumInsured: 0,
        grossPremium: 0,
        totalRiskSumInsured: 0,
        totalRiskPremium: 0,
        commissionRate: 0,
        commissionAmount: 0,
        vatRate: 0,
        vatAmount: 0,
        businessProportion: 100,
        orcRate: 0,
        orcAmount: 0,
        netPremium: 0,
        narration: "",
        exchangeRate: 1,
        currency: "NGN",
        foreignSumInsured: 0,
        foreignPremium: 0,
        bankID: "",
        sourceType: "DIRECT",
        totalTrackingCost: 0,
        ncdfLevyRate: 0,
        ncdfLevyAmount: 0,
        naicomLevyRate: 0,
        naicomLevyAmount: 0,
        coinsuranceDistribution: [],
        marketingDistribution: []
    });

    const [expandedSections, setExpandedSections] = useState({
        reference: true,
        details: true,
        premium: true,
        coinsurance: false,
        marketing: false
    });

    // Fetch Reference Data on Mount
    useEffect(() => {
        const UNDERWRITING_API = "https://gibsucrapi.newgibsonline.com/api";
        dispatch(getAllBranches({ baseUrl: UNDERWRITING_API }));
        dispatch(getAllAgents({ pageNumber: 1, pageSize: 100, baseUrl: UNDERWRITING_API }));
        dispatch(fetchMktStaffs({ baseUrl: UNDERWRITING_API }));
        dispatch(getPolBizType() as any);
    }, [dispatch]);

    // Fetch List
    useEffect(() => {
        if (viewMode === 'list' && policyNo) {
            setListLoading(true);
            dispatch(fetchDebitNotes(policyNo)).finally(() => {
                setListLoading(false);
            });
        }
    }, [viewMode, policyNo, dispatch]);

    // Handle Auto-Fill when switching to 'add'
    useEffect(() => {
        if (viewMode === 'add' && policyNo) {
            const loadAutoFill = async () => {
                setLocalLoading(true);
                try {
                    const stateDetailId = location.state?.detailID;
                    let calcId = stateDetailId || null;

                    if (!calcId) {
                        if (calculationHistory && calculationHistory.length > 0) {
                            calcId = calculationHistory[0].detailID || calculationHistory[0].policyDetailId;
                        } else {
                            const calcs = await dispatch(fetchPolicyCalculations(policyNo)).unwrap();
                            if (calcs && calcs.length > 0) {
                                calcId = calcs[0].detailID || calcs[0].policyDetailId;
                            }
                        }
                    }

                    if (calcId) {
                        const mapping = await dispatch(getDebitNoteMapping({ policyNo, detailID: calcId })).unwrap();
                        console.log("Debit Note Mapping (Auto-fill):", mapping);

                        if (mapping) {
                            // Fetch Coinsurance Distribution
                            let coinsuranceData: CoinsuranceDistribution[] = [];
                            try {
                                const coinsDist = await dispatch(getCoinsuranceDistribution(policyNo)).unwrap();
                                if (Array.isArray(coinsDist)) {
                                    coinsuranceData = coinsDist.map((item: any) => ({
                                        partyID: item.leaderID || "",
                                        partyName: item.leader || item.tag || "",
                                        propRate: Number(item.retProp) || 0,
                                        propValue: Number(item.retValue) || 0,
                                        propPremium: Number(item.retPremium) || 0,
                                        commRate: Number(item.commRate) || 0,
                                        commValue: Number(item.commValue) || 0,
                                        orcRate: Number(item.orcRate) || 0,
                                        orcValue: Number(item.orcValue) || 0,
                                        vatRate: Number(item.vatRate) || 0,
                                        vatValue: Number(item.vatValue) || 0,
                                        netPremium: Number(item.netPremium) || 0,
                                        isLead: false
                                    }));
                                }
                            } catch (err) {
                                console.warn("Failed to fetch coinsurance distribution", err);
                            }

                            setFormData(prev => ({
                                ...prev,
                                policyNo: (mapping.policyNo || policyNo || "").toString(),
                                detailID: (mapping.detailID || calcId || "").toString(),

                                // IDs & Reference
                                branchID: (mapping.branchID || mapping.branch || prev.branchID || "").toString(),
                                partyID: (mapping.partyID || mapping.party || prev.partyID || "").toString(),
                                mktStaffID: (mapping.mktStaffID || mapping.mktStaff || prev.mktStaffID || "").toString(),
                                insuredID: (mapping.insuredID || prev.insuredID || "").toString(),
                                insuredName: mapping.insuredName || prev.insuredName || "",
                                bizSource: mapping.bizSource || currentPolicy?.bizSource || prev.bizSource || "DIRECT",
                                sourceType: mapping.sourceType || mapping.businessType || currentPolicy?.sourceType || currentPolicy?.businessType || prev.sourceType || "",

                                // Dates
                                startDate: mapping.startDate ? new Date(mapping.startDate).toISOString() : prev.startDate,
                                endDate: mapping.endDate ? new Date(mapping.endDate).toISOString() : prev.endDate,
                                billingDate: new Date().toISOString(),
                                creditStartDate: new Date().toISOString(),

                                // Financials (READ ONLY FROM MAPPING)
                                sumInsured: Number(mapping.sumInsured) || prev.sumInsured,
                                grossPremium: Number(mapping.grossPremium) || prev.grossPremium,
                                totalRiskSumInsured: Number(mapping.totalRiskValue) || Number(mapping.sumInsured) || prev.totalRiskSumInsured,
                                totalRiskPremium: Number(mapping.totalPremium) || Number(mapping.grossPremium) || prev.totalRiskPremium,

                                // Rates (Generally fixed for DN unless overridden)
                                businessProportion: Number(mapping.proportionRate) || prev.businessProportion,
                                netPremium: Number(mapping.totalPremium) || Number(mapping.grossPremium) || prev.netPremium,
                                commissionRate: Number(mapping.partyRate) || 0,
                                commissionAmount: Number(mapping.commission) || 0,
                                vatRate: Number(mapping.vatRate) || 0,
                                vatAmount: Number(mapping.vatAmount) || 0,
                                ncdfLevyAmount: Number(mapping.ncdfLevyAmount) || 0,
                                naicomLevyAmount: Number(mapping.naicomLevyAmount) || 0,

                                // Currency
                                currency: mapping.exCurrency || prev.currency,
                                exchangeRate: Number(mapping.exRate) || prev.exchangeRate,

                                narration: mapping.remarks || prev.narration || `Being debit note for ${policyNo}`,

                                // Distributions
                                coinsuranceDistribution: coinsuranceData.length > 0 ? coinsuranceData : (mapping.coinsuranceDistribution || []),
                                marketingDistribution: mapping.marketingDistribution || []
                            }));
                            toast({ description: "Form auto-filled from calculation.", variant: "default" });
                        }
                    }
                } catch (error) {
                    console.error("Auto-fill error", error);
                } finally {
                    setLocalLoading(false);
                }
            };
            loadAutoFill();
        }
    }, [viewMode, policyNo, dispatch, calculationHistory, location]);

    const toggleSection = (section: keyof typeof expandedSections) => {
        setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'number' ? parseFloat(value) || 0 : value
        }));
    };

    const handleValueChange = (name: string, value: string) => {
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSave = async () => {
        if (!policyNo) {
            toast({ description: "Policy Number is missing.", variant: "destructive" });
            return;
        }

        setLocalLoading(true);
        try {
            // 1. Recalculate first to ensure amounts are correct
            const recalcPayload = {
                policyNo: formData.policyNo,
                trackID: Math.floor(1000 + Math.random() * 9000),
                bizSource: formData.bizSource,
                totalRiskPremium: formData.totalRiskPremium,
                grossPremium: formData.grossPremium,
                totalRiskSumInsured: formData.totalRiskSumInsured,
                commissionRate: formData.commissionRate,
                vatRate: formData.vatRate,
                ncdfLevyRate: formData.ncdfLevyRate,
                naicomLevyRate: formData.naicomLevyRate,
                orcRate: formData.orcRate
            };

            const recalcResult = await dispatch(recalculateDebitNote(recalcPayload)).unwrap();

            if (!recalcResult) {
                throw new Error("Recalculation failed - cannot save.");
            }

            // 2. Prepare final payload with recalculated values
            const payload = {
                ...formData,
                billingDate: new Date(formData.billingDate).toISOString(),
                creditStartDate: new Date(formData.creditStartDate).toISOString(),
                startDate: new Date(formData.startDate).toISOString(),
                endDate: new Date(formData.endDate).toISOString(),
                // Use recalculated values
                commissionAmount: recalcResult.commissionAmount ?? formData.commissionAmount,
                vatAmount: recalcResult.vatAmount ?? formData.vatAmount,
                netPremium: recalcResult.netPremium ?? formData.netPremium,
                ncdfLevyAmount: recalcResult.ncdfLevyValue ?? formData.ncdfLevyAmount,
                naicomLevyAmount: recalcResult.naicomLevyValue ?? formData.naicomLevyAmount,
                orcAmount: recalcResult.orcAmount ?? formData.orcAmount
            };

            console.log("Debit Note Payload:", payload);

            if (formData.dncnNo) {
                // Update
                await dispatch(updateDebitNote({ dncnNo: formData.dncnNo, noteData: payload })).unwrap();
                toast({ description: "Debit Note updated successfully.", variant: "default" });
            } else {
                // Create
                await dispatch(createDebitNote(payload)).unwrap();
                toast({ description: "Debit Note saved successfully.", variant: "default" });
            }

            setViewMode('list');
            dispatch(fetchDebitNotes(policyNo)); // Refresh list
        } catch (error) {
            console.error("Save error", error);
            toast({ description: "Failed to save Debit Note.", variant: "destructive" });
        } finally {
            setLocalLoading(false);
        }
    };

    const handleRecalculate = async () => {
        if (!formData.policyNo) {
            toast({ description: "Policy No is required for recalculation.", variant: "destructive" });
            return;
        }

        setLocalLoading(true);
        try {
            const payload = {
                policyNo: formData.policyNo,
                trackID: Math.floor(1000 + Math.random() * 9000), // Random 4-digit number
                bizSource: formData.bizSource,
                totalRiskPremium: formData.totalRiskPremium,
                grossPremium: formData.grossPremium,
                totalRiskSumInsured: formData.totalRiskSumInsured,
                commissionRate: formData.commissionRate,
                vatRate: formData.vatRate,
                ncdfLevyRate: formData.ncdfLevyRate,
                naicomLevyRate: formData.naicomLevyRate,
                orcRate: formData.orcRate
            };

            console.log("Recalculate Payload:", payload);

            const result = await dispatch(recalculateDebitNote(payload)).unwrap();

            if (result) {
                setFormData(prev => ({
                    ...prev,
                    commissionAmount: result.commissionAmount ?? prev.commissionAmount,
                    vatAmount: result.vatAmount ?? prev.vatAmount,
                    netPremium: result.netPremium ?? prev.netPremium,
                    ncdfLevyAmount: result.ncdfLevyValue ?? prev.ncdfLevyAmount,
                    naicomLevyAmount: result.naicomLevyValue ?? prev.naicomLevyAmount,
                    orcAmount: result.orcAmount ?? prev.orcAmount
                }));
                toast({ description: "Debit Note recalculated successfully.", variant: "default" });
            }
        } catch (error) {
            console.error("Recalculate error", error);
            toast({ description: "Failed to recalculate.", variant: "destructive" });
        } finally {
            setLocalLoading(false);
        }
    };

    // Coinsurance Distribution Handlers
    const handleAddCoinsuranceRow = () => {
        const currentTotal = (formData.businessProportion || 0) + formData.coinsuranceDistribution.reduce((sum, item) => sum + (item.propRate || 0), 0);
        const remaining = MAX_PROPORTION_LIMIT - currentTotal;

        if (remaining <= 0) {
            toast({ description: `Total proportion is already ${MAX_PROPORTION_LIMIT}%. Cannot add more rows.`, variant: "destructive" });
            return;
        }

        setFormData(prev => ({
            ...prev,
            coinsuranceDistribution: [
                ...prev.coinsuranceDistribution,
                {
                    partyID: "",
                    partyName: "",
                    propRate: remaining, // Auto-fill remaining
                    propValue: prev.sumInsured || 0,
                    propPremium: prev.grossPremium || 0,
                    commRate: prev.commissionRate || 0,
                    commValue: prev.commissionAmount || 0,
                    orcRate: prev.orcRate || 0,
                    orcValue: prev.orcAmount || 0,
                    vatRate: prev.vatRate || 0,
                    vatValue: prev.vatAmount || 0,
                    netPremium: prev.netPremium || 0,
                    isLead: false
                }
            ]
        }));
    };

    const handleCoinsuranceChange = (index: number, field: string, value: any) => {
        if (field === 'propRate') {
            const numValue = parseFloat(value) || 0;
            const otherRowsTotal = formData.coinsuranceDistribution.reduce((sum, item, i) => i === index ? sum : sum + (item.propRate || 0), 0);
            const totalWithNewValue = (formData.businessProportion || 0) + otherRowsTotal + numValue;

            if (totalWithNewValue > MAX_PROPORTION_LIMIT) {
                toast({ description: `Total proportion cannot exceed ${MAX_PROPORTION_LIMIT}%. Max allowed: ${MAX_PROPORTION_LIMIT - ((formData.businessProportion || 0) + otherRowsTotal)}%`, variant: "destructive" });
                return; // Reject change
            }
        }

        setFormData(prev => {
            const updated = [...prev.coinsuranceDistribution];
            updated[index] = { ...updated[index], [field]: value };
            return { ...prev, coinsuranceDistribution: updated };
        });
    };

    const handleDeleteCoinsuranceRow = (index: number) => {
        setFormData(prev => ({
            ...prev,
            coinsuranceDistribution: prev.coinsuranceDistribution.filter((_, i) => i !== index)
        }));
    };
    // ... (rest of function) ...


    const handleCalculateAllCoinsurance = async () => {
        if (!formData.policyNo) {
            toast({ description: "Policy No is required.", variant: "destructive" });
            return;
        }

        setLocalLoading(true);
        try {
            const payload = {
                bizSource: formData.bizSource,
                trackID: Math.floor(1000 + Math.random() * 9000),
                totalRiskSumInsured: formData.totalRiskSumInsured,
                totalRiskPremium: formData.totalRiskPremium,
                grossSumInsured: formData.sumInsured,
                grossPremium: formData.grossPremium,
                headerCommRate: formData.commissionRate,
                leaderBusProp: formData.businessProportion,
                companyAbrev: "GIBS", // Default placeholder
                participants: formData.coinsuranceDistribution.map(item => ({
                    partyCode: item.partyID,
                    partyName: item.partyName,
                    busPropRate: item.propRate,
                    orcRate: item.orcRate || 0,
                    vatRate: item.vatRate || 0,
                    commRate: item.commRate || 0,
                    isLead: item.isLead || false
                }))
            };

            console.log("Coinsurance Payload:", payload);
            const result = await dispatch(calculateCoinsurance(payload)).unwrap();

            if (result && Array.isArray(result.participants)) {
                setFormData(prev => ({
                    ...prev,
                    coinsuranceDistribution: result.participants.map((p: any, i: number) => ({
                        // Preserve ID/Name from state if possible, or use response
                        partyID: p.partyCode || prev.coinsuranceDistribution[i]?.partyID,
                        partyName: p.partyName || prev.coinsuranceDistribution[i]?.partyName,
                        propRate: p.busPropRate,
                        // Map response fields based on provided JSON
                        propValue: p.propSumInsured || p.riskSumInsured || p.propValue || 0,
                        propPremium: p.propPremium || p.riskPremium || 0,
                        commRate: p.commRate || p.commissionRate || 0,
                        commValue: p.commAmount || p.commission || p.commValue || 0,
                        orcRate: p.orcRate || 0,
                        orcValue: p.orcAmount || p.orcValue || 0,
                        vatRate: p.vatRate || 0,
                        vatValue: p.vatAmount || p.vatValue || 0,
                        netPremium: p.netPremium || 0,
                        isLead: p.isLead
                    }))
                }));
                toast({ description: "All coinsurance rows calculated.", variant: "default" });
            }
        } catch (error) {
            console.error("Calculate All error", error);
            toast({ description: "Failed to calculate coinsurance.", variant: "destructive" });
        } finally {
            setLocalLoading(false);
        }
    };

    const handleApplyCoinsuranceCalculation = async (index: number) => {
        const item = formData.coinsuranceDistribution[index];

        if (!formData.policyNo) {
            toast({ description: "Policy No is required.", variant: "destructive" });
            return;
        }

        setLocalLoading(true);
        try {
            // Construct payload for just this row
            const payload = {
                bizSource: formData.bizSource,
                trackID: Math.floor(1000 + Math.random() * 9000),
                totalRiskSumInsured: formData.totalRiskSumInsured,
                totalRiskPremium: formData.totalRiskPremium,
                grossSumInsured: formData.sumInsured,
                grossPremium: formData.grossPremium,
                headerCommRate: formData.commissionRate,
                leaderBusProp: formData.businessProportion,
                companyAbrev: "GIBS",
                participants: [{
                    partyCode: item.partyID,
                    partyName: item.partyName,
                    busPropRate: item.propRate,
                    orcRate: item.orcRate || 0,
                    vatRate: item.vatRate || 0,
                    commRate: item.commRate || 0,
                    isLead: item.isLead || false
                }]
            };

            const result = await dispatch(calculateCoinsurance(payload)).unwrap();

            if (result && Array.isArray(result.participants) && result.participants.length > 0) {
                const p = result.participants[0];
                // Update specific row
                setFormData(prev => {
                    const updated = [...prev.coinsuranceDistribution];
                    updated[index] = {
                        ...updated[index],
                        propValue: p.riskSumInsured || p.propValue || 0,
                        propPremium: p.riskPremium || p.propPremium || 0,
                        commValue: p.commission || p.commValue || 0,
                        vatValue: p.vatAmount || p.vatValue || 0,
                        orcValue: p.orcAmount || p.orcValue || 0,
                        netPremium: p.netPremium || 0
                    };
                    return { ...prev, coinsuranceDistribution: updated };
                });
                toast({ description: `Row ${index + 1} calculated successfully.`, variant: "default" });
            }
        } catch (error) {
            console.error("Coinsurance calculation error", error);
            toast({ description: "Failed to calculate values.", variant: "destructive" });
        } finally {
            setLocalLoading(false);
        }
    };

    // Fetch full note details for viewing
    const handleViewNote = async (dncnNo: string) => {
        setListLoading(true);
        try {
            const note = await dispatch(fetchDebitNoteById(dncnNo)).unwrap();
            setSelectedNote(note);
            setViewMode('view');
        } catch (error) {
            console.error("Failed to fetch debit note details", error);
            toast({ description: "Failed to load debit note details.", variant: "destructive" });
        } finally {
            setListLoading(false);
        }
    };

    // --- Options Mappers ---
    const branchOptions = branches.map((b: any) => ({ value: b.branchID, label: b.description || b.branchName }));
    const agentOptions = agents.map((a: any) => ({ value: a.partyID, label: (a.party || "").trim() }));
    const mktStaffOptions = mktStaffs.map((m: any) => ({ value: m.mktStaffID, label: m.staffName || `${m.surname} ${m.firstname}` }));
    console.log("agents", agentOptions);
    const paymentOptions = [
        { value: "DIRECT CASH", label: "Direct Cash" },
        { value: "DIRECT CHEQUE", label: "Direct Cheque" },
        { value: "CREDIT NOTE", label: "Credit Note" },
        { value: "CREDIT ADVISE", label: "Credit Advise" },
        { value: "TRANSFER", label: "TRANSFER" }
    ];
    const sourceOptions = [
        { value: "DIRECT", label: "DIRECT" },
        { value: "BROKER", label: "BROKER" },
        { value: "AGENT", label: "AGENT" }
    ];
    const currencyOptions = [
        { value: "NGN", label: "NGN" },
        { value: "USD", label: "USD" },
        { value: "GBP", label: "GBP" },
        { value: "EUR", label: "EUR" }
    ];

    if (viewMode === 'list') {
        return (
            <div className="debit-note-container">
                <div className="debit-note-header">
                    <h1>Debit Notes</h1>
                </div>
                <div className="debit-note-list-content relative">
                    {listLoading && (
                        <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-10 flex items-center justify-center">
                            <div className="flex flex-col items-center gap-3">
                                <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
                                <p className="text-sm font-medium text-gray-600">Loading debit notes...</p>
                            </div>
                        </div>
                    )}
                    {(!debitNotes || debitNotes.length === 0) ? (
                        <div className="flex flex-col items-center justify-center py-16 text-center">
                            <div className="h-16 w-16 bg-gray-100 rounded-full flex items-center justify-center mb-4 text-gray-400">
                                <Save className="h-8 w-8" />
                            </div>
                            <h3 className="text-lg font-semibold text-gray-900">No Debit Notes Found</h3>
                            <p className="text-gray-500 max-w-sm mt-2">Create a new debit note to get started with this policy.</p>

                        </div>
                    ) : (
                        <table className="dn-table">
                            <thead>
                                <tr>
                                    <th>Ref No</th>
                                    <th>Insured Name</th>
                                    <th>Billing Date</th>
                                    <th>Biz Source</th>
                                    <th>Gross Premium</th>
                                    <th>Status</th>
                                    <th>Submitted On</th>
                                    <th className="text-center">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {debitNotes.map((note: any, idx) => (
                                    <tr key={idx}>
                                        <td className="font-medium">{note.dncnNo || '-'}</td>
                                        <td>{note.insuredName}</td>
                                        <td>{note.billingDate ? new Date(note.billingDate).toLocaleDateString() : '-'}</td>
                                        <td>{note.bizSource}</td>
                                        <td className="font-semibold">{new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" }).format(note.grossPremium)}</td>
                                        <td>
                                            <span className={`status-badge ${note.approvalStatus === 'Approved' ? 'approved' : 'pending'}`}>
                                                {note.approvalStatus || 'Pending'}
                                            </span>
                                        </td>
                                        <td className="text-gray-500 text-sm">{note.submittedOn ? new Date(note.submittedOn).toLocaleString() : '-'}</td>
                                        <td className="text-center">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleViewNote(note.dncnNo)}
                                            >
                                                <Eye className="w-4 h-4" />
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        );
    }

    // View Mode - Readonly display
    if (viewMode === 'view' && selectedNote) {
        const formatCurrency = (amount: any) => {
            return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" }).format(Number(amount) || 0);
        };

        return (
            <div className="debit-note-container">
                <div className="debit-note-header">
                    <h1>Debit Note: {selectedNote.dncnNo}</h1>
                    <div className="header-actions">
                        <Button variant="outline" onClick={() => setViewMode('list')} className="mr-2">
                            Back to List
                        </Button>
                        {!isReadOnly && (
                            <>
                                <Button
                                    variant="outline"
                                    onClick={() => {
                                        setFormData({
                                            dncnNo: selectedNote.dncnNo,
                                            policyNo: selectedNote.policyNo || "",
                                            detailID: selectedNote.detailID || "",
                                            billingDate: selectedNote.billingDate || new Date().toISOString(),
                                            paymentType: selectedNote.paymentType || "",
                                            creditRefNo: selectedNote.chequeNo || "",
                                            creditStartDate: selectedNote.crRefDate || new Date().toISOString(),
                                            branchID: selectedNote.branchID || "",
                                            bizSource: selectedNote.bizSource || "",
                                            partyID: selectedNote.partyID || "",
                                            mktStaffID: selectedNote.mktStaffID || "",
                                            mktUnitID: selectedNote.mktUnitID || "",
                                            insuredID: selectedNote.insuredID || "",
                                            useOptionalInsured: selectedNote.isOptionalInsured || false,
                                            insuredName: selectedNote.insuredName || "",
                                            startDate: selectedNote.startDate || new Date().toISOString(),
                                            endDate: selectedNote.endDate || new Date().toISOString(),
                                            sumInsured: selectedNote.sumInsured || 0,
                                            grossPremium: selectedNote.grossPremium || 0,
                                            totalRiskSumInsured: selectedNote.totalRiskValue || 0,
                                            totalRiskPremium: selectedNote.totalPremium || 0,
                                            commissionRate: selectedNote.partyRate || 0,
                                            commissionAmount: selectedNote.commission || 0,
                                            vatRate: selectedNote.vatRate || 0,
                                            vatAmount: selectedNote.vatAmount || 0,
                                            businessProportion: selectedNote.propRate || 100,
                                            orcRate: 0,
                                            orcAmount: 0,
                                            netPremium: selectedNote.netAmount || 0,
                                            narration: selectedNote.narration || "",
                                            exchangeRate: selectedNote.exRate || 1,
                                            currency: selectedNote.exCurrency || "NGN",
                                            foreignSumInsured: selectedNote.sumInsuredFrgn || 0,
                                            foreignPremium: selectedNote.grossPremiumFrgn || 0,
                                            bankID: "",
                                            sourceType: selectedNote.sourceType || "",
                                            totalTrackingCost: selectedNote.trackingCost || 0,
                                            ncdfLevyRate: selectedNote.ncdfLevyRate || 0,
                                            ncdfLevyAmount: selectedNote.ncdfLevyAmount || 0,
                                            naicomLevyRate: selectedNote.naicomLevyRate || 0,
                                            naicomLevyAmount: selectedNote.naicomLevyAmount || 0,
                                            coinsuranceDistribution: selectedNote.coinsuranceDistribution || [],
                                            marketingDistribution: selectedNote.marketingDistribution || []
                                        });
                                        setViewMode('edit');
                                    }}
                                    className="mr-2"
                                >
                                    <Edit className="w-4 h-4 mr-2" />
                                    Edit
                                </Button>
                                <Button
                                    variant="destructive"
                                    onClick={async () => {
                                        if (window.confirm(`Are you sure you want to delete debit note ${selectedNote.dncnNo}?`)) {
                                            try {
                                                await dispatch(deleteDebitNote(selectedNote.dncnNo)).unwrap();
                                                toast({ description: "Debit note deleted successfully", variant: "default" });
                                                setViewMode('list');
                                                dispatch(fetchDebitNotes(policyNo!));
                                            } catch (error) {
                                                toast({ description: "Failed to delete debit note", variant: "destructive" });
                                            }
                                        }
                                    }}
                                >
                                    <Trash2 className="w-4 h-4 mr-2" />
                                    Delete
                                </Button>
                            </>
                        )}
                    </div>
                </div>

                <div className="debit-note-view">
                    {/* Reference Information */}
                    <div className="form-section readonly-section">
                        <h3><Info className="w-5 h-5 text-indigo-600" /> Reference Information</h3>
                        <div className="info-grid">
                            <div className="info-item">
                                <Label>Debit Note No</Label>
                                <Input value={selectedNote.dncnNo || '-'} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
                            </div>
                            <div className="info-item">
                                <Label>Legacy Ref No</Label>
                                <Input value={selectedNote.refDNCNNo || '-'} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
                            </div>
                            <div className="info-item">
                                <Label>Policy No</Label>
                                <Input value={selectedNote.policyNo || '-'} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
                            </div>
                            <div className="info-item">
                                <Label><Calendar className="w-3 h-3 inline mr-1" /> Billing Date</Label>
                                <Input value={selectedNote.billingDate ? new Date(selectedNote.billingDate).toLocaleDateString() : '-'} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
                            </div>
                            <div className="info-item">
                                <Label><CreditCard className="w-3 h-3 inline mr-1" /> Payment Type</Label>
                                <Input value={selectedNote.paymentType || '-'} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
                            </div>
                            <div className="info-item">
                                <Label>Cheque/Ref No</Label>
                                <Input value={selectedNote.chequeNo || '-'} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
                            </div>
                        </div>
                    </div>

                    {/* Policy Details */}
                    <div className="form-section readonly-section">
                        <h3><FileText className="w-5 h-5 text-indigo-600" /> Policy Details</h3>
                        <div className="info-grid">
                            <div className="info-item">
                                <Label><Building className="w-3 h-3 inline mr-1" /> Branch</Label>
                                <Input value={selectedNote.branchName || selectedNote.branchID || '-'} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
                            </div>
                            <div className="info-item">
                                <Label>Business Source</Label>
                                <Input value={selectedNote.bizSource || '-'} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
                            </div>
                            <div className="info-item">
                                <Label><Briefcase className="w-3 h-3 inline mr-1" /> Sub Risk</Label>
                                <Input value={selectedNote.subRisk || selectedNote.subRiskID || '-'} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
                            </div>
                            <div className="info-item">
                                <Label><User className="w-3 h-3 inline mr-1" /> Insured Name</Label>
                                <Input value={selectedNote.insuredName || '-'} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
                            </div>
                            <div className="info-item">
                                <Label><User className="w-3 h-3 inline mr-1" /> Agent/Broker</Label>
                                <Input value={selectedNote.party || selectedNote.partyID || '-'} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
                            </div>
                            <div className="info-item">
                                <Label><User className="w-3 h-3 inline mr-1" /> Marketing Staff</Label>
                                <Input value={selectedNote.mktStaff || selectedNote.mktStaffID || '-'} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
                            </div>
                            <div className="info-item">
                                <Label><Calendar className="w-3 h-3 inline mr-1" /> Start Date</Label>
                                <Input value={selectedNote.startDate ? new Date(selectedNote.startDate).toLocaleDateString() : '-'} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
                            </div>
                            <div className="info-item">
                                <Label><Calendar className="w-3 h-3 inline mr-1" /> End Date</Label>
                                <Input value={selectedNote.endDate ? new Date(selectedNote.endDate).toLocaleDateString() : '-'} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
                            </div>
                        </div>
                    </div>

                    {/* Premium Breakdown */}
                    <div className="form-section readonly-section">
                        <h3><DollarSign className="w-5 h-5 text-indigo-600" /> Premium Breakdown</h3>
                        <div className="info-grid">
                            <div className="info-item">
                                <Label>Sum Insured</Label>
                                <Input value={formatCurrency(selectedNote.sumInsured)} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9 font-semibold" />
                            </div>
                            <div className="info-item">
                                <Label>Gross Premium</Label>
                                <Input value={formatCurrency(selectedNote.grossPremium)} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9 font-semibold" />
                            </div>
                            <div className="info-item">
                                <Label>Commission Rate</Label>
                                <Input value={`${selectedNote.partyRate || 0}%`} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
                            </div>
                            <div className="info-item">
                                <Label>Commission Amount</Label>
                                <Input value={formatCurrency(selectedNote.commission)} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
                            </div>
                            <div className="info-item">
                                <Label>VAT Rate</Label>
                                <Input value={`${selectedNote.vatRate || 0}%`} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
                            </div>
                            <div className="info-item">
                                <Label>VAT Amount</Label>
                                <Input value={formatCurrency(selectedNote.vatAmount)} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
                            </div>
                            <div className="info-item">
                                <Label>NCDF Levy</Label>
                                <Input value={formatCurrency(selectedNote.ncdfLevyAmount)} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
                            </div>
                            <div className="info-item">
                                <Label>NAICOM Levy</Label>
                                <Input value={formatCurrency(selectedNote.naicomLevyAmount)} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
                            </div>
                            <div className="info-item">
                                <Label>Net Amount</Label>
                                <Input value={formatCurrency(selectedNote.netAmount)} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9 font-bold text-lg text-indigo-700" />
                            </div>
                        </div>
                    </div>

                    {/* Narration */}
                    {selectedNote.narration && (
                        <div className="form-section readonly-section">
                            <h3><FileText className="w-5 h-5 text-indigo-600" /> Narration</h3>
                            <div className="p-4 bg-gray-50 rounded-md border border-gray-200 text-sm text-gray-700">
                                {selectedNote.narration}
                            </div>
                        </div>
                    )}

                    {/* Submission Info */}
                    <div className="form-section readonly-section">
                        <h3><Clock className="w-5 h-5 text-indigo-600" /> Submission Information</h3>
                        <div className="info-grid">
                            <div className="info-item">
                                <Label>Submitted By</Label>
                                <Input value={selectedNote.submittedBy || '-'} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
                            </div>
                            <div className="info-item">
                                <Label>Submitted On</Label>
                                <Input value={selectedNote.submittedOn ? new Date(selectedNote.submittedOn).toLocaleString() : '-'} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
                            </div>
                            <div className="info-item">
                                <Label>Modified By</Label>
                                <Input value={selectedNote.modifiedBy || '-'} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
                            </div>
                            <div className="info-item">
                                <Label>Modified On</Label>
                                <Input value={selectedNote.modifiedOn ? new Date(selectedNote.modifiedOn).toLocaleString() : '-'} disabled className="bg-gray-50/50 border-gray-200 text-gray-700 h-9" />
                            </div>
                        </div>
                    </div>
                </div>
            </div >
        );
    }

    return (
        <div className="debit-note-container">
            <div className="debit-note-header">
                <h1>{viewMode === 'add' ? 'New Debit Note' : 'Edit Debit Note'}</h1>
                <div className="header-actions">
                    <Button variant="outline" onClick={() => setViewMode('list')} className="mr-2">Cancel</Button>
                    <Button onClick={handleSave} disabled={localLoading}>
                        {localLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                        Save Note
                    </Button>
                </div>
            </div>

            <div className="debit-note-form relative">
                {localLoading && (
                    <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-10 flex items-center justify-center rounded-lg">
                        <div className="flex flex-col items-center gap-3">
                            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
                            <p className="text-sm font-medium text-gray-600">Loading debit note data...</p>
                        </div>
                    </div>
                )}

                {/* 1. Reference Information */}
                <div className="form-section">
                    <div className="form-section-header" onClick={() => toggleSection('reference')}>
                        <h3>{expandedSections.reference ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />} Reference Information</h3>
                    </div>
                    {expandedSections.reference && (
                        <div className="form-grid">
                            <div className="form-field">
                                <Label>Billing Date</Label>
                                <Input type="date" name="billingDate" value={formData.billingDate.split("T")[0]} onChange={handleInputChange} />
                            </div>
                            <div className="form-field">
                                <Label>Payment Type</Label>
                                <Select
                                    options={paymentOptions}
                                    value={paymentOptions.find(p => p.value === formData.paymentType) || null}
                                    onChange={(opt: SingleValue<{ value: string; label: string }>) => handleValueChange("paymentType", opt?.value ?? "")}
                                    classNamePrefix="react-select"
                                    placeholder="Select Type"
                                />
                            </div>
                            <div className="form-field">
                                <Label>Credit Ref No</Label>
                                <Input name="creditRefNo" value={formData.creditRefNo} onChange={handleInputChange} />
                            </div>
                            <div className="form-field">
                                <Label>Credit Start Date</Label>
                                <Input type="date" name="creditStartDate" value={formData.creditStartDate.split("T")[0]} onChange={handleInputChange} />
                            </div>
                            <div className="form-field">
                                <Label>Bank ID</Label>
                                <Input name="bankID" value={formData.bankID} onChange={handleInputChange} placeholder="Enter Bank ID" />
                            </div>
                            <div className="form-field">
                                <Label>Branch Category *</Label>
                                <Select
                                    options={branchOptions}
                                    value={branchOptions.find(b => b.value === formData.branchID) || null}
                                    onChange={(opt) => handleValueChange("branchID", opt?.value || "")}
                                    classNamePrefix="react-select"
                                    placeholder="Select Branch"
                                />
                            </div>
                            <div className="form-field">
                                <Label>Business Source</Label>
                                <Select
                                    options={sourceOptions}
                                    value={sourceOptions.find(p => p.value === formData.bizSource) || { value: formData.bizSource, label: formData.bizSource }}
                                    onChange={(opt) => handleValueChange("bizSource", opt?.value || "")}
                                    classNamePrefix="react-select"
                                />
                            </div>
                            <div className="form-field">
                                <Label>Business Type</Label>
                                <Select
                                    options={businessTypeOptions}
                                    value={businessTypeOptions.find(b => b.value === formData.sourceType) || { value: formData.sourceType, label: formData.sourceType }}
                                    onChange={(opt) => handleValueChange("sourceType", opt?.value || "")}
                                    classNamePrefix="react-select"
                                    placeholder="Select Business Type"
                                />
                            </div>
                            {/* Dynamic Agent/Broker */}
                            {(formData.bizSource === 'BROKER' || formData.bizSource === 'AGENT') && (
                                <div className="form-field">
                                    <Label>Select {formData.bizSource === 'BROKER' ? 'Broker' : 'Agent'}</Label>
                                    <Select
                                        options={agentOptions}
                                        value={agentOptions.find(a => a.value === formData.partyID) || null}
                                        onChange={(opt) => handleValueChange("partyID", opt?.value || "")}
                                        classNamePrefix="react-select"
                                        placeholder="Select Party"
                                    />
                                </div>
                            )}
                            <div className="form-field">
                                <Label>Marketing Staff</Label>
                                <Select
                                    options={mktStaffOptions}
                                    value={mktStaffOptions.find(m => m.value === formData.mktStaffID) || null}
                                    onChange={(opt) => {
                                        const selectedStaff = mktStaffs.find((s: any) => s.mktStaffID === opt?.value);
                                        setFormData(prev => ({
                                            ...prev,
                                            mktStaffID: opt?.value || "",
                                            mktUnitID: selectedStaff?.mktStaffID || selectedStaff?.mktGrpID || ""
                                        }));
                                    }}
                                    classNamePrefix="react-select"
                                    placeholder="Select Staff"
                                />
                            </div>
                            <div className="form-field">
                                <Label>Marketing Unit ID</Label>
                                <Input name="mktUnitID" value={formData.mktUnitID} disabled className="bg-gray-100/50 text-gray-600" />
                            </div>
                        </div>
                    )}
                </div>

                {/* 2. Policy Details (READ ONLY / GREYED OUT) */}
                <div className="form-section">
                    <div className="form-section-header" onClick={() => toggleSection('details')}>
                        <h3>{expandedSections.details ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />} Policy Details</h3>
                    </div>
                    {expandedSections.details && (
                        <div className="form-grid">
                            <div className="form-field">
                                <Label>Policy No</Label>
                                <Input name="policyNo" value={formData.policyNo} disabled className="bg-gray-100/50 text-gray-600" />
                            </div>
                            <div className="form-field">
                                <Label>Detail ID</Label>
                                <Input name="detailID" value={formData.detailID} disabled className="bg-gray-100/50 text-gray-600" />
                            </div>
                            <div className="form-field">
                                <Label>Insured Name</Label>
                                <Input name="insuredName" value={formData.insuredName} disabled className="bg-gray-100/50 text-gray-600" />
                            </div>
                            <div className="form-field flex items-center gap-2 mt-6">
                                <Checkbox
                                    id="useOptionalInsured"
                                    checked={formData.useOptionalInsured}
                                    onCheckedChange={(checked) => setFormData(prev => ({ ...prev, useOptionalInsured: checked === true }))}
                                />
                                <Label htmlFor="useOptionalInsured" className="mb-0 cursor-pointer">Use Optional Insured</Label>
                            </div>
                            <div className="form-field">
                                <Label>Bus. Proportion (%)</Label>
                                <Input type="number" name="businessProportion" value={String(formData.businessProportion)} disabled className="bg-gray-100/50 text-gray-600" />
                            </div>
                            <div className="form-field">
                                <Label>Start Date</Label>
                                <Input name="startDate" value={formData.startDate.split("T")[0]} disabled className="bg-gray-100/50 text-gray-600" />
                            </div>
                            <div className="form-field">
                                <Label>End Date</Label>
                                <Input name="endDate" value={formData.endDate.split("T")[0]} disabled className="bg-gray-100/50 text-gray-600" />
                            </div>
                            <div className="form-field form-field-full">
                                <Label>Narration</Label>
                                <Input name="narration" value={formData.narration} onChange={handleInputChange} />
                            </div>
                        </div>
                    )}
                </div>

                {/* 3. Premium & Levies */}
                <div className="form-section">
                    <div className="form-section-header" onClick={() => toggleSection('premium')}>
                        <h3>{expandedSections.premium ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />} Premium</h3>
                        {expandedSections.premium && !isReadOnly && (
                            <Button
                                size="sm"
                                variant="outline"
                                className="ml-auto"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleRecalculate();
                                }}
                                disabled={localLoading || !formData.policyNo || formData.grossPremium}
                            >
                                <Loader2 className={`w-3 h-3 mr-2 ${localLoading ? 'animate-spin' : 'hidden'}`} />
                                <Clock className={`w-3 h-3 mr-2 ${localLoading ? 'hidden' : ''}`} />
                                Recalculate
                            </Button>
                        )}
                    </div>
                    {expandedSections.premium && (
                        <div className="form-grid">

                            <div className="col-span-1 md:col-span-3 lg:col-span-4 mt-2 mb-2">
                                <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Foreign Premium</h4>
                            </div>
                            <div className="form-field">
                                <Label>Tracking Cost</Label>
                                <Input type="number" name="totalTrackingCost" value={String(formData.totalTrackingCost)} onChange={handleInputChange} />
                            </div>
                            <div className="form-field">
                                <Label>Foreign Sum Insured</Label>
                                <Input type="number" name="foreignSumInsured" value={String(formData.foreignSumInsured)} onChange={handleInputChange} />
                            </div>
                            <div className="form-field">
                                <Label>Foreign Premium</Label>
                                <Input type="number" name="foreignPremium" value={String(formData.foreignPremium)} onChange={handleInputChange} />
                            </div>
                            <div className="form-field">
                                <Label>Currency</Label>
                                <Select
                                    options={currencyOptions}
                                    value={currencyOptions.find(c => c.value === formData.currency) || { value: formData.currency, label: formData.currency }}
                                    onChange={(opt) => handleValueChange("currency", opt?.value || "NGN")}
                                    classNamePrefix="react-select"
                                    placeholder="Select Currency"
                                />
                            </div>
                            <div className="form-field">
                                <Label>Exchange Rate</Label>
                                <Input type="number" name="exchangeRate" value={String(formData.exchangeRate)} className="bg-gray-100/50 text-gray-600" />
                            </div>

                            <div className="col-span-1 md:col-span-3 lg:col-span-4 mt-2 mb-2">
                                <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Total Premium</h4>
                            </div>

                            <div className="form-field">
                                <Label>Total Risk Sum Insured</Label>
                                <Input type="number" name="totalRiskSumInsured" value={String(formData.totalRiskSumInsured)} onChange={handleInputChange} disabled />
                            </div>
                            <div className="form-field">
                                <Label>Total Risk Premium</Label>
                                <Input type="number" name="totalRiskPremium" value={String(formData.totalRiskPremium)} onChange={handleInputChange} disabled />
                            </div>
                            <div className="form-field">
                                <Label>Sum Insured (Share)</Label>
                                <Input type="number" name="sumInsured" value={String(formData.sumInsured)} onChange={handleInputChange} disabled />
                            </div>
                            <div className="form-field">
                                <Label>Gross Premium (Share)</Label>
                                <Input type="number" name="grossPremium" value={String(formData.grossPremium)} onChange={handleInputChange} disabled />
                            </div>
                            <div className="form-field">
                                <Label>Comm. Rate (%)</Label>
                                <Input type="number" name="commissionRate" value={String(formData.commissionRate)} onChange={handleInputChange} />
                            </div>
                            <div className="form-field">
                                <Label>Comm. Amount</Label>
                                <Input type="number" name="commissionAmount" value={String(formData.commissionAmount)} onChange={handleInputChange} disabled />
                            </div>

                            <div className="form-field">
                                <Label>VAT Rate (%)</Label>
                                <Input type="number" name="vatRate" value={String(formData.vatRate)} onChange={handleInputChange} />
                            </div>
                            <div className="form-field">
                                <Label>VAT Amount</Label>
                                <Input type="number" name="vatAmount" value={String(formData.vatAmount)} onChange={handleInputChange} disabled />
                            </div>
                            <div className="form-field">
                                <Label>ORC Rate (%)</Label>
                                <Input type="number" name="orcRate" value={String(formData.orcRate)} onChange={handleInputChange} />
                            </div>

                            <div className="form-field">
                                <Label>ORC Amount</Label>
                                <Input type="number" name="orcAmount" value={String(formData.orcAmount)} onChange={handleInputChange} disabled />
                            </div>


                            <div className="form-field">
                                <Label>Net Premium</Label>
                                <Input type="number" name="netPremium" value={String(formData.netPremium)} onChange={handleInputChange} disabled className="font-bold text-indigo-700 bg-gray-100" />
                            </div>
                            <div className="form-field flex items-center gap-2 mt-6">
                                <Checkbox
                                    id="doNaicomLevy"
                                    checked={NAICOMLevy}
                                    onCheckedChange={(checked) => setNAICOMLevy(!NAICOMLevy)}
                                />
                                <Label htmlFor="doNaicomLevy" className="mb-0 cursor-pointer">Add Levies</Label>
                            </div>

                            {NAICOMLevy && (<>
                                <div className="form-field">
                                    <Label>NCDF Levy Rate (%)</Label>
                                    <Input type="number" name="ncdfLevyRate" value={String(formData.ncdfLevyRate)} onChange={handleInputChange} />
                                </div>
                                <div className="form-field">
                                    <Label>NCDF Levy Amount</Label>
                                    <Input type="number" name="ncdfLevyAmount" value={String(formData.ncdfLevyAmount)} onChange={handleInputChange} disabled />
                                </div>
                                <div className="form-field">
                                    <Label>NAICOM Levy Rate (%)</Label>
                                    <Input type="number" name="naicomLevyRate" value={String(formData.naicomLevyRate)} onChange={handleInputChange} />
                                </div>
                                <div className="form-field">
                                    <Label>NAICOM Levy Amount</Label>
                                    <Input type="number" name="naicomLevyAmount" value={String(formData.naicomLevyAmount)} onChange={handleInputChange} disabled />
                                </div>
                            </>)}


                            <div className="col-span-1 md:col-span-3 lg:col-span-4 mt-4 flex justify-center">
                                <Button
                                    onClick={(e) => {
                                        e.preventDefault();
                                        handleRecalculate();
                                    }}
                                    disabled={localLoading || !formData.policyNo}
                                    type="button"
                                >
                                    {localLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Clock className="w-4 h-4 mr-2" />}
                                    Calculate
                                </Button>
                            </div>




                        </div>
                    )}
                </div>

                {/* 4. Coinsurance Distribution (EDITABLE TABLE) */}
                <div className="form-section">
                    <div className="form-section-header" onClick={() => toggleSection('coinsurance')}>
                        <h3>{expandedSections.coinsurance ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />} Coinsurance Distribution</h3>
                        {expandedSections.coinsurance && !isReadOnly && (
                            <Button
                                size="sm"
                                variant="outline"
                                className="ml-auto"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleAddCoinsuranceRow();
                                }}
                                disabled={((formData.businessProportion || 0) + formData.coinsuranceDistribution.reduce((sum, item) => sum + (item.propRate || 0), 0)) >= MAX_PROPORTION_LIMIT}
                            >
                                <Plus className="w-3 h-3 mr-2" />
                                Add Row
                            </Button>
                        )}
                    </div>
                    {expandedSections.coinsurance && (
                        <>
                            <div className="dn-table-wrap">
                                <table className="dn-table">
                                    <thead>
                                        <tr>
                                            <th>Party ID</th>
                                            <th>Party Name</th>
                                            <th className="text-right">Prop Rate (%)</th>
                                            <th className="text-right">Comm Rate (%)</th>
                                            <th className="text-right">ORC Rate (%)</th>
                                            <th className="text-right">VAT Rate (%)</th>
                                            <th className="text-right">Prop Value</th>
                                            <th className="text-right">Prop Premium</th>
                                            <th className="text-right">Comm Value</th>
                                            <th className="text-right">ORC Value</th>
                                            <th className="text-right">VAT Value</th>
                                            <th className="text-right">Net Premium</th>
                                            <th className="text-center">Lead?</th>
                                            {!isReadOnly && <th className="text-center">Actions</th>}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {formData.coinsuranceDistribution.length === 0 ? (
                                            <tr><td colSpan={isReadOnly ? 13 : 14} className="text-center p-4">No coinsurance distribution</td></tr>
                                        ) : (
                                            formData.coinsuranceDistribution.map((item, idx) => (
                                                <tr key={idx}>
                                                    <td>
                                                        <Input
                                                            type="text"
                                                            value={item.partyID}
                                                            onChange={(e) => handleCoinsuranceChange(idx, 'partyID', e.target.value)}
                                                            disabled={isReadOnly}
                                                            className="min-w-[100px]"
                                                        />
                                                    </td>
                                                    <td>

                                                        <div className="w-full min-w-[200px]">
                                                            <Select
                                                                options={agentOptions}
                                                                value={agentOptions.find(opt => opt.value === item.partyID) || (item.partyID ? { value: item.partyID, label: item.partyName } : null)}
                                                                onChange={(opt) => {
                                                                    const updated = [...formData.coinsuranceDistribution];
                                                                    updated[idx] = {
                                                                        ...updated[idx],
                                                                        partyID: opt?.value || "",
                                                                        partyName: opt?.label || ""
                                                                    };
                                                                    setFormData(prev => ({ ...prev, coinsuranceDistribution: updated }));
                                                                }}
                                                                isDisabled={isReadOnly}
                                                                classNamePrefix="react-select"
                                                                className="dn-table-select"
                                                                placeholder="Select Agent..."
                                                                menuPortalTarget={document.body}
                                                                styles={{
                                                                    menuPortal: base => ({ ...base, zIndex: 9999 }),
                                                                    control: (base, state) => ({
                                                                        ...base,
                                                                        minHeight: '36px',
                                                                        height: '36px',
                                                                        fontSize: '0.875rem',
                                                                        borderColor: state.isFocused ? 'var(--dn-primary)' : '#e2e8f0',
                                                                        boxShadow: state.isFocused ? '0 0 0 2px var(--dn-primary-light)' : 'none',
                                                                        '&:hover': {
                                                                            borderColor: '#cbd5e1'
                                                                        }
                                                                    }),
                                                                    valueContainer: (base) => ({
                                                                        ...base,
                                                                        height: '36px',
                                                                        padding: '0 8px'
                                                                    }),
                                                                    input: (base) => ({
                                                                        ...base,
                                                                        margin: 0,
                                                                        padding: 0
                                                                    }),
                                                                    indicatorsContainer: (base) => ({
                                                                        ...base,
                                                                        height: '36px'
                                                                    }),
                                                                    dropdownIndicator: (base) => ({
                                                                        ...base,
                                                                        padding: '4px'
                                                                    }),
                                                                    clearIndicator: (base) => ({
                                                                        ...base,
                                                                        padding: '4px'
                                                                    })
                                                                }}
                                                            />
                                                        </div>

                                                    </td>
                                                    <td className="text-right">
                                                        <Input
                                                            type="number"
                                                            value={String(item.propRate)}
                                                            onChange={(e) => handleCoinsuranceChange(idx, 'propRate', parseFloat(e.target.value) || 0)}
                                                            disabled={isReadOnly}
                                                            className="text-right min-w-[80px]"
                                                        />
                                                    </td>
                                                    <td className="text-right">
                                                        <Input
                                                            type="number"
                                                            value={String(item.commRate)}
                                                            onChange={(e) => handleCoinsuranceChange(idx, 'commRate', parseFloat(e.target.value) || 0)}
                                                            disabled={isReadOnly}
                                                            className="text-right min-w-[80px]"
                                                        />
                                                    </td>
                                                    <td className="text-right">
                                                        <Input
                                                            type="number"
                                                            value={String(item.orcRate)}
                                                            onChange={(e) => handleCoinsuranceChange(idx, 'orcRate', parseFloat(e.target.value) || 0)}
                                                            disabled={isReadOnly}
                                                            className="text-right min-w-[80px]"
                                                        />
                                                    </td>
                                                    <td className="text-right">
                                                        <Input
                                                            type="number"
                                                            value={String(item.vatRate)}
                                                            onChange={(e) => handleCoinsuranceChange(idx, 'vatRate', parseFloat(e.target.value) || 0)}
                                                            disabled={isReadOnly}
                                                            className="text-right min-w-[80px]"
                                                        />
                                                    </td>
                                                    <td className="text-right">
                                                        <Input
                                                            type="number"
                                                            value={String(item.propValue)}
                                                            disabled
                                                            className="text-right min-w-[100px] bg-gray-100"
                                                        />
                                                    </td>
                                                    <td className="text-right">
                                                        <Input
                                                            type="number"
                                                            value={String(item.propPremium)}
                                                            disabled
                                                            className="text-right min-w-[100px] bg-gray-100"
                                                        />
                                                    </td>
                                                    <td className="text-right">
                                                        <Input
                                                            type="number"
                                                            value={String(item.commValue)}
                                                            disabled
                                                            className="text-right min-w-[100px] bg-gray-100"
                                                        />
                                                    </td>
                                                    <td className="text-right">
                                                        <Input
                                                            type="number"
                                                            value={String(item.orcValue)}
                                                            disabled
                                                            className="text-right min-w-[100px] bg-gray-100"
                                                        />
                                                    </td>
                                                    <td className="text-right">
                                                        <Input
                                                            type="number"
                                                            value={String(item.vatValue)}
                                                            disabled
                                                            className="text-right min-w-[100px] bg-gray-100"
                                                        />
                                                    </td>
                                                    <td className="text-right">
                                                        <Input
                                                            type="number"
                                                            value={String(item.netPremium)}
                                                            disabled
                                                            className="text-right min-w-[100px] bg-gray-100 font-bold"
                                                        />
                                                    </td>
                                                    <td className="text-center">
                                                        <Checkbox
                                                            checked={item.isLead}
                                                            onCheckedChange={(checked) => handleCoinsuranceChange(idx, 'isLead', checked === true)}
                                                            disabled={isReadOnly}
                                                        />
                                                    </td>
                                                    {!isReadOnly && (
                                                        <td className="text-center">
                                                            <div className="flex gap-1 justify-center">
                                                                <Button
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    onClick={() => handleDeleteCoinsuranceRow(idx)}
                                                                >
                                                                    <Trash2 className="w-4 h-4 text-red-600" />
                                                                </Button>
                                                            </div>
                                                        </td>
                                                    )}
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                            {formData.coinsuranceDistribution.length > 0 && !isReadOnly && (
                                <>
                                    <div className="mx-6 mb-4 p-4 bg-gray-50 rounded-lg border border-gray-100">
                                        <h4 className="text-sm font-semibold text-gray-700 mb-3">Calculated Totals</h4>
                                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                                            <div>
                                                <Label className="text-xs text-gray-500">Total Prop Value</Label>
                                                <div className="font-medium text-sm">
                                                    {formData.coinsuranceDistribution.reduce((sum, item) => sum + (Number(item.propValue) || 0), 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                </div>
                                            </div>
                                            <div>
                                                <Label className="text-xs text-gray-500">Total Prop Premium</Label>
                                                <div className="font-medium text-sm">
                                                    {formData.coinsuranceDistribution.reduce((sum, item) => sum + (Number(item.propPremium) || 0), 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                </div>
                                            </div>
                                            <div>
                                                <Label className="text-xs text-gray-500">Total Commission</Label>
                                                <div className="font-medium text-sm">
                                                    {formData.coinsuranceDistribution.reduce((sum, item) => sum + (Number(item.commValue) || 0), 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                </div>
                                            </div>
                                            <div>
                                                <Label className="text-xs text-gray-500">Total ORC</Label>
                                                <div className="font-medium text-sm">
                                                    {formData.coinsuranceDistribution.reduce((sum, item) => sum + (Number(item.orcValue) || 0), 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                </div>
                                            </div>
                                            <div>
                                                <Label className="text-xs text-gray-500">Total VAT</Label>
                                                <div className="font-medium text-sm">
                                                    {formData.coinsuranceDistribution.reduce((sum, item) => sum + (Number(item.vatValue) || 0), 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                </div>
                                            </div>
                                            <div>
                                                <Label className="text-xs text-gray-500">Total Net Premium</Label>
                                                <div className="font-bold text-sm text-blue-600">
                                                    {formData.coinsuranceDistribution.reduce((sum, item) => sum + (Number(item.netPremium) || 0), 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="p-4 border-t border-gray-100 flex justify-end bg-gray-50 rounded-b-lg">
                                        <Button
                                            size="sm"
                                            variant="default"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleCalculateAllCoinsurance();
                                            }}
                                            className="bg-blue-600 hover:bg-blue-700 text-white"
                                        >
                                            <Calculator className="w-4 h-4 mr-2" />
                                            Calculate Coinsurance
                                        </Button>
                                    </div>
                                </>
                            )}
                        </>
                    )}
                </div>

                {/* 5. Marketing Distribution (NEW TABLE) */}
                <div className="form-section">
                    <div className="form-section-header" onClick={() => toggleSection('marketing')}>
                        <h3>{expandedSections.marketing ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />} Marketing</h3>
                    </div>
                    {expandedSections.marketing && (
                        <div className="dn-table-wrap">
                            <table className="dn-table">
                                <thead>
                                    <tr>
                                        <th>Unit Name</th>
                                        <th className="text-right">Bus. Prop</th>
                                        <th className="text-right">Premium</th>
                                        <th className="text-right">Commission</th>
                                        <th className="text-right">Net</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {formData.marketingDistribution.length === 0 ? (
                                        <tr><td colSpan={5} className="text-center p-4">No marketing distribution</td></tr>
                                    ) : (
                                        formData.marketingDistribution.map((item, idx) => (
                                            <tr key={idx}>
                                                <td>{item.mktUnitName}</td>
                                                <td className="text-right">{item.busProp}%</td>
                                                <td className="text-right">{item.grossPremium}</td>
                                                <td className="text-right">{item.commission}</td>
                                                <td className="text-right">{item.netPremium}</td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                <div className="footer-actions">
                    <Button onClick={handleSave} disabled={localLoading}>
                        {localLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                        Save Note
                    </Button>
                </div>
            </div>
        </div >
    );
};

export default DebitNote;
