//@ts-nocheck
//@ts-nocheck

import { useEffect, useRef, useState, useMemo } from "react"
import { useDispatch, useSelector } from "react-redux"
import type { AppDispatch } from "../../../features/store"
import { useNavigate, useParams } from "react-router-dom"
import type { RootState } from "../../../features/store"
import {
  getPolicyByNumber,
  calculatePolicyComplete,
  recalculatePolicyComplete,
  getPolicyCurrentCalculation,
  getPolicyCalculationBreakdown,
  setSectionsSummary,
  setCalculationBreakdown,
  setCurrentCalculation,
  clearMessages,
  calculatePolicyMultiSectionAggregate,
  applyPolicyAdjustments,
  calculatePolicyProRata,
  fetchPolicyCalculations,
  calculateAdditionalPolicy,
  getAdjustmentOptions,
  getMotorAdjustmentTypes,
  getSubriskFields,

  fetchPolicies,
  getPreviousPolicyFireCalculationBreakdown,

  getPolicyEndorsements,
  calculateEndorsementFire,
  reverseEndorsement,
  getEndorsementTypes,
} from "../../../features/reducers/underwriteReducers/underwritingSlice"
import { getAllProducts } from "../../../features/reducers/productReducers/productSlice"
import { Button } from "../../ui/new-button"
import Input from "../../ui/Input"
import { Label } from "../../ui/label"
import EndorsementSectionModal from "../Modals/EndorsementSectionModal"
import type {
  PolicySection,
  CompletePolicyCalculationRequest,
  PolicyAdjustments,
  PolicyAggregateTotals,
  AvailableCalculation, // Added
} from "../../../types/underwriting"
import "./PolicyCalculator.css"
import { toast } from "@/components/ui/use-toast"
import MotorPolicyCalculator from "./MotorPolicyCalculator"
import { getAllRisks } from "../../../features/reducers/adminReducers/riskSlice"
import { Loader2, FileText, CheckCircle2, XCircle } from "lucide-react"
import { useOutdatedCheck } from "../../../hooks/use-outdated-check"

// helpers
const getLatestSectionSummaries = (rawSections: any[] | undefined) => {
  if (!Array.isArray(rawSections) || rawSections.length === 0) return []

  const map = new Map<string, any>()
  rawSections.forEach((s) => {
    const id = s.sectionID ?? JSON.stringify(s)
    const existing = map.get(id)
    const ts = s.lastCalculated ? Date.parse(s.lastCalculated) : 0
    const existingTs = existing && existing.lastCalculated ? Date.parse(existing.lastCalculated) : 0
    if (!existing || ts >= existingTs) map.set(id, s)
  })

  return Array.from(map.values())
}

const normalizeCalculationBreakdown = (raw: any) => {
  if (!raw) return null
  if (raw.calculationSteps?.sectionCalculations) return raw

  const inputSections = raw.inputs?.sectionInputs || raw.sectionInputs || []
  const sectionCalculations = (inputSections || []).map((s: any, idx: number) => {
    const items = (s.riskItems || []).map((ri: any, i: number) => ({
      itemNo: ri.itemNo ?? i + 1,
      smiCode: ri.smiCode,
      itemDescription: ri.itemDescription,
      actualValue: ri.actualValue ?? 0,
      itemRate: ri.itemRate ?? 0,
      actualPremium: ri.actualPremium ?? ri.premiumValue ?? 0,
      actualPremiumFormula: ri.actualPremiumFormula ?? ri.actualPremiumFormula,
      stockDiscountAmount: ri.stockDiscountAmount ?? 0,
      feaDiscountAmount: ri.feaDiscountAmount ?? 0,
      netPremiumAfterDiscounts: ri.netPremiumAfterDiscounts ?? 0,
      shareValue: ri.shareValue ?? 0,
      premiumValue: ri.premiumValue ?? 0,
      multiplyRate: ri.multiplyRate ?? 0,
      sectionId: ri.sectionId ?? s.sectionID,
      location: ri.location ?? s.location,
      __raw: ri,
    }))

    return {
      sectionID: s.sectionID ?? `section-${idx}`,
      sectionName: s.sectionName ?? s.sectionDisplayName ?? `Section ${idx + 1}`,
      location: s.location,
      riskItemCalculations: {
        items,
        totals: {
          totalActualValue: s.sectionSumInsured ?? items.reduce((a: number, it: any) => a + (it.actualValue || 0), 0),
          totalSharePremium:
            s.sectionGrossPremium ?? items.reduce((a: number, it: any) => a + (it.actualPremium || 0), 0),
          totalNetPremiumAfterDiscounts: s.sectionNetPremium ?? 0,
        },
      },
      sectionAdjustments: {
        startingPremium: s.sectionGrossPremium ?? 0,
        discountsApplied: s.discountsApplied || [],
        loadingsApplied: s.loadingsApplied || [],
        finalNetPremium: s.sectionNetPremium ?? 0,
      },
      __raw: s,
    }
  })

  const finalResults = raw.finalResults ?? {
    totalSumInsured: inputSections.reduce((acc: number, s: any) => acc + (s.sectionSumInsured || 0), 0),
    totalPremium: inputSections.reduce((acc: number, s: any) => acc + (s.sectionGrossPremium || 0), 0),
    netPremium: inputSections.reduce((acc: number, s: any) => acc + (s.sectionNetPremium || 0), 0),
  }

  return {
    ...raw,
    calculationSteps: {
      sectionCalculations,
      proRataCalculations: raw.inputs?.proRataCalculations ?? raw.proRataCalculations,
    },
    finalResults,
    inputs: raw.inputs ?? raw,
  }
}

const getEndorsementColorClass = (type: string) => {
  switch (type) {
    case 'Addition': return 'bg-green-100 text-green-800 border-green-200';
    case 'Deletion': return 'bg-red-100 text-red-800 border-red-200';
    case 'Cancellation': return 'bg-red-200 text-red-900 border-red-300';
    case 'Extension': return 'bg-indigo-100 text-indigo-800 border-indigo-200';
    case 'Rate Change': return 'bg-orange-100 text-orange-800 border-orange-200';
    case 'Substitution': return 'bg-purple-100 text-purple-800 border-purple-200';
    case 'Amendment': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    case 'Calculation': return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'Reveral': return 'bg-red-200 text-red-900 border-red-300 strikethrough';
    default: return 'bg-gray-100 text-gray-800 border-gray-200';
  }
}

