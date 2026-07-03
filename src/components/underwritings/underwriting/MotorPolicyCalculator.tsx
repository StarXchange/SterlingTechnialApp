//@ts-nocheck
// @ts-nocheck
"use client"

import { useEffect, useState } from "react"
import { useDispatch, useSelector } from "react-redux"
import type { AppDispatch, RootState } from "../../../features/store"
import { Button } from "../../ui/new-button"
import Input from "../../ui/Input"
import { Label } from "../../ui/label"
import { AddPolicyVehicleModal } from "../../Modals/AddPolicyVehicleModal"
import { toast } from "sonner"
import type { PolicyMotorVehicleUI, PolicyMotorCalculationRequest } from "../../../types/underwriting"
import {
    getMotorCalculations,
    getMotorCalculationBreakdownByDetailID,
    createAdditionalMotorCalculation,
    updateMotorCalculation,
    convertMotorCalculationToVehicles,
    addMotorVehicle as addVehicle,
    updateMotorVehicle as updateVehicle,
    removeMotorVehicle as removeVehicle,
    setMotorVehicles,
    setCurrentMotorCalculation,
} from "../../../features/reducers/underwriteReducers/underwritingSlice"
import "./PolicyCalculator.css" 
import { useNavigate, useParams } from "react-router-dom"
import { ChevronDown, AlertCircle, Loader2, ArrowLeft } from "lucide-react"

