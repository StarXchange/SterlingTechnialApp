//@ts-nocheck
//@ts-nocheck

import { useEffect, useRef, useState } from "react"
import { useDispatch, useSelector } from "react-redux"
import type { AppDispatch } from "../../../features/store"
import { useNavigate, useParams, useOutletContext } from "react-router-dom"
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
  setCurrentPolicy,
  getMotorCalculations,
} from "../../../features/reducers/underwriteReducers/underwritingSlice"
import { getAllProducts } from "../../../features/reducers/productReducers/productSlice"
import { Button } from "../../ui/new-button"
import Input from "../../ui/Input"
import { Label } from "../../ui/label"
import { AddPolicySectionModal } from "../Modals/AddPolicySectionModal"
import type {
  PolicySection,
  CompletePolicyCalculationRequest,
  PolicyAdjustments,
  PolicyAggregateTotals,
} from "../../../types/underwriting"
import "./PolicyCalculator.css"
import { toast } from "@/components/ui/use-toast"
import MotorPolicyCalculator from "./MotorPolicyCalculator"
import { getAllRisks } from "../../../features/reducers/adminReducers/riskSlice"
import { Loader2, Printer } from "lucide-react"
// import { downloadBrokingSlip } from "../../../features/reducers/reinsuranceReducers/debitNoteSlice"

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