const EndorsementCalculator = () => {
  const { policyNo } = useParams<{ policyNo: string }>() // This is the NEW policy/proposal No
  const navigate = useNavigate()
  const dispatch = useDispatch<AppDispatch>()

  // ... (selectors remain same)
  const {
    currentPolicy,
    currentCalculation,
    calculationHistory,
    calculationBreakdown,
    sectionsSummary: storeSectionsSummary,
    loading,
    success,
    error,
    adjustmentOptions,
    policies,
    availableCalculations, // Added
    endorsementTypes,
  } = useSelector((state: RootState) => state.underwritings)
  const { products } = useSelector((state: RootState) => state.products)
  const { risks } = useSelector((state: RootState) => state.risks)

  // Fetch policies if needed for outdated check
  useEffect(() => {
    if (!policies || policies.length === 0) {
      dispatch(fetchPolicies({ page: 1, pageSize: 100, riskClass: "" }) as any);
    }
  }, [dispatch, policies]);

  // Use centralized hook to check status
  const { isOutdated } = useOutdatedCheck(policyNo, policies);

  // ... (Motor check remains same, assuming RenewalCalculator supports Motor in future, but endpoint specific to Fire currently)
  // For now, if motor, we might want to redirect to MotorRenewalCalculator if it exists, or just use generic for structure

  // ... (state defs remain same)
  const [showAddSectionModal, setShowAddSectionModal] = useState(false)
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null)
  const [adjCollapse, setAdjCollapse] = useState(true)
  const [showDetailedBreakdown, setShowDetailedBreakdown] = useState(false)

  const [adjustments, setAdjustments] = useState<any>({
    otherDiscountsRate: 0,
    otherLoadingsRate: 0,
  })

  // ... (rest of state items)
  const [remarks, setRemarks] = useState("")
  const [normalizedBreakdown, setNormalizedBreakdown] = useState<any | null>(null)
  const [aggregateTotals, setAggregateTotals] = useState<PolicyAggregateTotals | null>(null)
  const [sectionsLoading, setSectionsLoading] = useState(false)
  const [localSectionsSummary, setLocalSectionsSummary] = useState<any | null>(null)
  const [payloadSection, setPayloadSection] = useState<any[] | null>([])
  const [localSections, setLocalSections] = useState<PolicySection[] | null>(null)
  const [calculatedRiskMap, setCalculatedRiskMap] = useState<Record<string, any[]>>({})
  const [editedSections, setEditedSections] = useState<number[]>([]);
  const [softDeletedSectionIndices, setSoftDeletedSectionIndices] = useState<number[]>([]);
  const [softDeletedRiskItems, setSoftDeletedRiskItems] = useState<Record<number, number[]>>({}); // Map: sectionIndex -> deletedRiskIndices
  const [proposalAdjustmentsResult, setProposalAdjustmentsResult] = useState<any | null>(null)
  const [coverDays, setCoverDays] = useState<number>(365)
  const [proRataResult, setProRataResult] = useState<any | null>(null)

  const [subRiskFields, setSubRiskFields] = useState<any[]>([])
  const [dynamicFieldValues, setDynamicFieldValues] = useState<Record<string, any>>({})
  const [activeCalculationId, setActiveCalculationId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"list" | "detail">("list");
  const [loadingSubRisks, setLoadingSubRisks] = useState(false);
  const [showAllFields, setShowAllFields] = useState(false);
  const [selectedCalculations, setSelectedCalculations] = useState<string[]>([]); // For batch selection
  const [displayList, setDisplayList] = useState<AvailableCalculation[]>([]);
  const [endorsementType, setEndorsementType] = useState<string>("");
  const [batchEndorsementType, setBatchEndorsementType] = useState<string>("Addition");
  const [extensionEndDate, setExtensionEndDate] = useState<string>("");

  // Batch Endorsement progress tracking
  const [batchProgress, setBatchProgress] = useState<{
    show: boolean;
    current: number;
    total: number;
    currentAction: string;
    successCount: number;
    failCount: number;
  }>({ show: false, current: 0, total: 0, currentAction: '', successCount: 0, failCount: 0 });

  const searchParams = new URLSearchParams(location.search);
  // const isReadOnly = searchParams.get("readonly") === "true"; // DEPRECATED: Insecure

  // Calculate Read-Only Status
  // 1. If policy is outdated (globally)
  // 2. If the currently viewed item is an endorsement (not a calculation)
  const activeItem = activeCalculationId ? displayList.find(c => c.detailID === activeCalculationId) : null;
  const isEndorsementItem = activeItem
    ? !['Calculation', 'RENEWAL', 'Additional'].includes(activeItem.calculationType)
    : false;

  const isReadOnly = isOutdated || isEndorsementItem || endorsementType === 'Revesal';

  const sectionsFetchIdRef = useRef(0)
  const viewModeInitializedRef = useRef(false)

  useEffect(() => {
    console.log(policyNo);

    setLocalSections(null)
    setLocalSectionsSummary(null)
    setCalculatedRiskMap({})
    setProposalAdjustmentsResult(null)
    setProRataResult(null)
    setNormalizedBreakdown(null)
    setAggregateTotals(null)
    setShowDetailedBreakdown(false)

    // Clear Redux state to prevent stale data
    dispatch(setCalculationBreakdown(null))
    dispatch(setCurrentCalculation(null))
    dispatch(setSectionsSummary(null))
    setSoftDeletedSectionIndices([]) // Reset on policy load
  }, [policyNo, dispatch])

  useEffect(() => {
    dispatch(getAdjustmentOptions() as any)
    dispatch(getMotorAdjustmentTypes() as any)
    dispatch(getEndorsementTypes() as any)
  }, [dispatch])

  // Fetch sub-risk fields when riskID is available
  useEffect(() => {
    console.log(currentPolicy, "I am currentPolicy🩵🩵🩵🩵");

    if (currentPolicy?.riskID) {
      setLoadingSubRisks(true);
      dispatch(getSubriskFields(currentPolicy.riskID) as any)
        .then((res: any) => {
          let fields = [];
          if (res.payload && Array.isArray(res.payload)) {
            fields = res.payload;
          } else if (res.payload && typeof res.payload === 'object') {
            // Handle single object response
            fields = [res.payload];
          }

          if (fields.length > 0) {
            // Filter out fields that don't map to a DB section field
            const validFields = fields.filter((f: any) =>
              f.dbSectionField &&
              f.dbSectionField !== "-" &&
              f.dbSectionField.trim() !== ""
            );
            setSubRiskFields(validFields)
          } else {
            setSubRiskFields([]); // ensure we clear if invalid
          }
        })
        .catch((err: any) => {
          console.error("getSubriskFields dispatch error:", err);
        })
        .finally(() => {
          setLoadingSubRisks(false);
        });
    }
  }, [dispatch, currentPolicy?.riskID])

  // populate dynamic fields from currentCalculation or breakdown if available
  useEffect(() => {
    if (calculationBreakdown?.inputs?.sectionInputs?.[0]) {
      const firstSection = calculationBreakdown.inputs.sectionInputs[0];
      if (firstSection && subRiskFields.length > 0) {
        const newValues: Record<string, any> = {};
        subRiskFields.forEach(field => {
          const dbField = field.dbSectionField;
          // Check for exact match or lowercase match (API might return lowercase keys)
          if (firstSection[dbField] !== undefined) {
            newValues[dbField] = firstSection[dbField];
          } else if (firstSection[dbField.toLowerCase()] !== undefined) {
            newValues[dbField] = firstSection[dbField.toLowerCase()];
          }
        });
        setDynamicFieldValues(prev => ({ ...prev, ...newValues }));
      }
    }
  }, [calculationBreakdown, subRiskFields])

  // Sync coverDays from calculation
  useEffect(() => {
    if (calculationBreakdown?.inputs?.coverDays) {
      setCoverDays(Number(calculationBreakdown.inputs.coverDays));
    } else if (currentCalculation?.inputs?.coverDays) {
      setCoverDays(Number(currentCalculation.inputs.coverDays));
    }
  }, [currentCalculation, calculationBreakdown]);

  const refreshCalculations = () => {
    setSectionsLoading(true);

    const promises = [];

    // 1. Fetch Endorsements
    console.log(`🚀 API Request: [Endorsements] Fetching endorsements for: ${policyNo}`);
    promises.push(
      dispatch(getPolicyEndorsements(policyNo) as any)
        .then((res: any) => ({ type: 'ENDORSEMENTS', data: res.payload || [] }))
        .catch((err: any) => {
          console.error("❌ API Error: [Endorsements] Failed", err);
          return { type: 'ENDORSEMENTS', data: [] };
        })
    );

    // 2. Fetch Calculations
    console.log(`🚀 API Request: [Policy Calculations] Fetching calculations for: ${policyNo}`);
    promises.push(
      dispatch(fetchPolicyCalculations(policyNo) as any)
        .unwrap()
        .then((res: any) => ({ type: 'CALCULATIONS', data: res || [] }))
        .catch((err: any) => {
          console.error("❌ API Error: [Policy Calculations] Failed", err);
          return { type: 'CALCULATIONS', data: [] };
        })
    );

    Promise.all(promises).then((results) => {
      const endorsements = results.find(r => r.type === 'ENDORSEMENTS')?.data || [];
      const calculations = results.find(r => r.type === 'CALCULATIONS')?.data || [];

      console.log("🚀 API Response: [Merged] Endorsements:", endorsements, "Calculations:", calculations);

      // Map endorsements
      const normalizedEndorsements: AvailableCalculation[] = endorsements.map((e: any) => ({
        detailID: e.detailID,
        certOrDocNo: e.certOrDocNo || "N/A",
        calculatedOn: e.calculatedOn,
        calculatedBy: e.calculatedBy || "System",
        calculationType: e.calculationType || "Endorsement",
        totalSumInsured: e.totalSumInsured || 0,
        totalPremium: e.totalPremium || e.netPremium || 0,
        sectionCount: e.sectionCount || 1,
        status: e.status || "ACTIVE",
        isRecommended: false
      }));

      // Map calculations
      // Map calculations, excluding known endorsement types to avoid duplicates
      const normalizedCalculations: AvailableCalculation[] = calculations
        .filter((c: any) => {
          const type = (c.calculationType || "").toLowerCase();
          // Filter out if type matches any endorsement type (case-insensitive)
          // Also check for 'renewal' explicitly as it might not be in endorsementTypes list but is often duplicating logic
          const isEndorsement = endorsementTypes.some((et: string) => et.toLowerCase() === type);
          return !isEndorsement;
        })
        .map((c: any) => ({
          detailID: c.detailID || c.calculationID,
          certOrDocNo: c.certOrDocNo || "N/A",
          calculatedOn: c.calculatedOn,
          calculatedBy: c.calculatedBy || "System",
          calculationType: c.calculationType || "Calculation",
          totalSumInsured: c.totalSumInsured || 0,
          totalPremium: c.totalPremium || c.netPremium || 0,
          sectionCount: c.sectionCount || 1,
          status: c.status || "ACTIVE",
          isRecommended: c.calculationType !== 'Old' && c.calculationType !== 'Old-Additional',
        }));

      // Merge - always include calculations
      let merged = [...normalizedEndorsements, ...normalizedCalculations];

      // Sort by date descending
      merged.sort((a, b) => new Date(b.calculatedOn).getTime() - new Date(a.calculatedOn).getTime());

      console.log("🚀 Final merged list:", merged);
      setDisplayList(merged);

      // Only switch to list mode on initial load if we have items
      if (!viewModeInitializedRef.current && merged.length > 0) {
        setViewMode('list');
      }
      viewModeInitializedRef.current = true;
    }).finally(() => setSectionsLoading(false));
  }

  useEffect(() => {
    if (!policyNo) return

    // If we don't have the policy yet, fetch it
    if (!currentPolicy) {
      dispatch(getPolicyByNumber(policyNo) as any)
      dispatch(getAllRisks({ pageNumber: 1, pageSize: 100 }) as any)
      return
    }

    // If view not initialized or switching modes
    if (!viewModeInitializedRef.current) {
      refreshCalculations();
    }
  }, [dispatch, currentPolicy, policyNo])



  // Sync availableCalculations to displayList initially to avoid empty flash if effect runs late?
  // No, the effect handles it. 

  // Memoized display list to filter out duplicates even if endorsementTypes loads late
  const memoizedDisplayList = useMemo(() => {
    if (!endorsementTypes || endorsementTypes.length === 0) return displayList;

    return displayList.filter((calc: any) => {
      // Keep if it's an endorsement (history item, isRecommended=false)
      if (!calc.isRecommended) return true;

      // Filter active calculations if they match a known endorsement type
      const type = (calc.calculationType || "").toLowerCase();
      const isEndorsement = endorsementTypes.some((et: string) => et.toLowerCase() === type);
      return !isEndorsement;
    });
  }, [displayList, endorsementTypes]);

  const handleSelectCalculation = (detailId: string) => {
    if (selectedCalculations.includes(detailId)) {
      setSelectedCalculations(selectedCalculations.filter(id => id !== detailId));
    } else {
      setSelectedCalculations([...selectedCalculations, detailId]);
    }
  };







  useEffect(() => {
    const sectionInputs = calculationBreakdown?.inputs?.sectionInputs;

    // IF ADDITION, CLEAR SECTIONS - DO NOT LOAD PREVIOUS
    if (endorsementType === 'Addition') {
      console.log("🆕 [Effect] Addition type selected - Clearing sections & totals.");
      setLocalSections([]);
      setAggregateTotals(null);
      setProRataResult(null);
      return;
    }

    console.log("🔍 [Debug] Breakdown Inputs Check:", {
      breakdown: calculationBreakdown,
      inputs: calculationBreakdown?.inputs,
      sectionInputs: sectionInputs,
      isInputsString: typeof calculationBreakdown?.inputs === 'string'
    });

    if (!sectionInputs || sectionInputs.length === 0) {
      if (viewMode === 'detail' && activeCalculationId === null) {
        return;
      }

      console.log("No section calculations found for policy")
      setLocalSections([])
      return
    }

    const freshSections = sectionInputs.map((s: any) => ({
      ...s,
      sectionID: s.sectionID,
      sectionName: s.sectionName,
      location: s.location ?? "",
      sectionSumInsured: s.sectionSumInsured ?? 0,
      sectionPremium: s.sectionGrossPremium ?? 0,
      sectionNetPremium: s.sectionNetPremium ?? 0,
      riskItems: s.riskItems ?? [],
      lastCalculated: calculationBreakdown?.calculatedOn ?? null
    }))

    setLocalSections(freshSections)
  }, [calculationBreakdown, viewMode, activeCalculationId])

  useEffect(() => {
    if (calculationBreakdown?.inputs?.proposalAdjustments) {
      setAdjustments({
        otherDiscountsRate: calculationBreakdown?.inputs?.proposalAdjustments.otherDiscountsRate || 0,
        otherLoadingsRate: calculationBreakdown?.inputs?.proposalAdjustments.otherLoadingsRate || 0,
      })
      if (currentCalculation?.remarks) setRemarks(currentCalculation.remarks)
    }

  }, [calculationBreakdown?.inputs?.proposalAdjustments])

  // Sync extensionEndDate from loaded calculation if present
  useEffect(() => {
    if (viewMode !== 'detail') {
      setExtensionEndDate("");
      return;
    }

    if (currentCalculation?.inputs?.endDate) {
      setExtensionEndDate(new Date(currentCalculation.inputs.endDate).toISOString().split('T')[0]);
    }
  }, [currentCalculation, viewMode]);

  useEffect(() => {
    if (currentPolicy && typeof currentPolicy.proRataDays === "number") {
      const start = new Date(currentPolicy.startDate)
      const end = new Date(currentPolicy.endDate)
      const dayRange = Math.floor((Number(end) - Number(start)) / (1000 * 60 * 60 * 24))
      setCoverDays(dayRange)
    }
  }, [currentPolicy])

  useEffect(() => {
    if (policyNo) {
      const policyProductId = currentPolicy && currentPolicy.riskID
      if (policyProductId) {
        dispatch(
          getAllProducts({
            riskId: policyProductId,
            pageNumber: 1,
            pageSize: 100,
          }) as any,
        )
      }
    }
  }, [dispatch, policyNo, currentPolicy])

  useEffect(() => {
    if (success?.calculate) dispatch(clearMessages() as any)
  }, [success?.calculate, dispatch])

  useEffect(() => {
    if (calculationBreakdown) {
      try {
        const normalized = normalizeCalculationBreakdown(calculationBreakdown)
        setNormalizedBreakdown(normalized)
      } catch (err) {
        console.error("Normalization failed:", err)
        setNormalizedBreakdown(null)
      }
    } else {
      setNormalizedBreakdown(null)
    }
  }, [calculationBreakdown])

  const policyProductId = currentPolicy && currentPolicy.subRiskID
  const currentProduct = products.find((p) => p.productID === policyProductId)

  const handleAddSection = () => {
    setEditingSectionId(null)
    setShowAddSectionModal(true)
  }

  const handleEditSection = (sectionId: string) => {
    setEditingSectionId(sectionId)
    setShowAddSectionModal(true)
  }

  // LOCAL-only save / delete logic
  const handleSaveSection = async (fullsection: any, deletedRiskIndices: number[] = []) => {
    const {
      specialDiscountRate,
      deductibleDiscountRate,
      spreadDiscountRate,
      ltaDiscountRate,
      theftLoadingRate,
      srccLoadingRate,
      otherLoading2Rate,
      ...section
    } = fullsection;

    // --- SOFT DELETE LOGIC FOR RISK ITEMS ---
    if (editingSectionId != null) {
      const sectionIdx = Number(editingSectionId);
      if (!Number.isNaN(sectionIdx)) {
        setSoftDeletedRiskItems(prev => ({
          ...prev,
          [sectionIdx]: deletedRiskIndices
        }));
      }
    }

    // --- PAYLOAD SECTIONS ---
    setPayloadSection((prev) => {
      const list = prev ? [...prev] : [];
      if (editingSectionId == null) {                  // <-- check null/undefined directly
        list.push(fullsection);
      } else {
        setEditedSections(prev =>
          prev.includes(Number(editingSectionId)) ? prev : [...prev, Number(editingSectionId)]
        )
        const idx = Number(editingSectionId);
        if (!Number.isNaN(idx) && idx >= 0 && idx < list.length) {
          list[idx] = fullsection;
        } else {
          list.push(fullsection); // fallback
        }
      }
      return list;
    });

    // --- LOCAL SECTIONS ---
    setLocalSections((prev) => {
      const list = prev ? [...prev] : [];
      if (editingSectionId == null) {
        list.push(fullsection);
      } else {
        const idx = Number(editingSectionId);
        if (!Number.isNaN(idx) && idx >= 0 && idx < list.length) {
          list[idx] = fullsection;
        } else {
          list.push(fullsection);
        }
      }
      return list;
    });

    // --- LOCAL SECTIONS SUMMARY ---
    setLocalSectionsSummary((prev: any) => {
      const copy = prev ? { ...prev } : { sections: [] };
      const sections = copy.sections ? [...copy.sections] : [];

      const summarySection = {
        sectionID: section.sectionID,
        sectionName: section.sectionName,
        location: section.location,
        sectionSumInsured: section.sectionSumInsured,
        sectionPremium: section.sectionPremium,
        riskItems: section.riskItems,
        lastCalculated: new Date().toISOString(),
      };

      if (editingSectionId == null) {
        sections.push(summarySection);
      } else {
        const idx = Number(editingSectionId);
        if (!Number.isNaN(idx) && idx >= 0 && idx < sections.length) {
          sections[idx] = summarySection;
        } else {
          sections.push(summarySection);
        }
      }

      copy.sections = sections;
      return copy;
    });

    setShowAddSectionModal(false);
    setEditingSectionId(null);
    calculateMultiSectionAggregateLocal();
  };

  const handleDeleteSection = async (sectionId: number) => {
    // Soft Delete for Return
    if (endorsementType === 'Return') {
      setSoftDeletedSectionIndices(prev => {
        if (prev.includes(sectionId)) {
          // Undelete
          return prev.filter(id => id !== sectionId);
        } else {
          // Soft Delete
          return [...prev, sectionId];
        }
      });
      return;
    }

    if (!window.confirm("Are you sure you want to delete this section?")) return
    setPayloadSection((prev) => (prev ? prev.filter((s, index: any) => index !== sectionId) : null))

    setLocalSections((prev) => (prev ? prev.filter((s, index) => index !== sectionId) : null))
    setLocalSectionsSummary((prev: any) => {
      if (!prev) return prev
      return { ...prev, sections: (prev.sections || []).filter((s: any, index) => index !== sectionId) }
    })
    setCalculatedRiskMap((m) => {
      const copy = { ...m }
      delete copy[sectionId]
      return copy
    })
  }

  // Receive full risk array from modal's "Calculate All"
  const handleReceiveFullRiskArray = (sectionID: string, fullRiskArray: any[]) => {
    setCalculatedRiskMap((prev) => ({ ...prev, [sectionID]: fullRiskArray }))

    const existsInLocalSections = !!(localSections && localSections.find((s) => s.sectionID === sectionID))
    const existsInSummary = !!(
      localSectionsSummary &&
      Array.isArray(localSectionsSummary.sections) &&
      localSectionsSummary.sections.find((s: any) => s.sectionID === sectionID)
    )

    // Only update localSections if we are explicitly EDITING a specific index. 
    // If adding (editingSectionId null) or no match, do NOT touch localSections (handleSaveSection will handle it).
    // Also, use editingSectionId (index) to target the Update, not sectionID (which might not be unique).
    if (editingSectionId !== null) {
      setLocalSections((prev) => {
        if (!prev) return prev
        return prev.map((s, idx) =>
          idx === Number(editingSectionId) ? { ...s, riskItems: fullRiskArray, lastCalculated: new Date().toISOString() } : s,
        )
      })
    }

    if (existsInLocalSections || existsInSummary) {
      setLocalSectionsSummary((prev: any) => {
        const copy = prev ? { ...prev } : { sections: [] }
        const sectionsArr = Array.isArray(copy.sections) ? [...copy.sections] : []
        const idx = sectionsArr.findIndex((s: any) => s.sectionID === sectionID)

        const updatedEntry = {
          ...(sectionsArr[idx] || {}),
          sectionID,
          riskItems: fullRiskArray,
          lastCalculated: new Date().toISOString(),
        }

        if (idx >= 0) sectionsArr[idx] = updatedEntry
        else sectionsArr.push(updatedEntry)

        return { ...copy, sections: sectionsArr }
      })
    }
  }

  // Build payload for multi-section aggregate (uses calculatedRiskMap when present)
  const buildMultiSectionPayload = () => {
    const authoritativeSections: any[] = localSections
      ? localSections
      : localSectionsSummary?.sections && localSectionsSummary.sections.length > 0
        ? localSectionsSummary.sections
        : []

    const sectionsForPayload = {
      adjustedSections: authoritativeSections.map((s) => ({
        sectionID: s.sectionID,
        sectionName: s.sectionName,
        sectionSumInsured: s.sectionSumInsured,
        sectionNetPremium: s.sectionNetPremium,
        riskItemCount: s.riskItems.length,
        location: s.location,
      })),
    }

    return { ...sectionsForPayload }
  }

  // POST to calculate multi-section aggregate and apply result locally (expects your sectionAggregates response)
  const calculateMultiSectionAggregateLocal = async () => {
    const authoritativeSections: any[] = localSections?.length
      ? localSections
      : localSectionsSummary?.sections?.length
        ? localSectionsSummary.sections
        : []

    if (!authoritativeSections || authoritativeSections.length === 0) {
      toast({
        description: "No sections available to aggregate.",
        variant: "info",
        duration: 2000,
      });

      return
    }

    const payload = buildMultiSectionPayload()

    try {
      // Dispatch your thunk instead of doing fetch here
      const resultAction = await dispatch(calculatePolicyMultiSectionAggregate(payload))

      if (calculatePolicyMultiSectionAggregate.rejected.match(resultAction)) {
        throw new Error(resultAction.payload || "Aggregate calculation failed")
      }
      setAggregateTotals(resultAction.payload)
      toast({
        description: "Multi-section aggregate totals calculated.",
        variant: "success",
        duration: 1000,
      });

    } catch (err: any) {
      toast({
        description: `Failed to calculate aggregate: ${err?.message ?? err}`,
        variant: "destructive",
        duration: 2000,
      });
      console.error("Aggregate calculation failed:", err)
    }
  }

  useEffect(() => {
    if (viewMode === 'detail' && localSections?.length != undefined && localSections?.length > 0)
      calculateMultiSectionAggregateLocal();
  }, [localSections?.length, viewMode])


  // Handler that dispatches applyPolicyAdjustments and stores returned amounts locally
  const handleApplyPolicyAdjustments = async () => {
    if (!policyNo && !localSections) {
      console.warn("Applying policy adjustments locally (no policyNo).")
    }

    const payload = {
      totalAggregatePremium: aggregateTotals?.totalAggregatePremium,
      otherDiscountsRate: adjustments.otherDiscountsRate,
      otherLoadingsRate: adjustments.otherLoadingsRate
    }

    try {
      // @ts-ignore
      const res =
        (await (dispatch(applyPolicyAdjustments(payload)) as any).unwrap?.())

      setProposalAdjustmentsResult(res || null)

      // refresh breakdown if we have a policyNo so UI matches server state (optional)
      // refresh breakdown if we have a policyNo so UI matches server state (optional)
      if (policyNo && activeCalculationId) {
        await dispatch(getPolicyCalculationBreakdown({ policyNo, detailID: activeCalculationId }) as any)
      }
      toast({
        description: "Policy adjustments applied.",
        variant: "success",
        duration: 2000,
      });
    } catch (err: any) {
      console.error("applyPolicyAdjustments failed:", err)
      toast({
        description: "Failed to apply policy adjustments",
        variant: "destructive",
        duration: 2000,
      });
    }
  }
  const netPremium = proposalAdjustmentsResult?.netPremiumDue || calculationBreakdown?.calculationSteps?.proRataCalculations.netPremiumBeforeProRata
  useEffect(() => {
    if (netPremium)
      handleCalculateProRata();
  }, [])

  const handleCalculateProRata = async () => {
    if (!netPremium || Number(netPremium) <= 0) {
      toast({
        description: "No net premium available to pro-rate. Run policy adjustments or a calculation first.",
        variant: "warning",
        duration: 2000,
      });

      return
    }

    const payload = {
      netPremiumDue: Number(netPremium),
      coverDays: Number(coverDays || 0),
    }
    console.log(payload);

    try {
      // @ts-ignore
      const res = (await (dispatch(calculatePolicyProRata(payload)) as any).unwrap?.())
      setProRataResult(res || null)

      // optionally refresh breakdown if server persisted something
      // optionally refresh breakdown if server persisted something
      if (policyNo && activeCalculationId) {
        await dispatch(getPolicyCalculationBreakdown({ policyNo, detailID: activeCalculationId }) as any)
      }
      toast({
        description: "Pro-rata calculation complete.",
        variant: "success",
        duration: 2000,
      });

    } catch (err: any) {
      console.error("calculateProRata failed:", err)
      toast({
        description: "Failed to calculate pro-rata.",
        variant: "destructive",
        duration: 2000,
      });
    }
  }

  // DEBUG LOGS
  console.log("RenewalCalculator Render:", {
    currentCalculation: !!currentCalculation,
    loadingCalculate: loading?.calculate,
    viewMode
  });

  // --- REVERSAL LOGIC ---
  const handleReversal = async () => {
    // Ensure we have data
    const sourceData = calculationBreakdown || currentCalculation;
    if (!activeCalculationId || !sourceData) {
      toast({ title: "Cannot Reverse", description: "No calculation loaded to reverse.", variant: "destructive" });
      return;
    }

    if (!window.confirm("Are you sure you want to REVERSE this endorsement? This action cannot be undone.")) return;

    const payload = {
      originalPolicyNo: policyNo,
      detailIDToReverse: activeCalculationId,
      startDate: sourceData.inputs?.startDate ?? sourceData.startDate ?? new Date().toISOString(),
      endDate: sourceData.inputs?.endDate ?? sourceData.endDate ?? new Date().toISOString(),
      sections: localSections,
      proportionRate: sourceData.inputs?.proportionRate ?? 100,
      exchangeRate: sourceData.inputs?.exchangeRate ?? 1,
      currency: sourceData.inputs?.currency ?? 'NGN',
      coverDays: sourceData.inputs?.coverDays ?? 0,
      otherDiscountsRate: adjustments.otherDiscountsRate,
      otherLoadingsRate: adjustments.otherLoadingsRate,
      createdBy: "System",
      remarks: remarks || `Reversal of ${activeCalculationId}`
    };

    try {
      await dispatch(reverseEndorsement({ policyNo: policyNo!, payload })).unwrap();
      toast({ title: "Endorsement Reversed Successfully", className: "bg-green-600 text-white" });
      // Refresh and go back
      dispatch(getPolicyByNumber(policyNo!) as any);
      navigate(-1);
    } catch (err: any) {
      console.error("Reversal Failed", err);
      toast({ title: "Reversal Failed", description: err.message || "Unknown error", variant: "destructive" });
    }
  }

  const handleCalculate = async (navigateBack = false) => {
    console.log("handleCalculate called", { navigateBack, currentCalculation: !!currentCalculation });
    if (!policyNo || !currentPolicy) return

    // If saving (navigateBack=true) AND we already have a calculation (currentCalculation),
    // THEN just switch view and refresh. Don't re-post.
    if (navigateBack && currentCalculation) {
      console.log("Skipping calculation, switching view");
      setViewMode('list');
      refreshCalculations();
      return;
    }

    // Transform sections similar to existing logic
    // Transform sections similar to existing logic
    // Transform sections similar to existing logic
    // Transform sections similar to existing logic
    const sectionsToCalculate = localSections?.map(({ lastCalculated, proportionRate, ...rest }, sectionIndex) => {
      // For Return, we want to construct the payload specifically based on deletions.
      // If it's NOT return, we filter out deleted items as before (or just take everything if soft delete isn't used).

      const currentDeletedRisks = softDeletedRiskItems[sectionIndex] || [];
      const isSectionDeleted = softDeletedSectionIndices.includes(sectionIndex);

      // Optimization: If NOT Return, filter out deletions standardly.
      // If Return, we need access to the full list to pick out the deleted ones.
      // So let's just map the items first, then filter at the next step.

      const mappedItems = (rest.riskItems || []).map(({
        actualPremium,
        actualPremiumFormula,
        shareValue,
        shareValueFormula,
        premiumValue,
        premiumValueFormula,
        stockDiscountAmount,
        feaDiscountAmount,
        netPremiumAfterDiscounts,
        _showStock,
        _collapsed,
        ...riskRest
      }) => riskRest);

      if (endorsementType === 'Return') {
        // Return raw section with mapped items, filtering happens in finalSections
        return { ...rest, riskItems: mappedItems };
      }

      // Standard Logic (Addition/etc): Filter out soft-deleted items if any exist (though usually cleared)
      return {
        ...rest,
        riskItems: mappedItems.filter((_, riskIndex) => !currentDeletedRisks.includes(riskIndex))
      };
    });

    // Filter logic based on Endorsement Type
    let finalSections = [];

    if (endorsementType === 'Return') {
      // LOGIC: Send ONLY what is removed.
      // 1. If Section is in softDeletedSectionIndices -> Send Section + ALL Items
      // 2. If Section is NOT deleted, but has entries in softDeletedRiskItems -> Send Section + ONLY Deleted Items
      // 3. Else -> Do not send.

      finalSections = (sectionsToCalculate || []).map((section, index) => {
        const isSectionDeleted = softDeletedSectionIndices.includes(index);
        const deletedRiskIndices = softDeletedRiskItems[index] || [];

        if (isSectionDeleted) {
          // Return full section (user implied full removal doesn't need specific item listing, but sending all items is safer for calculation)
          return section;
        }

        if (deletedRiskIndices.length > 0) {
          // Return section with ONLY deleted items
          const deletedItems = section.riskItems.filter((_, rIdx) => deletedRiskIndices.includes(rIdx));
          return { ...section, riskItems: deletedItems };
        }

        return null;
      }).filter(Boolean); // Filter out nulls

    } else {
      // Standard Logic (Addition, etc):
      // Filter out soft-deleted SECTIONS (if any) - usually for Addition we just save what's there.
      finalSections = sectionsToCalculate?.filter((_, index) => !softDeletedSectionIndices.includes(index)) || [];
    }

    const allSections = finalSections || [];
    // ENDORSEMENT ALGORITHM:
    // Build the endorsement payload with the selected endorsementType
    const originalPolicyNo = currentPolicy?.policyNo || policyNo;

    // Calculate dates
    // Calculate dates
    let startDate = new Date().toISOString();

    // For Extension type:
    // Start Date = Current Details (Breakdown) End Date (continue from where previous calc left off)
    // End Date = New selected Extension End Date
    if (endorsementType === 'Extension') {
      const baseEndDate = calculationBreakdown?.inputs?.endDate || currentPolicy?.endDate;
      startDate = baseEndDate ? new Date(baseEndDate).toISOString() : new Date().toISOString();
    }
    else if (endorsementType === 'Reduction') {
      const baseStartDate = calculationBreakdown?.inputs?.startDate || currentPolicy?.startDate;
      startDate = baseStartDate ? new Date(baseStartDate).toISOString() : new Date().toISOString();
    }

    // For Extension/Reduction type, use the extensionEndDate if set, otherwise calculate from coverDays
    const endDate = (endorsementType === 'Extension' || endorsementType === 'Reduction') && extensionEndDate
      ? new Date(extensionEndDate).toISOString()
      : new Date(new Date().getTime() + (coverDays || 365) * 24 * 60 * 60 * 1000).toISOString();

    const endorsementRequest = {
      originalPolicyNo: originalPolicyNo,
      endorsementType: endorsementType, // Addition, Deletion, etc.
      startDate: startDate,
      endDate: endDate,
      sections: allSections,
      proportionRate: currentPolicy.proportionRate,
      exchangeRate: currentPolicy.exRate,
      currency: currentPolicy.exCurrency,
      coverDays: coverDays || 365,
      otherDiscountsRate: adjustments.otherDiscountsRate,
      otherLoadingsRate: adjustments.otherLoadingsRate,
      createdBy: "System", // Or user
      remarks: remarks || `${endorsementType} Endorsement for ${policyNo}`
    }

    console.log("=== ENDORSEMENT PAYLOAD DEBUG ===");
    console.log("Full Payload:", endorsementRequest);

    if (endorsementType === 'Return') {
      console.log("--- RETURN ENDORSEMENT BREAKDOWN ---");
      endorsementRequest.sections.forEach((section: any) => {
        // Find original index if possible, otherwise just log ID
        const originalIndex = localSections?.findIndex(s => s.sectionID === section.sectionID);
        const isSectionRemoved = softDeletedSectionIndices.includes(originalIndex);

        console.log(`Section [Index: ${originalIndex}] ID: ${section.sectionID}`);
        console.log(`  - Status: ${isSectionRemoved ? "FULL SECTION RETURN (Removed)" : "PARTIAL RETURN (Items Removed)"}`);

        if (section.riskItems && section.riskItems.length > 0) {
          console.log(`  - Risk Items Sent (${section.riskItems.length}):`);
          section.riskItems.forEach((item: any, rIdx: number) => {
            // We need to find the ORIGINAL index of this item in the local section to match user request "0.0" etc.
            // Since 'section.riskItems' here might be a filtered subset, we can't just use rIdx.
            // We'll try to find it in the original local section by ID or description.
            const originalSection = localSections?.[originalIndex];
            const originalItemIndex = originalSection?.riskItems?.findIndex((ori: any) =>
              ori.itemNo === item.itemNo && ori.smiCode === item.smiCode
            );

            console.log(`    - Item [${originalIndex}.${originalItemIndex}] (ItemNo: ${item.itemNo}) ${item.itemDescription} - Value: ${item.actualValue}`);
          });
        } else {
          console.log("  - No Risk Items in payload for this section.");
        }
      });
    }

    // Dispatch Endorsement Thunk
    dispatch(calculateEndorsementFire({ policyNo: policyNo, endorsementData: endorsementRequest }))
      .unwrap()
      .then((result) => {
        console.log("Endorsement Calculation Success:", result);
        dispatch(setCurrentCalculation(result)); // Store the result
        toast({ title: "Success", description: "Endorsement calculation saved.", variant: "default" })
        if (navigateBack) {
          setViewMode('list');
          refreshCalculations();
        }
      })
      .catch((err: any) => {
        console.error(err)
        toast({ title: "Error", description: err.message || "Endorsement calculation failed", variant: "destructive" })
      })
  }





  const formatCurrency = (amount: number | null | undefined) => {
    if (amount === null || amount === undefined) return "N/A"
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
    }).format(amount)
  }

  const renderDynamicInput = (field: any) => {
    const value = dynamicFieldValues[field.dbSectionField] || ""
    const handleChange = (val: any) => {
      setDynamicFieldValues((prev) => ({
        ...prev,
        [field.dbSectionField]: val,
      }))
    }

    switch (field.fieldType) {
      case "DATE":
        return (
          <Input
            type="date"
            value={value ? new Date(value).toISOString().split("T")[0] : ""}
            onChange={(e) => handleChange(e.target.value)}
            className="pc-dynamic-input"
            disabled={isReadOnly}
          />
        )
      case "INT":
      case "DECIMAL":
        return (
          <Input
            type="number"
            step={field.fieldType === "DECIMAL" ? "0.01" : "1"}
            value={value}
            onChange={(e) => handleChange(e.target.value)}
            className="pc-dynamic-input"
            disabled={isReadOnly}
          />
        )
      case "ENUM":
        let options: { value: string; label: string }[] = []
        if (field.minValue) {
          const values = field.minValue.split(",").map((s: string) => s.trim())
          const labels = field.maxValue ? field.maxValue.split(",").map((s: string) => s.trim()) : values
          options = values.map((v: string, i: number) => ({ value: v, label: labels[i] || v }))
        }
        return (
          <select
            className="pc-dynamic-input h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            value={value}
            onChange={(e) => handleChange(e.target.value)}
            disabled={isReadOnly}
          >
            <option value="">Select {field.fieldCode}</option>
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        )
      case "COMPUTE":
      case "INTERPOLATE":
        return (
          <Input
            value={field.defValue || value}
            readOnly
            disabled
            className="pc-dynamic-input bg-gray-100 text-gray-500"
            placeholder={field.defValue || "Auto-calculated"}
          />
        )
      case "STRING":
      default:
        return (
          <Input
            value={value}
            onChange={(e) => handleChange(e.target.value)}
            className="pc-dynamic-input"
            placeholder={field.description || `Enter ${field.fieldCode}`}
            disabled={isReadOnly}
          />
        )
    }
  }

  const isPolicyMatching = currentPolicy && (currentPolicy.policyNo === policyNo || currentPolicy.proposalNo === policyNo);



  const [showBatchTypeModal, setShowBatchTypeModal] = useState(false);

  const handleBatchEndorseClick = () => {
    if (selectedCalculations.length === 0) return;
    setShowBatchTypeModal(true);
  }

  const executeBatchEndorse = async () => {
    setShowBatchTypeModal(false); // Close modal
    if (selectedCalculations.length === 0) return;

    setBatchProgress({
      show: true,
      current: 0,
      total: selectedCalculations.length,
      currentAction: 'Preparing...',
      successCount: 0,
      failCount: 0
    });

    let success = 0;
    let fail = 0;

    for (const detailID of selectedCalculations) {
      setBatchProgress(prev => ({
        ...prev,
        current: prev.current + 1,
        currentAction: `Processing ${prev.current + 1}/${prev.total}...`
      }));

      try {
        // 1. Fetch Breakdown for details
        const breakdownResult: any = await dispatch(getPreviousPolicyFireCalculationBreakdown({ policyNo, detailID }) as any).unwrap();

        if (!breakdownResult) throw new Error("Could not fetch calculation details");

        const inputs = breakdownResult.inputs || {};
        const sectionsData = inputs.sectionInputs || [];

        // 2. Prepare Endorsement Payload
        const endorsementRequest: any = {
          proposalNo: policyNo,
          newPolicyNo: policyNo,
          originalPolicyNo: policyNo,
          endorsementType: batchEndorsementType, // Use selected batch type
          sections: sectionsData, // Copy sections
          proportionRate: currentPolicy?.proportionRate,
          exchangeRate: currentPolicy?.exRate,
          currency: currentPolicy?.exCurrency,
          coverDays: 365, // Default or calculate?
          calculatedBy: "System",
          remarks: `Batch ${batchEndorsementType} Endorsement`
        };

        // 3. Dispatch Calculation
        await dispatch(calculateEndorsementFire({ policyNo, endorsementData: endorsementRequest }) as any).unwrap();

        success++;
        setBatchProgress(prev => ({ ...prev, successCount: success }));

      } catch (error) {
        console.error(`Failed to endorse ${detailID}:`, error);
        fail++;
        setBatchProgress(prev => ({ ...prev, failCount: fail }));
      }
    }

    setBatchProgress(prev => ({ ...prev, currentAction: 'Completed!' }));
    toast({
      title: "Batch Detailed Completed",
      description: `Success: ${success}, Failed: ${fail}`,
      variant: fail > 0 ? "destructive" : "default"
    });

    // Refresh list after short delay
    setTimeout(() => {
      setBatchProgress(prev => ({ ...prev, show: false }));
      setSelectedCalculations([]);
      refreshCalculations();
    }, 2000);
  }

  const handleViewEndorsementItem = (calc: AvailableCalculation, type?: string) => {
    // If viewing an existing endorsement (not recommended for new endorsement), set the type from the item
    if (!calc.isRecommended && calc.calculationType) {
      setEndorsementType(calc.calculationType);
    } else if (type) {
      // If creating a new endorsement, use the selected type
      setEndorsementType(type);
    }
    // Fetch the calculation details using the policy breakdown endpoint
    dispatch(getPreviousPolicyFireCalculationBreakdown({ policyNo: policyNo, detailID: calc.detailID }) as any)
      .unwrap()
      .then((breakdown: any) => {
        console.log("🚀 API Response: [Endorse Item] Breakdown:", breakdown);
        console.log("🚀 API Response: [Endorse Item] Section Inputs:", breakdown?.inputs?.sectionInputs);

        if (breakdown) {
          dispatch(setCalculationBreakdown(breakdown));
          setActiveCalculationId(calc.detailID);
          setViewMode('detail');

          // DETERMINE EFFECTIVE TYPE
          const effectiveType = (calc.isRecommended ? (calc.calculationType || endorsementType) : endorsementType) || "";

          // IF ADDITION, CLEAR SECTIONS - DO NOT LOAD PREVIOUS
          if (effectiveType === 'Addition') {
            console.log("🆕 [Endorse Item] Addition type selected - Clearing sections for new entry.");
            setLocalSections([]);
            setAggregateTotals(null);
            setProRataResult(null);
          } else {
            // START EXISTING LOGIC
            // MANUALLY MAP SECTIONS TO ENSURE RENDER
            const inputs = breakdown.inputs;
            const sectionInputs = inputs?.sectionInputs;

            if (sectionInputs && Array.isArray(sectionInputs)) {
              console.log("✅ [Manual Map] Found sectionInputs:", sectionInputs.length);
              const freshSections = sectionInputs.map((s: any) => ({
                ...s,
                sectionID: s.sectionID,
                sectionName: s.sectionName,
                location: s.location ?? "",
                sectionSumInsured: s.sectionSumInsured ?? 0,
                sectionPremium: s.sectionGrossPremium ?? 0,
                sectionNetPremium: s.sectionNetPremium ?? 0,
                riskItems: s.riskItems ?? [],
                lastCalculated: breakdown.calculatedOn ?? null
              }));
              setLocalSections(freshSections);
            } else {
              console.warn("⚠️ [Manual Map] No sectionInputs found in breakdown!", inputs);
            }
            // END EXISTING LOGIC
          }
        }
      })
      .catch((err: any) => {
        console.error("❌ API Error: [Endorse Item] Failed to load details", err);
      });
  }

  const handleCreateDebitNote = (calculationId: string) => {
    navigate(`/underwritings/endorsements/edit/${policyNo}/debit-note`, {
      state: { detailID: calculationId }
    })
  }

  const handleCancel = () => {
    if (viewMode === 'detail') {
      setViewMode('list');
      setLocalSections(null); // Optional: clear local detail state
      dispatch(setCurrentCalculation(null)); // Optional: clear current calc from redux
      setActiveCalculationId(null);
    } else {
      navigate("/underwritings/endorsements")
    }
  }

  if (viewMode === 'list') {
    return (
      <>
        {/* Batch Renewal Progress - Premium Animated UI */}
        {batchProgress.show && (
          <div className="fixed inset-0 bg-white/80 backdrop-blur-md flex items-center justify-center z-50 pl-60 animate-in fade-in duration-300">
            <div className="bg-white rounded-3xl p-10 max-w-lg w-full shadow-[0_20px_50px_rgba(0,0,0,0.1)] border border-gray-100 transform transition-all animate-in zoom-in-95 duration-500 relative overflow-hidden">

              {/* Decorative Background Elements */}
              <div className="absolute top-0 right-0 w-64 h-64 bg-blue-50 rounded-full blur-3xl -z-10 opacity-60 translate-x-1/2 -translate-y-1/2"></div>
              <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-50 rounded-full blur-3xl -z-10 opacity-60 -translate-x-1/2 translate-y-1/2"></div>

              <div className="text-center relative z-10">

                {/* Visual Centerpiece: Data Processing Hub */}
                <div className="mb-10 flex justify-center items-center">
                  <div className="relative w-32 h-32 flex items-center justify-center">

                    {/* Ring 1: Outer Dashed Spinner (Slow) */}
                    <div className="absolute inset-0 rounded-full border border-dashed border-gray-200 animate-[spin_10s_linear_infinite]"></div>

                    {/* Ring 2: Dynamic Blue Ring (Medium) */}
                    <div className="absolute inset-2 rounded-full border-2 border-transparent border-t-blue-500 border-r-blue-400 opacity-80 animate-[spin_3s_linear_infinite]"></div>

                    {/* Ring 3: Counter-Rotating Purple Arc (Fast) */}
                    <div className="absolute inset-4 rounded-full border-2 border-transparent border-b-purple-500 border-l-purple-400 opacity-80 animate-[spin_2s_linear_infinite_reverse]"></div>

                    {/* Central Icon Container */}
                    <div className="relative w-16 h-16 bg-white rounded-xl shadow-sm flex items-center justify-center border border-gray-100">
                      <FileText className="w-8 h-8 text-blue-600" strokeWidth={1.5} />

                      {/* Scanning Beam Effect */}
                      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-blue-400/20 to-transparent w-full h-1/2 animate-[pulse_2s_ease-in-out_infinite] translate-y-full"></div>
                    </div>

                    {/* Floating Particles (CSS) */}
                    <div className="absolute top-0 right-2 w-2 h-2 bg-blue-400 rounded-full animate-bounce delay-100"></div>
                    <div className="absolute bottom-2 left-2 w-2 h-2 bg-purple-400 rounded-full animate-bounce delay-300"></div>
                  </div>
                </div>

                {/* Status Text Area */}
                <div className="space-y-2 mb-8">
                  <h3 className="text-2xl font-bold text-gray-900 tracking-tight">
                    Endorsing Policies
                  </h3>
                  <p className="text-gray-500 text-sm font-medium animate-pulse flex items-center justify-center gap-2">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    {batchProgress.currentAction}
                  </p>
                </div>

                {/* Tech-Style Progress Bar */}
                <div className="mb-8 relative group">
                  <div className="flex justify-between text-xs font-semibold text-gray-400 mb-2 uppercase tracking-wider">
                    <span>Progress</span>
                    <span>{Math.round((batchProgress.current / batchProgress.total) * 100)}%</span>
                  </div>

                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden relative">
                    <div
                      className="absolute top-0 left-0 h-full bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 transition-all duration-500 ease-out rounded-full"
                      style={{ width: `${(batchProgress.current / batchProgress.total) * 100}% ` }}
                    >
                      <div className="absolute inset-0 bg-white/30 animate-[shimmer_2s_infinite]"></div>
                    </div>
                  </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-green-50/50 rounded-2xl p-4 border border-green-100/50 flex flex-col items-center justify-center transition-transform hover:scale-[1.02]">
                    <div className="text-2xl font-bold text-green-700 mb-1">{batchProgress.successCount}</div>
                    <div className="text-xs font-medium text-green-600 uppercase tracking-wide flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Successful
                    </div>
                  </div>

                  <div className="bg-red-50/50 rounded-2xl p-4 border border-red-100/50 flex flex-col items-center justify-center transition-transform hover:scale-[1.02]">
                    <div className="text-2xl font-bold text-red-700 mb-1">{batchProgress.failCount}</div>
                    <div className="text-xs font-medium text-red-600 uppercase tracking-wide flex items-center gap-1">
                      <XCircle className="w-3 h-3" /> Failed
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </div>
        )}

        {/* List View Content */}
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold">Available Endorsement Calculations</h2>
            <div className="flex gap-2 items-center">
              <div className="w-48">

                <select
                  className={`h-10 w-full rounded-md border px-3 py-2 text-sm font-medium ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 transition-colors ${getEndorsementColorClass(endorsementType)}`}
                  value={endorsementType}
                  onChange={(e) => setEndorsementType(e.target.value)}
                  disabled={isReadOnly}
                >
                  <option value="" disabled className="bg-white text-gray-500">Select Endorsement Type</option>
                  {endorsementTypes && endorsementTypes.length > 0 ? (
                    endorsementTypes.map((type: string) => (
                      <option key={type} value={type} className="bg-white text-black">{type}</option>
                    ))
                  ) : (
                    <option value="" disabled>No types available</option>
                  )}
                </select>
              </div>

              {/*               {!isReadOnly && (
                <Button
                  onClick={handleBatchEndorseClick}
                  disabled={selectedCalculations.length === 0 || sectionsLoading}
                >
                  {sectionsLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Endorse Selected ({selectedCalculations.length})
                </Button>
              )}
 */}              <Button variant="outline" onClick={() => navigate(-1)}>Back</Button>

            </div>
          </div>

          <div className="border rounded-lg overflow-hidden bg-white shadow-sm max-h-[500px] overflow-y-auto relative custom-scrollbar">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-100 uppercase text-xs font-semibold text-gray-700 sticky top-0 z-10 shadow-sm">
                <tr>
                  <th className="p-3 w-10">
                    {!isReadOnly && (
                      <input
                        type="checkbox"
                        onChange={(e) => {
                          if (e.target.checked) {
                            // Only select items that are "Calculations" (endorseable)
                            const selectableItems = memoizedDisplayList.filter(c => c.isRecommended);
                            setSelectedCalculations(selectableItems.map(c => c.detailID));
                          } else {
                            setSelectedCalculations([]);
                          }
                        }}
                        checked={
                          memoizedDisplayList.filter(c => c.isRecommended).length > 0 &&
                          selectedCalculations.length === memoizedDisplayList.filter(c => c.isRecommended).length
                        }
                      />
                    )}
                  </th>
                  <th className="p-3">Reference/Cert No</th>
                  <th className="p-3">Calculated On</th>
                  <th className="p-3">Type</th>
                  <th className="p-3 text-right">Sum Insured</th>
                  <th className="p-3 text-right">Premium</th>
                  <th className="p-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {loading.fetchPolicies || !endorsementTypes || endorsementTypes.length === 0 ? (
                  <tr><td colSpan={7} className="p-4 text-center">Loading available calculations...</td></tr>
                ) : (
                  memoizedDisplayList.length === 0 ? (
                    <tr><td colSpan={7} className="p-4 text-center text-gray-500">No available calculations found.</td></tr>
                  ) : (
                    memoizedDisplayList.map((calc) => (
                      <tr key={calc.detailID} className="hover:bg-gray-50">
                        <td className="p-3">
                          {!isReadOnly && calc.isRecommended && (
                            <input
                              type="checkbox"
                              checked={selectedCalculations.includes(calc.detailID)}
                              onChange={() => handleSelectCalculation(calc.detailID)}
                            />
                          )}
                        </td>
                        <td className="p-3 font-medium">{calc.certOrDocNo}</td>
                        <td className="p-3">{new Date(calc.calculatedOn).toLocaleDateString()}</td>
                        <td className="p-3">
                          <span className={`px-2 py-1 rounded text-xs font-medium ${calc.calculationType === 'Addition' ? 'bg-green-100 text-green-800' :
                            calc.calculationType === 'Deletion' ? 'bg-red-100 text-red-800' :
                              calc.calculationType === 'Cancellation' ? 'bg-red-200 text-red-900' :
                                calc.calculationType === 'Extension' ? 'bg-indigo-100 text-indigo-800' :
                                  calc.calculationType === 'Rate Change' ? 'bg-orange-100 text-orange-800' :
                                    calc.calculationType === 'Substitution' ? 'bg-purple-100 text-purple-800' :
                                      calc.calculationType === 'Amendment' ? 'bg-yellow-100 text-yellow-800' :
                                        calc.isRecommended ? 'bg-blue-100 text-blue-800' :
                                          'bg-gray-100 text-gray-800'
                            }`}>
                            {calc.calculationType}
                          </span>
                        </td>
                        <td className="p-3 text-right">{calc.totalSumInsured?.toLocaleString()}</td>
                        <td className="p-3 text-right">{calc.totalPremium?.toLocaleString()}</td>
                        <td className="p-3 text-center">
                          <div className="flex gap-2 justify-center">
                            <Button
                              size="sm"
                              variant={calc.isRecommended ? "default" : "secondary"}
                              onClick={() => handleViewEndorsementItem(calc, endorsementType)}
                              disabled={calc.isRecommended && !endorsementType}
                            >
                              {calc.isRecommended ? 'Endorse' : 'View'}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleCreateDebitNote(calc.detailID)}
                            >
                              Debit Note
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )
                )}
              </tbody>
            </table>
          </div>

          {/* Batch Type Selection Modal */}
          {showBatchTypeModal && (
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[60]">
              <div className="bg-white rounded-lg p-6 w-full max-w-sm shadow-xl animate-in zoom-in-95 duration-200">
                <h3 className="text-lg font-bold mb-4">Select Endorsement Type</h3>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Endorsement Type</Label>
                    <select
                      className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      value={batchEndorsementType}
                      onChange={(e) => setBatchEndorsementType(e.target.value)}
                    >
                      {endorsementTypes && endorsementTypes.length > 0 ? (
                        endorsementTypes.map((type: string) => (
                          <option key={type} value={type}>{type}</option>
                        ))
                      ) : (
                        <option value="" disabled>No types available</option>
                      )}
                    </select>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <Button variant="outline" onClick={() => setShowBatchTypeModal(false)}>Cancel</Button>
                    <Button onClick={executeBatchEndorse}>Confirm Endorse</Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </>
    )
  }

  if (loading?.fetchPolicy || loading?.fetchPolicies || !currentPolicy || !isPolicyMatching) {
    console.log("🔒 Loader Active:", {
      fetchPolicy: loading?.fetchPolicy,
      fetchPolicies: loading?.fetchPolicies,
      noCurrentPolicy: !currentPolicy,
      notMatching: !isPolicyMatching,
      currentPolicyNo: currentPolicy?.policyNo,
      currentProposalNo: currentPolicy?.proposalNo,
      urlPolicyNo: policyNo,
      loadingSubRisks,
      viewMode
    });
    return (
      <div className="flex items-center justify-center h-screen w-full bg-white">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-12 w-12 animate-spin text-indigo-600" />
          <p className="text-gray-500 font-medium">Loading Policy & Risk Data...</p>
        </div>
      </div>
    )
  }


  // For Addition, we don't want to show the PREVIOUS policy's breakdown.
  // We only show breakdown if we have a NEW currentCalculation for this addition.
  const breakdown = (endorsementType === 'Addition' && !currentCalculation)
    ? null
    : (normalizedBreakdown || calculationBreakdown)









  return (
    <>
      <div className="pc-container">

        <div className="pc-header-container mb-8">
          <div className="pc-header flex justify-between items-center pb-4 border-b border-gray-200">
            <div>
              <h1>Endorsement Calculator {activeCalculationId ? "(Edit)" : "(New)"}</h1>
            </div>
            <div className="pc-header-actions">
              <Button onClick={handleCancel} variant="outline">
                {isReadOnly ? "Back" : "Cancel"}
              </Button>
              {endorsementType === 'Reveral' ? (
                <Button
                  onClick={handleReversal}
                  disabled={loading?.calculate || !activeCalculationId}
                  className="bg-red-600 hover:bg-red-700 text-white"
                >
                  {loading?.calculate ? "Reversing..." : "Reverse Endorsement"}
                </Button>
              ) : !isReadOnly && (
                <>
                  <Button
                    onClick={() => handleCalculate(false)}
                    disabled={loading?.calculate || !!currentCalculation}
                  >
                    {loading?.calculate ? "Calculating..." : currentCalculation ? "Calculated" : "Calculate"}
                  </Button>
                  <Button
                    onClick={() => handleCalculate(true)}
                    disabled={loading?.calculate}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    Save
                  </Button>
                </>
              )}
            </div>
          </div>

          <div className="pc-policy-header-grid">
            <div className="pc-policy-header-item">
              <Label>Policy No</Label>
              <Input value={currentPolicy.policyNo} disabled />
            </div>
            <div className="pc-policy-header-item">
              <Label>Product</Label>
              <Input value={currentProduct?.productName || "N/A"} disabled />
            </div>
            <div className="pc-policy-header-item">
              <Label>Insured</Label>
              <Input value={`${currentPolicy.insSurname} ${currentPolicy.insFirstname} `} disabled />
            </div>
            <div className="pc-policy-header-item">
              <Label>Start Date</Label>
              <Input value={new Date(currentPolicy.startDate).toLocaleDateString()} disabled />
            </div>
            <div className="pc-policy-header-item">
              <Label>End Date</Label>
              <Input value={new Date(currentPolicy.endDate).toLocaleDateString()} disabled />
            </div>
            <div className="pc-policy-header-item">
              <Label className={`font-bold ${endorsementType ? getEndorsementColorClass(endorsementType).split(' ')[1] : 'text-gray-700'}`}>
                Endorsement Type *
              </Label>
              <select
                value={endorsementType}
                onChange={(e) => setEndorsementType(e.target.value)}
                disabled={true}
                className={`h-10 w-full rounded-md border px-3 py-2 text-sm font-semibold ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-100 transition-colors ${getEndorsementColorClass(endorsementType)}`}
              >
                <option value="" disabled className="bg-white text-gray-500">Select Type</option>
                {endorsementTypes && endorsementTypes.length > 0 ? (
                  endorsementTypes.map((type: string) => (
                    <option key={type} value={type} className="bg-white text-black">{type}</option>
                  ))
                ) : (
                  <option value="" disabled>No types available</option>
                )}
              </select>
            </div>
            {endorsementType === 'Reduction' && (
              <>
                <div className="pc-policy-header-item">
                  <Label>Detail Start Date</Label>
                  <Input
                    type="date"
                    // Viewing existing reduction: use its Breakdown start date.
                    // Creating new reduction: use Current Active Calc start date (or Policy start if none).
                    value={calculationBreakdown?.inputs?.startDate ? new Date(calculationBreakdown.inputs.startDate).toISOString().split('T')[0] : (currentCalculation?.inputs?.startDate ? new Date(currentCalculation.inputs.startDate).toISOString().split('T')[0] : (currentPolicy?.startDate ? new Date(currentPolicy.startDate).toISOString().split('T')[0] : ''))}
                    disabled={true}
                    className="bg-gray-100 text-gray-500"
                  />
                </div>
                <div className="pc-policy-header-item">
                  <Label>New End Date <span className="text-red-500">*</span></Label>
                  <Input
                    type="date"
                    // Validation against Policy Limits for now, but defaults to Calculation dates
                    max={currentPolicy?.endDate ? new Date(currentPolicy.endDate).toISOString().split('T')[0] : undefined}
                    min={currentPolicy?.startDate ? new Date(currentPolicy.startDate).toISOString().split('T')[0] : undefined}
                    // Default to CURRENT CALCULATION END DATE, not policy end date.
                    value={extensionEndDate || (calculationBreakdown?.inputs?.endDate ? new Date(calculationBreakdown.inputs.endDate).toISOString().split('T')[0] : new Date(calculationBreakdown.inputs.endDate).toISOString().split('T')[0])}
                    onChange={(e) => {
                      const selectedDate = new Date(e.target.value);

                      const baseEndDateValue = calculationBreakdown?.inputs?.endDate;
                      const baseStartDateValue = calculationBreakdown?.inputs?.startDate;

                      const limitEndDate = baseEndDateValue ? new Date(baseEndDateValue) : new Date();
                      const limitStartDate = baseStartDateValue ? new Date(baseStartDateValue) : new Date();

                      // Prevent selecting dates after the policy/calculation end date (Reduction means earlier)
                      if (selectedDate > limitEndDate) {
                        toast({
                          title: "Invalid Date",
                          description: "Reduction end date cannot be after the current period end date. Use Extension instead.",
                          variant: "destructive"
                        });
                        return;
                      }

                      // Prevent selecting dates before the start date
                      if (selectedDate < limitStartDate) {
                        toast({
                          title: "Invalid Date",
                          description: "Reduction end date cannot be before the period start date.",
                          variant: "destructive"
                        });
                        return;
                      }

                      setExtensionEndDate(e.target.value);

                      const start = limitStartDate;
                      const end = new Date(e.target.value);
                      const diffTime = Math.abs(end.getTime() - start.getTime());
                      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                      setCoverDays(diffDays);
                    }}
                    disabled={isReadOnly}
                    className="h-10"
                  />
                </div>
              </>
            )}
            {endorsementType === 'Extension' && (
              <>
                <div className="pc-policy-header-item">
                  <Label>Detail Start Date</Label>
                  <Input
                    type="date"
                    // If we are VIEWING an Extension, use its Start Date (stable).
                    // If we are creating a NEW Extension (from Policy/Other), use its End Date as our Start.
                    value={(() => {
                      const curType = calculationBreakdown?.calculationType || currentCalculation?.calculationType;
                      const isExtensionCalc = curType && curType.toLowerCase() === 'extension';

                      if (isExtensionCalc && calculationBreakdown?.inputs?.startDate) {
                        return new Date(calculationBreakdown.inputs.startDate).toISOString().split('T')[0];
                      }
                      const baseEndDate = calculationBreakdown?.inputs?.endDate || currentPolicy?.endDate;
                      return baseEndDate ? new Date(baseEndDate).toISOString().split('T')[0] : '';
                    })()}
                    disabled={true}
                    className="bg-gray-100 text-gray-500"
                  />
                </div>
                <div className="pc-policy-header-item">
                  <Label>New Extension Date <span className="text-red-500">*</span></Label>
                  <Input
                    type="date"
                    min={new Date(calculationBreakdown?.inputs?.endDate).toISOString().split('T')[0]}
                    value={extensionEndDate || (calculationBreakdown?.inputs?.endDate ? new Date(calculationBreakdown.inputs.endDate).toISOString().split('T')[0] : new Date(calculationBreakdown?.inputs?.endDate).toISOString().split('T')[0])}
                    onChange={(e) => {
                      const selectedDate = new Date(e.target.value);
                      const policyEndDate = new Date(calculationBreakdown?.inputs?.endDate);

                      // Prevent selecting dates before the policy end date
                      if (selectedDate < policyEndDate) {
                        toast({
                          title: "Invalid Date",
                          description: "Extension date must be after the current policy end date.",
                          variant: "destructive"
                        });
                        return;
                      }

                      setExtensionEndDate(e.target.value);

                      // Calculate coverDays logic mirror UI above
                      const curType = calculationBreakdown?.calculationType || currentCalculation?.calculationType;
                      const isExtensionCalc = curType && curType.toLowerCase() === 'extension';

                      let start;
                      if (isExtensionCalc && calculationBreakdown?.inputs?.startDate) {
                        start = new Date(calculationBreakdown.inputs.startDate);
                      } else {
                        // If new extension, start from previous end date
                        const baseEndDate = calculationBreakdown?.inputs?.endDate || currentPolicy?.endDate;
                        start = baseEndDate ? new Date(baseEndDate) : new Date();
                      }

                      const end = new Date(e.target.value);
                      const diffTime = Math.abs(end.getTime() - start.getTime());
                      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                      setCoverDays(diffDays);
                    }}
                    disabled={isReadOnly}
                    className="h-10"
                  />
                </div>
              </>
            )}
          </div>

          {/* Dynamic Sub-Risk Fields Input Grid */}
          {subRiskFields.filter(f => f.dbHistoryField && f.dbHistoryField !== "-").length > 0 && (
            <>
              <div className="pc-policy-header-grid">
                {(showAllFields
                  ? subRiskFields.filter(f => f.dbHistoryField && f.dbHistoryField !== "-")
                  : subRiskFields.filter(f => f.dbHistoryField && f.dbHistoryField !== "-").slice(0, 10)
                ).map((field, index) => (
                  <div key={`${field.codeID} -${index} `} className="pc-policy-header-item">
                    <Label>
                      {field.fieldCode}
                    </Label>
                    {renderDynamicInput(field)}
                  </div>
                ))}
              </div>
              {subRiskFields.filter(f => f.dbHistoryField && f.dbHistoryField !== "-").length > 10 && (
                <div className="flex justify-center mt-4 mb-4">
                  <Button
                    variant="outline"
                    onClick={() => setShowAllFields(!showAllFields)}
                    className="text-primary"
                  >
                    {showAllFields ? "Show Less" : `Show ${subRiskFields.filter(f => f.dbHistoryField && f.dbHistoryField !== "-").length - 10} More Fields`}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>


        {error?.calculate && <div className="pc-error-message">{error.calculate}</div>}
        {success?.calculate && <div className="pc-success-message">Calculation completed successfully!</div>}

        <div className="pc-content">
          {/* Sections Panel */}
          <div className="pc-sections-panel">
            <div className="pc-sections-header">
              <h3>
                Sections (
                {localSectionsSummary?.sections && localSectionsSummary.length > 0
                  ? getLatestSectionSummaries(localSectionsSummary).length
                  : (localSections && localSections.length) || 0}
                {/* Removed sections.length fallback */})

              </h3>
              {(!isReadOnly && endorsementType === 'Addition') && (
                <Button onClick={handleAddSection} size="sm">
                  Add Section
                </Button>
              )}
            </div>

            {(() => {
              const summaryList = localSectionsSummary?.sections ? getLatestSectionSummaries(localSectionsSummary) : null
              const listToRender =
                localSections && localSections.length > 0
                  ? localSections
                  : summaryList && summaryList.length > 0
                    ? summaryList
                    : [] // Changed from sections to []

              if (sectionsLoading) {
                return (
                  <div className="pc-no-sections pc-loading-sections">
                    <p>Loading sections… {sectionsLoading}</p>
                  </div>
                )
              }

              if (!listToRender || listToRender.length === 0) {
                return (
                  <div className="pc-no-sections">
                    <p>No sections added yet. Click "Add Section" to begin.</p>
                  </div>
                )
              }

              // --- TABLE UI START ---
              return (
                <div className="pc-sections-table-wrap">
                  <table className="pc-sections-table" role="table" aria-label="Sections">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Section Name</th>
                        <th>Location</th>
                        <th>Sum Insured</th>
                        <th>Premium</th>
                        <th>Last Calculated</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {listToRender.map((section: any, index) => {
                        const id = index
                        const name = section.sectionName ?? "Unnamed Section"
                        const location = section.location ?? ""
                        /* const itemCount = (calculatedRiskMap[id] ?? section.riskItemCount ?? section.riskItems?.length ?? 0) || 0 */
                        const sumInsured = section.sectionSumInsured ?? section.sectionSumInsured ?? 0
                        const premium = section.sectionGrossPremium ?? section.sectionPremium ?? 0
                        const lastCalc = section.lastCalculated ?? null

                        const isSoftDeleted = softDeletedSectionIndices.includes(index);
                        const rowClass = isSoftDeleted ? "pc-section-row opacity-50 line-through bg-gray-100" : "pc-section-row";

                        return (
                          <tr key={index} className={rowClass}>
                            <td>{index + 1}</td>
                            <td>{name}</td>
                            <td>{location || "N/A"}</td>
                            <td>{formatCurrency(sumInsured)}</td>
                            <td>{formatCurrency(premium)}</td>
                            <td>{lastCalc ? new Date(lastCalc).toLocaleString() : "—"}</td>
                            <td>
                              <div style={{ display: "flex", gap: 8 }}>
                                <Button onClick={() => handleEditSection(String(index))} size="sm" variant="outline" disabled={isSoftDeleted}>
                                  {isReadOnly ? "View" : "Edit"}
                                </Button>
                                {(!isReadOnly && (endorsementType === 'Cancellation' || endorsementType === 'Deletion' || endorsementType === 'Return')) && (
                                  <Button
                                    onClick={() => handleDeleteSection(id)}
                                    size="sm"
                                    variant={isSoftDeleted ? "default" : "outline"} // Highlight Undo
                                    className={isSoftDeleted ? "bg-blue-600 hover:bg-blue-700 text-white" : "pc-delete-btn"}
                                  >
                                    {isSoftDeleted ? "Undo" : "Delete"}
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )
              // --- TABLE UI END ---
            })()}

            {aggregateTotals && (
              <>
                <br />
                <div className="pc-sections-summary">
                  <h3>Sections Totals</h3>

                  <div className="pc-results-grid">
                    <div className="pc-result-item">
                      <Label>Total Sum Insured</Label>
                      <div className="pc-result-value">{formatCurrency(aggregateTotals.totalSumInsured)}</div>
                    </div>
                    <div className="pc-result-item">
                      <Label>Total Aggregate Premium</Label>
                      <div className="pc-result-value">{formatCurrency(aggregateTotals?.totalAggregatePremium)}</div>
                    </div>
                    <div className="pc-result-item">
                      <Label>Section Count</Label>
                      <div className="pc-result-value">{aggregateTotals?.sectionCount}</div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Adjustments panel */}
          <div className="pc-adjustments-panel">
            <h3 style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Policy Adjustments</span>
              <button
                className="link-btn"
                onClick={() => setAdjCollapse(!adjCollapse)}
                aria-label={adjCollapse ? "Expand item" : "Collapse item"}
              >
                {adjCollapse ? "Expand ▾" : "Collapse ▴"}
              </button>
            </h3>
            {!adjCollapse &&
              <div className="pc-adjustments-grid">
                <div className="pc-adjustment-section">
                  <h4>Discounts</h4>
                  {adjustmentOptions?.proposalLevelAdjustments
                    ?.filter((n: string) => n.toUpperCase().includes("DISCOUNT"))
                    .map((name: string) => {
                      const key = name.toUpperCase().includes("OTHER DISCOUNT")
                        ? "otherDiscountsRate"
                        : name.toLowerCase().replace(/[^a-z0-9]/g, "") + "Rate";

                      // Specific mapping for known keys if they appear in proposal level
                      if (name.toUpperCase().includes("SPECIAL")) { /* key = 'specialDiscountRate' */ }

                      return (
                        <div className="pc-adjustment-field" key={key}>
                          <Label htmlFor={key}>{name} (%)</Label>
                          <Input
                            id={key}
                            type="number"
                            min="0"
                            max="100"
                            step="0.01"
                            value={(adjustments as any)[key] || 0}
                            onChange={(e) => setAdjustments((prev) => ({ ...prev, [key]: Number(e.target.value) }))}
                            disabled={isReadOnly}
                          />
                        </div>
                      )
                    })}
                  <div style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 8 }}>
                    <Label htmlFor="coverDaysSmall">Cover Days</Label>
                    <Input
                      id="coverDaysSmall"
                      type="number"
                      min="0"
                      step="1"
                      value={coverDays}
                      onChange={(e) => setCoverDays(Number(e.target.value || 0))}
                      style={{ width: 120 }}
                      disabled
                    />
                    <div style={{ fontSize: 12, color: "#666" }}>Used for pro-rata calculation</div>
                  </div>

                </div>

                <div className="pc-adjustment-section">
                  <h4>Loadings</h4>
                  {adjustmentOptions?.proposalLevelAdjustments
                    ?.filter((n: string) => n.toUpperCase().includes("LOADING"))
                    .map((name: string) => {
                      const key = name.toUpperCase().includes("OTHER LOADING")
                        ? "otherLoadingsRate"
                        : name.toLowerCase().replace(/[^a-z0-9]/g, "") + "Rate";
                      return (
                        <div className="pc-adjustment-field" key={key}>
                          <Label htmlFor={key}>{name} (%)</Label>
                          <Input
                            id={key}
                            type="number"
                            min="0"
                            max="100"
                            step="0.01"
                            value={(adjustments as any)[key] || 0}
                            onChange={(e) => setAdjustments((prev) => ({ ...prev, [key]: Number(e.target.value) }))}
                            disabled={isReadOnly}
                          />
                        </div>
                      )
                    })}
                  <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
                    {!isReadOnly && (
                      <Button onClick={handleApplyPolicyAdjustments} size="sm" variant="outline">
                        Apply Policy Adjustments
                      </Button>
                    )}
                    {/*             <Button onClick={handleApplyAndCalculate} size="sm">
              Apply & Calculate Policy
            </Button>
 */}{" "}
                    {!isReadOnly && (
                      <Button onClick={handleCalculateProRata} size="sm" variant="outline">
                        Calculate Pro-Rata
                      </Button>
                    )}
                    {/*             <Button onClick={handleProRataAndCalculate} size="sm">
              Pro-Rata & Calculate Policy
            </Button>
 */}{" "}
                  </div>

                </div>
              </div>
            }
            {/* Show policy-adjustments response (if present) */}
            {(calculationBreakdown?.calculationSteps?.proposalAdjustments?.discountsApplied.length > 0 || calculationBreakdown?.calculationSteps?.proposalAdjustments?.loadingsApplied.length > 0 || proposalAdjustmentsResult) && (
              <div className="pc-proposal-adjustments-card">
                <div className="pc-card-header">
                  <h4>Policy Adjustments</h4>
                  <span className="pc-badge success">Applied</span>
                </div>

                <div className="pc-card-body pc-two-column">
                  <div className="pc-summary-column">
                    <div className="pc-summary-row">
                      <span className="pc-label">Starting Premium</span>
                      <span className="pc-value">{formatCurrency(proposalAdjustmentsResult?.startingPremium || aggregateTotals?.totalAggregatePremium)}</span>
                    </div>
                    <div className="pc-summary-row">
                      <span className="pc-label">Net Premium Due</span>
                      <span className="pc-value pc-highlight">{formatCurrency(proposalAdjustmentsResult?.netPremiumDue)}</span>
                    </div>
                    <div className="pc-divider"></div>
                    <div className="pc-mini-grid">
                      <div className="pc-mini-item">
                        <span className="pc-mini-label">Discounts</span>
                        <span className="pc-mini-value">{formatCurrency(proposalAdjustmentsResult?.otherDiscountsAmount)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Pro Rata Result Card */}
            {(proRataResult) && (
              <div className="pc-pro-rata-card">
                <div className="pc-card-header">
                  <h4>Pro-Rata</h4>
                  <span className={`pc - badge ${(proRataResult?.isProRated) ? "info" : "muted"} `}>
                    {(proRataResult?.isProRated) ? "Pro-Rated" : "Not Pro-Rated"}
                  </span>
                </div>
                <div className="pc-card-body pc-pro-rata-grid">
                  <div className="pc-pr-row">
                    <span className="pc-pr-label">Base Net Premium</span>
                    <span className="pc-pr-value">{formatCurrency(proRataResult?.netPremiumDue)}</span>
                  </div>
                  <div className="pc-pr-row">
                    <span className="pc-pr-label">Pro-Rata Premium</span>
                    <span className="pc-pr-value">{formatCurrency(proRataResult?.proRataPremium)}</span>
                  </div>
                  <div className="pc-pr-row">
                    <span className="pc-pr-label">Cover Days</span>
                    <span className="pc-pr-value">{proRataResult?.coverDays}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {endorsementType === 'Reveral' ? (
            <div className="flex gap-4 w-full">
              <Button
                onClick={handleReversal}
                disabled={loading?.calculate || !activeCalculationId}
                className="w-full bg-red-600 hover:bg-red-700 text-white"
              >
                {loading?.calculate ? "Reversing..." : "Reverse Endorsement"}
              </Button>
            </div>
          ) : !isReadOnly && (
            <div className="flex gap-4 w-full">
              <Button
                onClick={() => handleCalculate(false)}
                disabled={loading?.calculate || !!currentCalculation || !localSections || localSections.length === 0}
                className="w-full"
              >
                {loading?.calculate ? "Calculating..." : currentCalculation ? "Calculated" : "Calculate"}
              </Button>
              <Button
                onClick={() => handleCalculate(true)}
                disabled={loading?.calculate || !localSections || localSections.length === 0}
                className="bg-green-600 hover:bg-green-700 w-full"
              >
                Save
              </Button>
            </div>
          )}

          {/* Calculation Results & Breakdown */}
          {/* Calculation Results & Breakdown */}
          {(currentCalculation || breakdown) && (
            <div className="pc-calculation-results">
              <div className="pc-results-header">
                <h3>Calculation Results</h3>
                {breakdown && (
                  <Button onClick={() => setShowDetailedBreakdown(!showDetailedBreakdown)} variant="outline" size="sm">
                    {showDetailedBreakdown ? "Show Summary" : "Show Detailed Breakdown"}
                  </Button>
                )}
              </div>

              {!showDetailedBreakdown ? (
                <div className="pc-results-grid">
                  <div className="pc-result-item">
                    <Label>Total Sum Insured</Label>
                    <div className="pc-result-value">
                      {formatCurrency(
                        currentCalculation?.totalSumInsured ||
                        breakdown?.calculationSteps?.sectionCalculations?.reduce((sum: number, section: any) =>
                          sum + (section.sectionSumInsured ||
                            section.riskItemCalculations?.items?.reduce((isum: number, item: any) => isum + (item.actualValue || 0), 0) || 0
                          ), 0) || 0
                      )}
                    </div>
                  </div>
                  <div className="pc-result-item">
                    <Label>Total Premium</Label>
                    <div className="pc-result-value">
                      {formatCurrency(
                        currentCalculation?.totalPremium ||
                        breakdown?.calculationSteps?.sectionCalculations?.reduce((sum: number, section: any) =>
                          sum + (section.sectionPremium || section.sectionGrossPremium ||
                            section.riskItemCalculations?.items?.reduce((isum: number, item: any) => isum + (item.actualPremium || 0), 0) || 0
                          ), 0) || 0
                      )}
                    </div>
                  </div>
                  <div className="pc-result-item">
                    <Label>Net Premium</Label>
                    <div className="pc-result-value">
                      {formatCurrency(
                        currentCalculation?.netPremium ||
                        breakdown?.proposalAdjustments?.finalNetPremium ||
                        breakdown?.calculationSteps?.proposalAdjustments?.finalNetPremium ||
                        breakdown?.calculationSteps?.sectionCalculations?.reduce((sum: number, section: any) => sum + (section.sectionNetPremium || 0), 0) || 0
                      )}
                    </div>
                  </div>
                  <div className="pc-result-item">
                    <Label>Pro-Rata Premium</Label>
                    <div className="pc-result-value">
                      {formatCurrency(
                        currentCalculation?.proRataPremium ||
                        breakdown?.calculationSteps?.proRataCalculations?.proRataPremium ||
                        0
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                breakdown && (
                  <div className="pc-detailed-breakdown">
                    {/* Section Calculations */}
                    {breakdown.calculationSteps?.sectionCalculations?.map((sectionCalc: any) => (
                      <div key={sectionCalc.sectionID} className="pc-breakdown-section">
                        <h4>Section: {sectionCalc.sectionName}</h4>
                        <div className="pc-items-breakdown">
                          <h5>Risk Items Calculation</h5>
                          <div className="pc-items-table">
                            <table>
                              <thead>
                                <tr>
                                  <th>Item</th>
                                  <th>Description</th>
                                  <th>Actual Value</th>
                                  <th>Premium</th>
                                  <th>Net Premium</th>
                                </tr>
                              </thead>
                              <tbody>
                                {sectionCalc.riskItemCalculations?.items?.length > 0 ? (
                                  sectionCalc.riskItemCalculations.items.map((item: any) => (
                                    <tr key={`${item.smiCode || ""} -${item.itemNo} `}>
                                      <td>{item.itemNo}</td>
                                      <td>{item.itemDescription}</td>
                                      <td>{formatCurrency(item.actualValue)}</td>
                                      <td>{formatCurrency(item.actualPremium)}</td>
                                      <td className="pc-highlight">{formatCurrency(item.netPremiumAfterDiscounts)}</td>
                                    </tr>
                                  ))
                                ) : (
                                  <tr>
                                    <td colSpan={5} className="text-center py-4 text-muted-foreground p-4 text-gray-500">
                                      No risk items details available.
                                    </td>
                                  </tr>
                                )}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              )}
            </div>
          )}
        </div>

      </div >

      <EndorsementSectionModal
        isOpen={showAddSectionModal}
        onClose={() => setShowAddSectionModal(false)}
        onSave={handleSaveSection}
        section={
          editingSectionId != null
            ? localSections &&
            localSections.find(
              (s: any, index: any) => index === Number(editingSectionId) || s.sectionID === editingSectionId,
            )
            : undefined
        }
        productId={currentPolicy?.productID || ""}
        subRiskFields={subRiskFields}
        endorsementType={endorsementType}
        isReadOnly={isReadOnly || endorsementType === 'Extension'}
        initialSoftDeletedIndices={editingSectionId != null ? softDeletedRiskItems[Number(editingSectionId)] || [] : []}
      />
    </>
  )
}

export default EndorsementCalculator;