export default function MotorPolicyCalculator() {
    // ALL HOOKS MUST BE AT THE VERY TOP
    const { policyNo, detailID: urlDetailID } = useParams<{ policyNo: string; detailID?: string }>()
    const navigate = useNavigate()
    const dispatch = useDispatch<AppDispatch>()

    // Select from underwritingSlice (motor state)
    const {
        motorVehicles: vehicles,
        currentMotorCalculation: currentCalculation,
        motorCalculationBreakdown: calculationBreakdown,
        motorCalculationHistory,
        loading,
        error,
        success
    } = useSelector(
        (state: RootState) => state.underwritings,
    )

    // ALL STATE HOOKS
    const [adjCollapse, setAdjCollapse] = useState(true)
    const [showDetailedBreakdown, setShowDetailedBreakdown] = useState(false)
    const [showAddVehicleModal, setShowAddVehicleModal] = useState(false)
    const [editingVehicleId, setEditingVehicleId] = useState<string | null>(null)
    const [adjustments, setAdjustments] = useState({
        otherDiscountRate: 0,
        otherLoadingRate: 0,
    })
    const [coverDays, setCoverDays] = useState(365)
    const [proportionRate, setProportionRate] = useState(100)
    const [exchangeRate, setExchangeRate] = useState(1)
    const [currency, setCurrency] = useState("NGN")
    const [isLoadingCalculations, setIsLoadingCalculations] = useState(false)
    const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set())
    const [remarks, setRemarks] = useState("")
    const [isInitialLoad, setIsInitialLoad] = useState(true)
    const [hasLoadedCalculation, setHasLoadedCalculation] = useState(false)

    // Check if we have a successful calculation
    const hasCalculated = !!calculationBreakdown || success?.calculateMotor
    const displayVehicles = vehicles || []

    // ALL EFFECTS
    useEffect(() => {
        if (policyNo) {
            loadMotorCalculationsList()
        }
    }, [dispatch, policyNo])

    // Load specific calculation when URL has detailID
    useEffect(() => {
        if (policyNo && urlDetailID) {
            console.log(`Loading motor calculation: ${urlDetailID}`)
            loadSpecificCalculation(policyNo, urlDetailID)
            setHasLoadedCalculation(true)
        } else if (policyNo && !urlDetailID) {
            console.log("No detailID - starting fresh motor calculation")
            dispatch(setMotorVehicles([]))
            dispatch(setCurrentMotorCalculation(null))
            setHasLoadedCalculation(false)
        }
    }, [policyNo, urlDetailID])

    const loadMotorCalculationsList = async () => {
        if (!policyNo) return
        
        setIsLoadingCalculations(true)
        try {
            const result = await dispatch(getMotorCalculations(policyNo)).unwrap()
            console.log("Motor calculations list:", result)
        } catch (error: any) {
            console.error("Failed to fetch motor calculations:", error)
        } finally {
            setIsLoadingCalculations(false)
            setIsInitialLoad(false)
        }
    }

    const loadSpecificCalculation = async (proposalNo: string, detailID: string) => {
        try {
            console.log(`Loading calculation ${detailID} for policy ${proposalNo}`)
            
            const result = await dispatch(
                getMotorCalculationBreakdownByDetailID({ 
                    proposalNo, 
                    detailID 
                })
            ).unwrap()
            
            console.log("Full calculation breakdown result:", result)
            console.log("vehicleCalculations:", result?.vehicleCalculations)
            console.log("vehicleCalculations length:", result?.vehicleCalculations?.length)
            
            if (result && result.vehicleCalculations && result.vehicleCalculations.length > 0) {
                console.log("Converting vehicles...")
                const vehicles = convertMotorCalculationToVehicles(result as any)
                console.log("Converted vehicles:", vehicles)
                
                // ✅ FIX: Ensure all vehicles have location set when loading
                const vehiclesWithLocation = vehicles.map(v => ({
                    ...v,
                    location: v.location || "Lagos, Nigeria",
                    state: v.state || "Lagos",
                    vehicleUser: v.vehicleUser || "Policy Holder",
                    seatCapacity: v.seatCapacity || 5,
                }))
                
                dispatch(setMotorVehicles(vehiclesWithLocation))
            } else {
                console.log("No vehicleCalculations found in result")
                dispatch(setMotorVehicles([]))
            }
            
            dispatch(setCurrentMotorCalculation(result))
            
            if (result.inputs) {
                setAdjustments({
                    otherDiscountRate: result.inputs.otherDiscountRate || 0,
                    otherLoadingRate: result.inputs.otherLoadingRate || 0,
                })
                setProportionRate(result.inputs.proportionRate || 100)
                setExchangeRate(result.inputs.exchangeRate || 1)
                setCurrency(result.inputs.currency || "NGN")
                setCoverDays(result.inputs.coverDays || 365)
                setRemarks(result.inputs.remarks || "")
            }
        } catch (error: any) {
            console.error("Failed to load motor calculation:", error)
            if (error?.message?.includes("404") || error?.message?.includes("not found")) {
                dispatch(setMotorVehicles([]))
                toast.info("No vehicles found. Add vehicles to get started.")
            } else {
                console.error("Error loading calculation:", error)
            }
        }
    }

    const toggleRow = (itemNo: number) => {
        const newExpanded = new Set(expandedRows)
        if (newExpanded.has(itemNo)) {
            newExpanded.delete(itemNo)
        } else {
            newExpanded.add(itemNo)
        }
        setExpandedRows(newExpanded)
    }

    const handleAddVehicle = () => {
        setEditingVehicleId(null)
        setShowAddVehicleModal(true)
    }

    const handleEditVehicle = (vehicleId: string) => {
        setEditingVehicleId(vehicleId)
        setShowAddVehicleModal(true)
    }

    const handleSaveVehicle = async (vehicle: PolicyMotorVehicleUI) => {
        try {
            // ✅ FIX: Ensure vehicle has location when saving
            const vehicleWithDefaults = {
                ...vehicle,
                location: vehicle.location || "Lagos, Nigeria",
                state: vehicle.state || "Lagos",
                vehicleUser: vehicle.vehicleUser || "Policy Holder",
                seatCapacity: vehicle.seatCapacity || 5,
            }

            if (editingVehicleId) {
                dispatch(updateVehicle(vehicleWithDefaults))
            } else {
                dispatch(addVehicle(vehicleWithDefaults))
            }
            
            await handleCalculate()
            
            toast.success(editingVehicleId ? "Vehicle updated and saved" : "Vehicle added and saved")
        } catch (error) {
            toast.error("Failed to save vehicle")
            console.error("Save vehicle error:", error)
        }
        setShowAddVehicleModal(false)
        setEditingVehicleId(null)
    }

    const handleDeleteVehicle = (vehicleId: string) => {
        if (window.confirm("Are you sure you want to delete this vehicle?")) {
            dispatch(removeVehicle(vehicleId))
            toast.success("Vehicle deleted successfully")
        }
    }

    // ✅ FIX: Helper function to ensure vehicle has all required fields before sending to API
    const sanitizeVehicleForAPI = (vehicle: any) => {
        return {
            itemNo: vehicle.itemNo || 1,
            vehicleRegNo: vehicle.vehicleRegNo || "",
            vehicleUser: vehicle.vehicleUser || "Policy Holder",
            vehicleType: vehicle.vehicleType || "",
            vehicleMake: vehicle.vehicleMake || "Unknown",
            vehicleModel: vehicle.vehicleModel || "Unknown",
            chassisNo: vehicle.chassisNo || "N/A",
            engineNo: vehicle.engineNo || "N/A",
            color: vehicle.color || "Unknown",
            modelYear: vehicle.modelYear || new Date().getFullYear(),
            coverType: vehicle.coverType || "Comprehensive",
            usage: vehicle.usage || "Private",
            vehicleValue: Number(vehicle.vehicleValue) || 0,
            premiumRate: Number(vehicle.premiumRate) || 0,
            state: vehicle.state || "Lagos",
            seatCapacity: Number(vehicle.seatCapacity) || 5,
            waxCode: vehicle.waxCode || "",
            location: vehicle.location || "Lagos, Nigeria", // ✅ CRITICAL: Always set location
            startDate: vehicle.startDate || new Date().toISOString().split("T")[0],
            endDate: vehicle.endDate || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
            trackingCost: Number(vehicle.trackingCost) || 0,
            rescueCost: Number(vehicle.rescueCost) || 0,
            discounts: vehicle.discounts || [],
            loadings: vehicle.loadings || [],
        }
    }

    const handleCalculate = async () => {
        // ✅ FIX: Sanitize all vehicles to ensure location is always set
        const sanitizedVehicles = displayVehicles.map((vehicle) => {
            // Remove UI-only fields and sanitize
            const { _collapsed, _showDetails, uiId, ...cleanVehicle } = vehicle
            return sanitizeVehicleForAPI(cleanVehicle)
        })

        // ✅ FIX: Double-check all vehicles have location
        const missingLocation = sanitizedVehicles.filter(v => !v.location || v.location.trim() === "")
        if (missingLocation.length > 0) {
            toast.error(`Please ensure all vehicles have a location. ${missingLocation.length} vehicle(s) missing location.`)
            return
        }

        const baseRequest = {
            proposalNo: policyNo || "",
            vehicles: sanitizedVehicles,
            otherDiscountRate: adjustments.otherDiscountRate || 0,
            otherLoadingRate: adjustments.otherLoadingRate || 0,
            proportionRate: proportionRate || 100,
            exchangeRate: exchangeRate || 1,
            currency: currency || "NGN",
            coverDays: coverDays || 365,
            calculatedBy: "SYSTEM",
            remarks: remarks || "Motor policy calculation",
        }

        try {
            let result
            
            if (urlDetailID) {
                const updatePayload = {
                    ...baseRequest,
                    detailID: urlDetailID,
                }
                
                // ✅ Log the payload for debugging
                console.log("Sending update payload:", JSON.stringify(updatePayload, null, 2))
                
                result = await dispatch(
                    updateMotorCalculation({
                        detailID: urlDetailID,
                        calculationData: updatePayload,
                    })
                ).unwrap()
                
                toast.success("✅ Vehicle data updated successfully!")
            } else {
                result = await dispatch(
                    createAdditionalMotorCalculation({
                        proposalNo: policyNo || "",
                        calculationData: baseRequest,
                    })
                ).unwrap()
                
                toast.success("✅ Vehicle data saved successfully!")
                
                if (result?.detailID) {
                    navigate(`/underwritings/edit/${policyNo}/motor/${result.detailID}`, { replace: true })
                    return
                }
            }
            
            if (result?.detailID) {
                await loadSpecificCalculation(policyNo || "", result.detailID)
            }

        } catch (err: any) {
            console.error("Calculation failed:", err)
            
            // ✅ Handle validation errors specifically
            if (err?.errors && Array.isArray(err.errors)) {
                const locationErrors = err.errors.filter((e: any) => 
                    e.field?.toLowerCase().includes('location')
                )
                
                if (locationErrors.length > 0) {
                    toast.error(`❌ Location required: ${locationErrors.map((e: any) => e.message).join(", ")}`)
                    
                    // Log which vehicles are missing location
                    locationErrors.forEach((e: any) => {
                        const match = e.field?.match(/Vehicles\[(\d+)\]/)
                        if (match) {
                            const index = parseInt(match[1])
                            console.error(`Vehicle at index ${index} is missing location:`, displayVehicles[index])
                        }
                    })
                } else {
                    const errorMessages = err.errors.map((e: any) => `${e.field}: ${e.message}`).join(", ")
                    toast.error(`❌ Validation failed: ${errorMessages}`)
                }
            } else {
                toast.error(err?.message || "❌ Failed to save vehicle data")
            }
        }
    }

    const handleBackToList = () => {
        navigate(`/underwritings/edit/${policyNo}/calculator`)
    }

    const formatCurrency = (amount: number | null | undefined) => {
        if (amount === null || amount === undefined) return "N/A"
        return new Intl.NumberFormat("en-NG", {
            style: "currency",
            currency: "NGN",
        }).format(amount)
    }

    // Show loading overlay only during initial load
    if (isInitialLoad && isLoadingCalculations) {
        return (
            <div className="flex items-center justify-center h-screen w-full bg-white">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 className="h-12 w-12 animate-spin text-indigo-600" />
                    <p className="text-gray-500 font-medium">Loading motor calculations...</p>
                </div>
            </div>
        )
    }

    // MAIN RETURN - Always show the page
    return (
        <div className="p-2 max-w-6xl mx-auto mb-10">
            <div className="flex justify-between items-start mb-8 pb-4 border-b-2 border-gray-200">
                <div>
                    <div className="flex items-center gap-3">
                        <Button 
                            onClick={handleBackToList} 
                            variant="ghost" 
                            size="sm"
                            className="mb-2"
                        >
                            <ArrowLeft className="w-4 h-4 mr-1" />
                            Back to Calculations
                        </Button>
                    </div>
                    <h1 className="text-3xl font-bold mb-2 text-gray-900">Motor Policy Calculator</h1>
                    <p className="text-gray-600 text-sm">Policy: {policyNo}</p>
                </div>
                <div className="flex gap-3">
                    <Button onClick={handleBackToList} variant="outline">
                        Back to List
                    </Button>
                    <Button 
                        onClick={handleCalculate} 
                        disabled={loading?.calculateMotor || displayVehicles.length === 0 || isLoadingCalculations}
                    >
                        {loading?.calculateMotor ? (
                            <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</>
                        ) : urlDetailID ? "Update Calculation" : "Save Calculation"}
                    </Button>
                </div>
            </div>

            {/* ⚠️ Warning for vehicles without location */}
            {displayVehicles.some(v => !v.location || v.location.trim() === "") && (
                <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-lg mb-4 flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
                    <div>
                        <p className="font-medium">⚠️ Some vehicles are missing location</p>
                        <p className="text-sm">Please edit each vehicle and add a location. This is required by the API.</p>
                    </div>
                </div>
            )}

            {/* Error message - shown inline, not taking over the page */}
            {error?.calculateMotor && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">
                    {error.calculateMotor}
                </div>
            )}
            
            {success?.calculateMotor && (
                <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-4">
                    ✅ Calculation completed successfully!
                </div>
            )}

            <div className="flex flex-col gap-6">
                {/* Vehicles Panel */}
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="text-xl font-semibold text-gray-900">Vehicles ({displayVehicles.length})</h3>
                        <Button onClick={handleAddVehicle} size="sm">
                            Add Vehicle
                        </Button>
                    </div>

                    {displayVehicles.length === 0 ? (
                        <div className="text-center py-10 px-5 border-2 border-dashed border-gray-300 rounded-lg text-gray-600">
                            <p>No vehicles added yet. Click "Add Vehicle" to begin.</p>
                            {!urlDetailID && (
                                <p className="text-sm text-gray-400 mt-2">After adding vehicles, click "Save Calculation" to create a calculation.</p>
                            )}
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse text-sm bg-white">
                                <thead>
                                    <tr className="bg-gray-100 border-b-2 border-gray-300">
                                        <th className="px-3 py-3 text-left font-semibold text-gray-900">#</th>
                                        <th className="px-3 py-3 text-left font-semibold text-gray-900">Registration</th>
                                        <th className="px-3 py-3 text-left font-semibold text-gray-900">Vehicle Type</th>
                                        <th className="px-3 py-3 text-left font-semibold text-gray-900">Cover Type</th>
                                        <th className="px-3 py-3 text-left font-semibold text-gray-900 w-24">Value</th>
                                        <th className="px-3 py-3 text-left font-semibold text-gray-900">Location</th>
                                        <th className="px-3 py-3 text-left font-semibold text-gray-900">Premium</th>
                                        <th className="px-3 py-3 text-left font-semibold text-gray-900">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {displayVehicles.map((vehicle, index) => (
                                        <tr key={vehicle.uiId || vehicle.itemNo} className="border-b border-gray-200 hover:bg-gray-50">
                                            <td className="px-3 py-3 text-gray-900">{index + 1}</td>
                                            <td className="px-3 py-3 text-gray-900">{vehicle.vehicleRegNo}</td>
                                            <td className="px-3 py-3 text-gray-900">{vehicle.vehicleType}</td>
                                            <td className="px-3 py-3 text-gray-900">{vehicle.coverType}</td>
                                            <td className="px-3 py-3 text-gray-900">{formatCurrency(vehicle.vehicleValue)}</td>
                                            <td className="px-3 py-3">
                                                {vehicle.location ? (
                                                    <span className="text-green-600">{vehicle.location}</span>
                                                ) : (
                                                    <span className="text-red-500 font-medium">⚠️ Missing</span>
                                                )}
                                            </td>
                                            <td className="px-3 py-3 text-gray-900">
                                                {formatCurrency(vehicle.step4_FinalPremium?.resultingAmount)}
                                            </td>
                                            <td className="px-3 py-3">
                                                <div className="flex gap-2">
                                                    <Button onClick={() => handleEditVehicle(vehicle.uiId || "")} size="sm" variant="outline">
                                                        Edit
                                                    </Button>
                                                    <Button
                                                        onClick={() => handleDeleteVehicle(vehicle.uiId || "")}
                                                        size="sm"
                                                        variant="outline"
                                                        className="text-red-600 border-red-600 hover:bg-red-50"
                                                    >
                                                        Delete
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

                {/* Adjustments Panel */}
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                    <h3 className="flex justify-between items-center text-xl font-semibold text-gray-900 mb-6">
                        <span>Proposal Adjustments</span>
                        <button
                            className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                            onClick={() => setAdjCollapse(!adjCollapse)}
                            aria-label={adjCollapse ? "Expand item" : "Collapse item"}
                        >
                            {adjCollapse ? "Expand ▾" : "Collapse ▴"}
                        </button>
                    </h3>

                    {!adjCollapse && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                                <h4 className="font-semibold text-gray-900 mb-4">Discounts & Loadings</h4>

                                <div className="flex flex-col gap-4 mb-4">
                                    <div className="flex flex-col gap-2">
                                        <Label htmlFor="otherDiscountRate">Other Discount Rate (%)</Label>
                                        <Input
                                            id="otherDiscountRate"
                                            type="number"
                                            min="0"
                                            max="100"
                                            step="0.01"
                                            value={adjustments.otherDiscountRate}
                                            onChange={(e) =>
                                                setAdjustments((prev) => ({
                                                    ...prev,
                                                    otherDiscountRate: Number(e.target.value),
                                                }))
                                            }
                                        />
                                    </div>

                                    <div className="flex flex-col gap-2">
                                        <Label htmlFor="otherLoadingRate">Other Loading Rate (%)</Label>
                                        <Input
                                            id="otherLoadingRate"
                                            type="number"
                                            min="0"
                                            max="100"
                                            step="0.01"
                                            value={adjustments.otherLoadingRate}
                                            onChange={(e) =>
                                                setAdjustments((prev) => ({
                                                    ...prev,
                                                    otherLoadingRate: Number(e.target.value),
                                                }))
                                            }
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                                <h4 className="font-semibold text-gray-900 mb-4">Coverage Details</h4>

                                <div className="flex flex-col gap-4">
                                    <div className="flex flex-col gap-2">
                                        <Label htmlFor="coverDays">Cover Days</Label>
                                        <Input
                                            id="coverDays"
                                            type="number"
                                            disabled
                                            min="0"
                                            value={coverDays}
                                            onChange={(e) => setCoverDays(Number(e.target.value))}
                                        />
                                    </div>

                                    <div className="flex flex-col gap-2">
                                        <Label htmlFor="proportionRate">Proportion Rate (%)</Label>
                                        <Input
                                            id="proportionRate"
                                            type="number"
                                            min="0"
                                            disabled
                                            max="100"
                                            step="0.01"
                                            value={proportionRate}
                                            onChange={(e) => setProportionRate(Number(e.target.value))}
                                        />
                                    </div>

                                    <div className="flex flex-col gap-2">
                                        <Label htmlFor="exchangeRate">Exchange Rate</Label>
                                        <Input
                                            id="exchangeRate"
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={exchangeRate}
                                            onChange={(e) => setExchangeRate(Number(e.target.value))}
                                        />
                                    </div>

                                    <div className="flex flex-col gap-2">
                                        <Label htmlFor="currency">Currency</Label>
                                        <Input
                                            id="currency"
                                            value={currency}
                                            onChange={(e) => setCurrency(e.target.value)}
                                            placeholder="e.g., NGN"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Remarks */}
                <div className="bg-white border border-gray-200 rounded-lg p-6">
                    <h3 className="text-xl font-semibold text-gray-900 mb-4">Remarks</h3>
                    <Input
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        placeholder="Add remarks for this calculation..."
                        className="w-full"
                    />
                </div>

                {/* Calculation Results - Only show if we have a calculation */}
                {hasCalculated && calculationBreakdown && (
                    <div className="bg-white border border-gray-200 rounded-lg p-6">
                        <div className="flex w-full justify-between">
                            <h3 className="text-xl font-semibold text-gray-900 mb-6">Calculation Results</h3>
                            <Button onClick={() => setShowDetailedBreakdown(!showDetailedBreakdown)} variant="outline" size="sm">
                                {showDetailedBreakdown ? "Show Summary" : "Show Detailed Breakdown"}
                            </Button>
                        </div>

                        {!showDetailedBreakdown ? (
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                <div>
                                    <Label>Total Premium</Label>
                                    <div className="text-lg font-bold">{formatCurrency(calculationBreakdown.finalResults?.totalNetPremium)}</div>
                                </div>
                                <div>
                                    <Label>Net Premium</Label>
                                    <div className="text-lg font-bold">{formatCurrency(calculationBreakdown.finalResults?.netPremiumAfterProposalAdjustments)}</div>
                                </div>
                                <div>
                                    <Label>Pro-Rata Premium</Label>
                                    <div className="text-lg font-bold">{formatCurrency(calculationBreakdown.finalResults?.proRataPremium)}</div>
                                </div>
                                <div>
                                    <Label>Share Sum Insured</Label>
                                    <div className="text-lg font-bold">{formatCurrency(calculationBreakdown.finalResults?.shareSumInsured)}</div>
                                </div>
                                <div>
                                    <Label>Share Premium</Label>
                                    <div className="text-lg font-bold">{formatCurrency(calculationBreakdown.finalResults?.sharePremium)}</div>
                                </div>
                            </div>
                        ) : (
                            <div>
                                {/* Detailed breakdown */}
                                <div className="mb-4">
                                    <h4 className="font-semibold mb-2">Calculation Information</h4>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <Label>Calculated On</Label>
                                            <div>
                                                {calculationBreakdown.calculatedOn ? new Date(calculationBreakdown.calculatedOn).toLocaleString() : "N/A"}
                                            </div>
                                        </div>
                                        <div>
                                            <Label>Calculated By</Label>
                                            <div>{calculationBreakdown.calculatedBy || "N/A"}</div>
                                        </div>
                                    </div>
                                </div>

                                {calculationBreakdown.inputs && (
                                    <div className="mb-4">
                                        <h4 className="font-semibold mb-2">Calculation Inputs</h4>
                                        <div className="grid grid-cols-5 gap-4">
                                            <div>
                                                <Label>Proportion Rate</Label>
                                                <div>{calculationBreakdown.inputs.proportionRate ?? "N/A"}%</div>
                                            </div>
                                            <div>
                                                <Label>Exchange Rate</Label>
                                                <div>{calculationBreakdown.inputs.exchangeRate ?? "N/A"}</div>
                                            </div>
                                            <div>
                                                <Label>Currency</Label>
                                                <div>{calculationBreakdown.inputs.currency ?? "N/A"}</div>
                                            </div>
                                            <div>
                                                <Label>Cover Days</Label>
                                                <div>{calculationBreakdown.inputs.coverDays ?? "N/A"}</div>
                                            </div>
                                            <div>
                                                <Label>Vehicle Count</Label>
                                                <div>{calculationBreakdown.inputs.vehicleCount ?? "N/A"}</div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {calculationBreakdown.vehicleCalculations && calculationBreakdown.vehicleCalculations.length > 0 && (
                                    <div className="mb-4">
                                        <h4 className="font-semibold mb-2">Vehicle Breakdown</h4>
                                        <div className="overflow-x-auto rounded-lg border">
                                            <table className="w-full">
                                                <thead>
                                                    <tr className="border-b bg-gray-50">
                                                        <th className="px-6 py-3 text-left text-sm font-semibold w-12"></th>
                                                        <th className="px-6 py-3 text-left text-sm font-semibold">Reg No</th>
                                                        <th className="px-6 py-3 text-left text-sm font-semibold">Vehicle Type</th>
                                                        <th className="px-6 py-3 text-left text-sm font-semibold">Cover Type</th>
                                                        <th className="px-6 py-3 text-right text-sm font-semibold">Vehicle Value</th>
                                                        <th className="px-6 py-3 text-right text-sm font-semibold">Premium Rate</th>
                                                        <th className="px-6 py-3 text-right text-sm font-semibold">Final Premium</th>
                                                    </tr>
                                                </thead>
                                                {calculationBreakdown.vehicleCalculations.map((calculation) => (
                                                    <tbody key={calculation.itemNo}>
                                                        <tr className="border-b hover:bg-gray-50">
                                                            <td className="px-6 py-4">
                                                                <Button
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    onClick={() => toggleRow(calculation.itemNo)}
                                                                    className="h-8 w-8 p-0"
                                                                >
                                                                    <ChevronDown
                                                                        className={`h-4 w-4 transition-transform ${expandedRows.has(calculation.itemNo) ? "rotate-180" : ""
                                                                            }`}
                                                                    />
                                                                </Button>
                                                            </td>
                                                            <td className="px-6 py-4 text-sm">{calculation.vehicleRegNo}</td>
                                                            <td className="px-6 py-4 text-sm">{calculation.vehicleType}</td>
                                                            <td className="px-6 py-4 text-sm">{calculation.coverType}</td>
                                                            <td className="px-6 py-4 text-sm text-right">
                                                                {formatCurrency(calculation.vehicleValue)}
                                                            </td>
                                                            <td className="px-6 py-4 text-sm text-right">{calculation.premiumRate}%</td>
                                                            <td className="px-6 py-4 text-sm font-semibold text-right">
                                                                {formatCurrency(calculation.step4_FinalPremium?.resultingAmount)}
                                                            </td>
                                                        </tr>
                                                    </tbody>
                                                ))}
                                            </table>
                                        </div>
                                    </div>
                                )}

                                {calculationBreakdown.finalResults && (
                                    <div>
                                        <h4 className="font-semibold mb-2">Final Results Summary</h4>
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                            <div>
                                                <Label>Total Premium</Label>
                                                <div className="text-lg font-bold">{formatCurrency(calculationBreakdown.finalResults.sharePremium)}</div>
                                            </div>
                                            <div>
                                                <Label>Net Premium</Label>
                                                <div className="text-lg font-bold">{formatCurrency(calculationBreakdown.finalResults.totalNetPremium)}</div>
                                            </div>
                                            <div>
                                                <Label>Pro-Rata Premium</Label>
                                                <div className="text-lg font-bold">{formatCurrency(calculationBreakdown.finalResults.proRataPremium)}</div>
                                            </div>
                                            <div>
                                                <Label>Share Sum Insured</Label>
                                                <div className="text-lg font-bold">
                                                    {formatCurrency(calculationBreakdown.finalResults.shareSumInsured)}
                                                </div>
                                            </div>
                                            <div>
                                                <Label>Share Premium</Label>
                                                <div className="text-lg font-bold">{formatCurrency(calculationBreakdown.finalResults.sharePremium)}</div>
                                            </div>
                                            <div>
                                                <Label>Foreign Sum Insured</Label>
                                                <div className="text-lg font-bold">
                                                    {formatCurrency(calculationBreakdown.finalResults.foreignSumInsured)}{" "}
                                                    {calculationBreakdown.finalResults.foreignCurrency}
                                                </div>
                                            </div>
                                            <div>
                                                <Label>Foreign Premium</Label>
                                                <div className="text-lg font-bold">
                                                    {formatCurrency(calculationBreakdown.finalResults.foreignPremium)}{" "}
                                                    {calculationBreakdown.finalResults.foreignCurrency}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {showAddVehicleModal && (
                <AddPolicyVehicleModal
                    isOpen={showAddVehicleModal}
                    onClose={() => {
                        setShowAddVehicleModal(false)
                        setEditingVehicleId(null)
                    }}
                    onSave={handleSaveVehicle}
                    vehicle={editingVehicleId ? displayVehicles.find((v) => v.uiId === editingVehicleId) : undefined}
                />
            )}
        </div>
    )
}