const PolicyCalculator = () => {
  // ===== ALL HOOKS AT THE VERY TOP =====
  const { policyNo } = useParams<{ policyNo: string }>()
  const navigate = useNavigate()
  const dispatch = useDispatch<AppDispatch>()

  const { isReadOnly } = useOutletContext<{ isReadOnly: boolean }>() || { isReadOnly: false };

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
    motorCalculationHistory,
  } = useSelector((state: RootState) => state.underwritings)
  const { products } = useSelector((state: RootState) => state.products)
  const { risks } = useSelector((state: RootState) => state.risks)

  // ===== ALL useState hooks =====
  const [showAddSectionModal, setShowAddSectionModal] = useState(false)
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null)
  const [adjCollapse, setAdjCollapse] = useState(true)
  const [showDetailedBreakdown, setShowDetailedBreakdown] = useState(false)

  const [adjustments, setAdjustments] = useState<any>({
    otherDiscountsRate: 0,
    otherLoadingsRate: 0,
  })

  const [remarks, setRemarks] = useState("")
  const [normalizedBreakdown, setNormalizedBreakdown] = useState<any | null>(null)
  const [aggregateTotals, setAggregateTotals] = useState<PolicyAggregateTotals | null>(null)
  const [sectionsLoading, setSectionsLoading] = useState(false)
  const [localSectionsSummary, setLocalSectionsSummary] = useState<any | null>(null)
  const [payloadSection, setPayloadSection] = useState<any[] | null>([])
  const [localSections, setLocalSections] = useState<PolicySection[] | null>(null)
  const [calculatedRiskMap, setCalculatedRiskMap] = useState<Record<string, any[]>>({})
  const [editedSections, setEditedSections] = useState<number[]>([]);
  const [proposalAdjustmentsResult, setProposalAdjustmentsResult] = useState<any | null>(null)
  const [coverDays, setCoverDays] = useState<number>(365)
  const [proRataResult, setProRataResult] = useState<any | null>(null)

  const [subRiskFields, setSubRiskFields] = useState<any[]>([])
  const [dynamicFieldValues, setDynamicFieldValues] = useState<Record<string, any>>({})
  const [activeCalculationId, setActiveCalculationId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"list" | "detail">("list");
  const [loadingSubRisks, setLoadingSubRisks] = useState(false);
  const [showAllFields, setShowAllFields] = useState(false);
  const [isCalculated, setIsCalculated] = useState(false);
  const [localLoading, setLocalLoading] = useState(false);
  const [downloadingBrokingSlip, setDownloadingBrokingSlip] = useState(false);

  const actualRiskID = currentPolicy?.riskID;
  const sectionsFetchIdRef = useRef(0)
  const viewModeInitializedRef = useRef(false)

  // ===== MOTOR CHECK - DEFINED BEFORE ANY useEffect THAT USES IT =====
  const isMotor = (() => {
    if (!currentPolicy) return false;
    // If risks not loaded yet, assume not motor to prevent blocking
    if (!risks || risks.length === 0) return false;
    const risk = risks.find(r => r.riskID === currentPolicy.riskID);
    return risk?.riskName?.toLowerCase().includes("motor") || false;
  })();

  // ===== ALL useEffect hooks =====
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

    dispatch(setCalculationBreakdown(null))
    dispatch(setCurrentCalculation(null))
    dispatch(setSectionsSummary(null))
  }, [policyNo, dispatch])

  useEffect(() => {
    dispatch(getAdjustmentOptions() as any)
    dispatch(getMotorAdjustmentTypes() as any)
  }, [dispatch])

  // Fetch sub-risk fields when riskID is available
  useEffect(() => {
    if (currentPolicy?.riskID) {
      setLoadingSubRisks(true);
      dispatch(getSubriskFields(currentPolicy.riskID) as any)
        .then((res: any) => {
          let fields = [];
          if (res.payload && Array.isArray(res.payload)) {
            fields = res.payload;
          } else if (res.payload && typeof res.payload === 'object') {
            fields = [res.payload];
          }

          if (fields.length > 0) {
            const validFields = fields.filter((f: any) =>
              f.dbSectionField &&
              f.dbSectionField !== "-" &&
              f.dbSectionField.trim() !== ""
            );
            setSubRiskFields(validFields)
          } else {
            setSubRiskFields([]);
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

  useEffect(() => {
    if (!policyNo) return

    const fetchList = () => {
      setSectionsLoading(true)
      dispatch(fetchPolicyCalculations(policyNo) as any)
        .unwrap()
        .then((calcs: any[]) => {
          if (!viewModeInitializedRef.current) {
            setViewMode('list');
            viewModeInitializedRef.current = true;
          }
        })
        .catch((err: any) => console.error("Failed to fetch calculations list", err))
        .finally(() => setSectionsLoading(false));
    }

    if (!viewModeInitializedRef.current) {
      const fetchId = ++sectionsFetchIdRef.current
      setLocalSectionsSummary(null)

      dispatch(getPolicyByNumber(policyNo) as any)
      // Don't wait for risks to load - they load in background
      dispatch(getAllRisks({ pageNumber: 1, pageSize: 100 }) as any)
      fetchList()
    } else if (viewMode === 'list') {
      fetchList()
    }

  }, [dispatch, policyNo, viewMode])

  // ===== FETCH MOTOR CALCULATIONS FOR THIS POLICY =====
  useEffect(() => {
    if (!policyNo || !isMotor) {
      console.log(`⏭️ Skipping motor fetch: policyNo=${policyNo}, isMotor=${isMotor}`);
      return;
    }
    
    console.log(`🔄 Fetching motor calculations for policy: ${policyNo}`);
    
    dispatch(getMotorCalculations(policyNo) as any)
      .unwrap()
      .then((data: any[]) => {
        console.log(`✅ Motor calculations fetched: ${data?.length || 0} records for policy ${policyNo}`);
        console.log('📊 Full data:', data);
      })
      .catch((err: any) => {
        console.error(`❌ Failed to fetch motor calculations for ${policyNo}:`, err);
        console.error('Error details:', err.message || err);
      });
  }, [policyNo, isMotor, dispatch]);

  useEffect(() => {
    const sectionInputs = calculationBreakdown?.inputs?.sectionInputs
    console.log(sectionInputs);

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

  const isPolicyMatching = currentPolicy && (currentPolicy.policyNo === policyNo || currentPolicy.proposalNo === policyNo);

  // ===== LOADING STATE =====
  if (loading?.fetchPolicy || loading?.fetchPolicies || !currentPolicy || !isPolicyMatching) {
    return (
      <div className="flex items-center justify-center h-screen w-full bg-white">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-12 w-12 animate-spin text-indigo-600" />
          <p className="text-gray-500 font-medium">Loading Policy Data...</p>
        </div>
      </div>
    )
  }

  // ===== FUNCTIONS =====
  const handleAddSection = () => {
    setEditingSectionId(null)
    setShowAddSectionModal(true)
  }

  const handleEditSection = (sectionId: string) => {
    setEditingSectionId(sectionId)
    setShowAddSectionModal(true)
  }

  // LOCAL-only save / delete logic
  const handleSaveSection = async (fullsection: any) => {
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

    setPayloadSection((prev) => {
      const list = prev ? [...prev] : [];
      if (editingSectionId == null) {
        list.push(fullsection);
      } else {
        setEditedSections(prev =>
          prev.includes(Number(editingSectionId)) ? prev : [...prev, Number(editingSectionId)]
        )
        const idx = Number(editingSectionId);
        if (!Number.isNaN(idx) && idx >= 0 && idx < list.length) {
          list[idx] = fullsection;
        } else {
          list.push(fullsection);
        }
      }
      return list;
    });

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
    setIsCalculated(false);
    calculateMultiSectionAggregateLocal();
  };

  const handleDeleteSection = async (sectionId: number) => {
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
    setIsCalculated(false);
  }

  const handleReceiveFullRiskArray = (sectionID: string, fullRiskArray: any[]) => {
    setCalculatedRiskMap((prev) => ({ ...prev, [sectionID]: fullRiskArray }))

    const existsInLocalSections = !!(localSections && localSections.find((s) => s.sectionID === sectionID))
    const existsInSummary = !!(
      localSectionsSummary &&
      Array.isArray(localSectionsSummary.sections) &&
      localSectionsSummary.sections.find((s: any) => s.sectionID === sectionID)
    )

    if (editingSectionId !== null) {
      setLocalSections((prev) => {
        if (!prev) return prev
        const idx = Number(editingSectionId);
        if (Number.isNaN(idx) || idx < 0 || idx >= prev.length) return prev;

        return prev.map((s, i) =>
          i === idx ? { ...s, riskItems: fullRiskArray, lastCalculated: new Date().toISOString() } : s,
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
        duration: 1000,
      });
      return
    }

    const payload = buildMultiSectionPayload()

    try {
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
        duration: 1000,
      });
      console.error("Aggregate calculation failed:", err)
    }
  }

  useEffect(() => {
    if (viewMode === 'detail' && localSections?.length != undefined && localSections?.length > 0)
      calculateMultiSectionAggregateLocal();
  }, [localSections?.length, viewMode])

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
      const res = await (dispatch(applyPolicyAdjustments(payload)) as any).unwrap?.()
      setProposalAdjustmentsResult(res || null)

      if (policyNo && activeCalculationId) {
        await dispatch(getPolicyCalculationBreakdown({ policyNo, detailID: activeCalculationId }) as any)
      }
      toast({
        description: "Policy adjustments applied.",
        variant: "success",
        duration: 1000,
      });
    } catch (err: any) {
      console.error("applyPolicyAdjustments failed:", err)
      toast({
        description: "Failed to apply policy adjustments",
        variant: "destructive",
        duration: 1000,
      });
    }
  }

  const netPremium = proposalAdjustmentsResult?.netPremiumDue || calculationBreakdown?.calculationSteps?.proRataCalculations?.netPremiumBeforeProRata

  useEffect(() => {
    if (netPremium)
      handleCalculateProRata();
  }, [netPremium])

  const handleCalculateProRata = async () => {
    if (!netPremium || Number(netPremium) <= 0) {
      toast({
        description: "No net premium available to pro-rate.",
        variant: "warning",
        duration: 1000,
      });
      return
    }

    const payload = {
      netPremiumDue: Number(netPremium),
      coverDays: Number(coverDays || 0),
    }

    try {
      const res = await (dispatch(calculatePolicyProRata(payload)) as any).unwrap?.()
      setProRataResult(res || null)

      if (policyNo && activeCalculationId) {
        await dispatch(getPolicyCalculationBreakdown({ policyNo, detailID: activeCalculationId }) as any)
      }
      toast({
        description: "Pro-rata calculation complete.",
        variant: "success",
        duration: 1000,
      });

    } catch (err: any) {
      console.error("calculateProRata failed:", err)
      toast({
        description: "Failed to calculate pro-rata.",
        variant: "destructive",
        duration: 1000,
      });
    }
  }

  const handleCalculate = async (navigateBack = false) => {
    if (navigateBack && isCalculated && !activeCalculationId) {
      setViewMode('list')
      dispatch(fetchPolicyCalculations(policyNo) as any)
      toast({
        description: "Policy saved successfully!",
        variant: "success",
        duration: 1000,
      });
      return
    }

    if (!policyNo || !currentPolicy) {
      toast({
        description: "Policy number is required.",
        variant: "destructive",
        duration: 1000,
      });
      return
    }

    const sectionsToCalculate = localSections?.map(({ lastCalculated, proportionRate, ...rest }) => {
      return {
        ...rest,
        riskItems: (rest.riskItems || []).map(({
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
        }) => riskRest)
      };
    });

    const calculationRequest: CompletePolicyCalculationRequest = {
      policyNo,
      proposalNo: policyNo,
      sections: sectionsToCalculate,
      proportionRate: currentPolicy.proportionRate || 100,
      exchangeRate: currentPolicy.exRate || 1,
      currency: currentPolicy.exCurrency || "NGN",
      coverDays: coverDays || 365,
      ...adjustments,
      calculatedBy: "SYSTEM",
      remarks: remarks || "Policy calculation",
    }

    console.log("Calculation Request:", calculationRequest);

    setLocalLoading(true);

    try {
      let result;

      if (activeCalculationId) {
        const activeCalculation = calculationHistory?.find((c: any) => c.detailID === activeCalculationId);

        if (activeCalculation?.calculationType === 'New' && currentPolicy?.transSTATUS === 'PENDING') {
          console.log('🔵 Using calculatePolicyComplete (First Calculation)')
          result = await dispatch(calculatePolicyComplete({ policyNo, calculationData: calculationRequest }) as any).unwrap()
          
          toast({
            description: "Policy calculation completed successfully!",
            variant: "success",
            duration: 1000,
          })
          
          if (currentPolicy) {
            dispatch(setCurrentPolicy({ ...currentPolicy, transSTATUS: 'Calculated' }))
          }
          
          setIsCalculated(true)
        } else {
          console.log('🟢 Using recalculatePolicyComplete (Update)')
          const finalPayload = {
            ...calculationRequest,
            detailID: activeCalculationId,
          }
          result = await dispatch(recalculatePolicyComplete({ 
            policyNo, 
            detailID: activeCalculationId, 
            calculationData: finalPayload 
          }) as any).unwrap()
          
          toast({
            description: "Policy recalculated successfully!",
            variant: "success",
            duration: 1000,
          })
        }
      } else {
        console.log('🟡 Using calculateAdditionalPolicy (New Additional)')
        const additionalPayload = {
          ...calculationRequest,
          calculationType: "Additional"
        }
        result = await dispatch(calculateAdditionalPolicy({ 
          policyNo, 
          calculationData: additionalPayload 
        }) as any).unwrap()
        
        toast({
          description: "New calculation created successfully!",
          variant: "success",
          duration: 1000,
        })
        
        setIsCalculated(true);
      }

      await dispatch(fetchPolicyCalculations(policyNo) as any).unwrap()

      if (navigateBack || isCalculated) {
        setViewMode('list');
      }

    } catch (err: any) {
      console.error("Calculation failed:", err)
      toast({
        description: err?.message || "Calculation failed. Please try again.",
        variant: "destructive",
        duration: 3000,
      });
    } finally {
      setLocalLoading(false);
    }
  }

  const handleCancel = () => {
    navigate(`/underwritings/edit/${policyNo}`)
  }

  const handlePrintBrokingSlip = () => {
    if (!policyNo) {
      toast({
        description: "Policy number is required to print broking slip.",
        variant: "destructive",
        duration: 3000,
      });
      return;
    }

    setDownloadingBrokingSlip(true);
    
    dispatch(downloadBrokingSlip({ 
      policyNo: policyNo, 
      includeSuperseded: false 
    }) as any)
      .unwrap()
      .then(() => {
        toast({
          description: "Broking slip downloaded successfully!",
          variant: "success",
          duration: 2000,
        });
      })
      .catch((err: any) => {
        console.error("Failed to download broking slip:", err);
        toast({
          description: err || "Failed to download broking slip. Please try again.",
          variant: "destructive",
          duration: 3000,
        });
      })
      .finally(() => {
        setDownloadingBrokingSlip(false);
      });
  };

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
      setIsCalculated(false);
    }

    switch (field.fieldType) {
      case "DATE":
        return (
          <Input
            type="date"
            value={value ? new Date(value).toISOString().split("T")[0] : ""}
            onChange={(e) => handleChange(e.target.value)}
            className="pc-dynamic-input"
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
          />
        )
    }
  }

  const breakdown = normalizedBreakdown || calculationBreakdown

  const handleCreateDebitNote = (calculationId: string) => {
    navigate(`/underwritings/edit/${policyNo}/debit-note`, {
      state: { detailID: calculationId }
    })
  }

  // ==================== LIST VIEW ====================
  if (viewMode === 'list') {
    const isMotorPolicy = isMotor;
    
    // 🔥 Filter motor calculations for THIS policy only
    const motorCalculationsForThisPolicy = motorCalculationHistory?.filter(
      (calc: any) => calc.policyNo === policyNo || calc.proposalNo === policyNo
    ) || [];
    
    // Debug logging
    console.log(`📊 Motor calculations for ${policyNo}:`, motorCalculationsForThisPolicy.length);
    console.log(`📊 All motor calculations in store:`, motorCalculationHistory?.length || 0);
    
    return (
      <div className="pc-container">
        <div className="pc-header-container mb-8">
          <div className="pc-header flex justify-between items-center pb-4 border-b border-gray-200">
            <div>
              <h1>Policy Details</h1>
              {isMotorPolicy && (
                <span className="ml-2 text-sm bg-blue-100 text-blue-800 px-2 py-1 rounded">Motor Policy</span>
              )}
            </div>
            
            <div className="pc-header-actions flex gap-2">
              {/* <Button 
                onClick={handlePrintBrokingSlip}
                variant="outline"
                className="border-blue-500 text-blue-600 hover:bg-blue-50"
                disabled={downloadingBrokingSlip}
              >
                {downloadingBrokingSlip ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Printer className="w-4 h-4 mr-2" />
                )}
                {downloadingBrokingSlip ? "Downloading..." : "Print Broking Slip"}
              </Button> */}

{/*               <Button onClick={handleCancel} variant="outline">
                Back to Policy
              </Button>
 */}            </div>
          </div>

          <div className="pc-content mt-6">
            {/* MOTOR CALCULATIONS LIST */}
            {isMotorPolicy ? (
              motorCalculationsForThisPolicy.length > 0 ? (
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                    <tr>
                      <th className="px-6 py-3">Date</th>
                      <th className="px-6 py-3">Type</th>
                      <th className="px-6 py-3">Vehicles</th>
                      <th className="px-6 py-3">Total Premium</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {motorCalculationsForThisPolicy.map((calc: any) => (
                      <tr key={calc.detailID} className="bg-white border-b hover:bg-gray-50">
                        <td className="px-6 py-4">{new Date(calc.calculatedOn).toLocaleDateString()}</td>
                        <td className="px-6 py-4">{calc.calculationType || "Motor"}</td>
                        <td className="px-6 py-4">{calc.vehicleCount || 0}</td>
                        <td className="px-6 py-4">{formatCurrency(calc.totalPremium || 0)}</td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 rounded text-xs ${
                            calc.status === 'Completed' ? 'bg-green-100 text-green-800' :
                            calc.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {calc.status || 'Draft'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex gap-2">
                            <Button 
                              size="sm" 
                              variant="outline" 
                              onClick={() => {
                                // 🔥 Navigate to motor calculator with this specific calculation
                                navigate(`/underwritings/edit/${policyNo}/motor/${calc.detailID}`)
                              }}
                            >
                              {isReadOnly ? "View" : "Update"}
                            </Button>
                            {!isReadOnly && (
                              <Button 
                                size="sm" 
                                variant="secondary" 
                                onClick={() => handleCreateDebitNote(calc.detailID)}
                              >
                                Do Invoice
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="text-center py-10 text-gray-500">
                  No motor calculations found for this policy.
                  <div className="mt-4">
                    <Button 
                      onClick={() => navigate(`/underwritings/edit/${policyNo}/motor`)}
                      variant="outline"
                    >
                      Go to Motor Calculator
                    </Button>
                  </div>
                </div>
              )
            ) : (
              // NON-MOTOR CALCULATIONS LIST
              calculationHistory && calculationHistory.length > 0 ? (
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                    <tr>
                      <th className="px-6 py-3">Date</th>
                      <th className="px-6 py-3">Type</th>
                      <th className="px-6 py-3">Sum Insured</th>
                      <th className="px-6 py-3">Total Premium</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {calculationHistory.map((calc) => (
                      <tr key={calc.detailID} className="bg-white border-b hover:bg-gray-50">
                        <td className="px-6 py-4">{new Date(calc.calculatedOn).toLocaleDateString()}</td>
                        <td className="px-6 py-4">{calc.calculationType}</td>
                        <td className="px-6 py-4">{formatCurrency(calc.totalSumInsured)}</td>
                        <td className="px-6 py-4">{formatCurrency(calc.totalPremium)}</td>
                        <td className="px-6 py-4">{calc.status}</td>
                        <td className="px-6 py-4">
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" onClick={() => {
                              setActiveCalculationId(calc.detailID);
                              dispatch(getPolicyCalculationBreakdown({ policyNo, detailID: calc.detailID }) as any);
                              setViewMode('detail');
                            }}>
                              {isReadOnly ? "View" : "Update"}
                            </Button>
                            {!isReadOnly && (
                              <Button size="sm" variant="secondary" onClick={() => handleCreateDebitNote(calc.detailID)}>
                                Do Invoice
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="text-center py-10 text-gray-500">
                  No calculations found. Click "New Calculation" to start.
                </div>
              )
            )}
          </div>
        </div>
      </div>
    )
  }

  // ==================== DETAIL VIEW ====================
  return (
    <>
      <div className="pc-container">
        <div className="pc-header-container mb-8">
          <div className="pc-header flex justify-between items-center pb-4 border-b border-gray-200">
            <div>
              <h1>Policy Details {activeCalculationId ? "(Edit)" : "(New)"}</h1>
            </div>
            <div className="pc-header-actions flex gap-2">
              <Button onClick={() => setViewMode('list')} variant="outline">
                {isReadOnly ? "Back" : "Cancel"}
              </Button>
              {!isReadOnly && (
                <>
                  <Button
                    onClick={() => handleCalculate(false)}
                    disabled={
                      localLoading ||
                      loading?.calculate ||
                      loading?.calculateGeneric ||
                      (isCalculated && !activeCalculationId) ||
                      currentPolicy?.transSTATUS === 'Calculated'
                    }
                  >
                    {localLoading || loading?.calculate || loading?.calculateGeneric ? (
                      <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Calculating...</>
                    ) : (isCalculated && !activeCalculationId) ? "Calculated" : "Calculate"}
                  </Button>
                  <Button
                    onClick={() => handleCalculate(true)}
                    disabled={
                      localLoading ||
                      loading?.updatePolicy ||
                      loading?.createPolicy ||
                      loading?.calculate ||
                      loading?.calculateGeneric
                    }
                    className="bg-green-600 hover:bg-green-700"
                  >
                    {localLoading || loading?.updatePolicy || loading?.createPolicy ? (
                      <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</>
                    ) : "Save Policy"}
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
              <Input value={`${currentPolicy.insSurname} ${currentPolicy.insFirstname}`} disabled />
            </div>
            <div className="pc-policy-header-item">
              <Label>Start Date</Label>
              <Input value={new Date(currentPolicy.startDate).toLocaleDateString()} disabled />
            </div>
            <div className="pc-policy-header-item">
              <Label>End Date</Label>
              <Input value={new Date(currentPolicy.endDate).toLocaleDateString()} disabled />
            </div>
          </div>

          {/* Dynamic Sub-Risk Fields Input Grid */}
          {subRiskFields.filter(f => f.dbHistoryField && f.dbHistoryField !== "-").length > 0 && (
            <>
              <div className="pc-policy-header-grid">
                {(showAllFields
                  ? subRiskFields.filter(f => f.dbHistoryField && f.dbHistoryField !== "-")
                  : subRiskFields.filter(f => f.dbHistoryField && f.dbHistoryField !== "-").slice(0, 10)
                ).map((field, index) => (
                  <div key={`${field.codeID}-${index}`} className="pc-policy-header-item">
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
                )
              </h3>
              {!isReadOnly && (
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
                    : []

              if (sectionsLoading) {
                return (
                  <div className="pc-no-sections pc-loading-sections">
                    <p>Loading sections…</p>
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
                        const sumInsured = section.sectionSumInsured ?? 0
                        const premium = section.sectionGrossPremium ?? section.sectionPremium ?? 0
                        const lastCalc = section.lastCalculated ?? null

                        return (
                          <tr key={index} className="pc-section-row">
                            <td>{index + 1}</td>
                            <td>{name}</td>
                            <td>{location || "N/A"}</td>
                            <td>{formatCurrency(sumInsured)}</td>
                            <td>{formatCurrency(premium)}</td>
                            <td>{lastCalc ? new Date(lastCalc).toLocaleString() : "—"}</td>
                            <td>
                              <div style={{ display: "flex", gap: 8 }}>
                                <Button onClick={() => handleEditSection(String(index))} size="sm" variant="outline">
                                  {isReadOnly ? "View" : "Edit"}
                                </Button>
                                {!isReadOnly && (
                                  <Button
                                    onClick={() => handleDeleteSection(id)}
                                    size="sm"
                                    variant="outline"
                                    className="pc-delete-btn"
                                  >
                                    Delete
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
                    {!isReadOnly && (
                      <Button onClick={handleCalculateProRata} size="sm" variant="outline">
                        Calculate Pro-Rata
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            }

            {/* Show policy-adjustments response */}
            {(calculationBreakdown?.calculationSteps?.proposalAdjustments?.discountsApplied?.length > 0 || 
              calculationBreakdown?.calculationSteps?.proposalAdjustments?.loadingsApplied?.length > 0 || 
              proposalAdjustmentsResult) && (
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
            {proRataResult && (
              <div className="pc-pro-rata-card">
                <div className="pc-card-header">
                  <h4>Pro-Rata</h4>
                  <span className={`pc-badge ${proRataResult?.isProRated ? "info" : "muted"}`}>
                    {proRataResult?.isProRated ? "Pro-Rated" : "Not Pro-Rated"}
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
                                    <tr key={`${item.smiCode || ""}-${item.itemNo}`}>
                                      <td>{item.itemNo}</td>
                                      <td>{item.itemDescription}</td>
                                      <td>{formatCurrency(item.actualValue)}</td>
                                      <td>{formatCurrency(item.actualPremium)}</td>
                                      <td className="pc-highlight">{formatCurrency(item.netPremiumAfterDiscounts)}</td>
                                    </tr>
                                  ))
                                ) : (
                                  <tr>
                                    <td colSpan={5} className="text-center py-4 text-gray-500">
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
      </div>

      <AddPolicySectionModal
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
        productId={actualRiskID}
        onCalculateFullRiskArray={handleReceiveFullRiskArray}
        subRiskFields={subRiskFields}
        isReadOnly={isReadOnly}
      />
    </>
  )
}

export default PolicyCalculator