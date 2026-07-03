//@ts-nocheck
//@ts-nocheck
// @ts-nocheck
"use client"

import { useEffect, useState } from "react"
import { useDispatch, useSelector } from "react-redux"
import type { AppDispatch, RootState } from "../../features/store"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../ui/dialog"
import { Button } from "../ui/new-button"
import { Input } from "../ui/new-input"
import { Label } from "../ui/label"
import { toast } from "sonner"
import type { PolicyMotorVehicleUI, PolicyMotorAdjustment } from "../../types/underwriting"
import {
    calculateMotorBasicPremium,
    applyMotorDiscounts,
    applyMotorLoadings,
    calculateMotorFinalPremium,
} from "../../features/reducers/underwriteReducers/underwritingSlice"
// import "./AddVehicleModal.css"

interface AddPolicyVehicleModalProps {
    isOpen: boolean
    onClose: () => void
    onSave: (vehicle: PolicyMotorVehicleUI) => void
    vehicle?: PolicyMotorVehicleUI
}

export const AddPolicyVehicleModal = ({ isOpen, onClose, onSave, vehicle }: AddPolicyVehicleModalProps) => {
    const dispatch = useDispatch<AppDispatch>()
    const { motorAdjustmentOptions } = useSelector((state: RootState) => state.underwritings)
    const [calculatingStep, setCalculatingStep] = useState<string | null>(null)
    const [isSaving, setIsSaving] = useState(false)

    const initialForm = (): PolicyMotorVehicleUI => ({
        itemNo: vehicle?.itemNo ?? 1,
        vehicleRegNo: vehicle?.vehicleRegNo ?? "",
        vehicleUser: vehicle?.vehicleUser ?? "",
        vehicleType: vehicle?.vehicleType ?? "",
        vehicleMake: vehicle?.vehicleMake ?? "",
        vehicleModel: vehicle?.vehicleModel ?? "",
        chassisNo: vehicle?.chassisNo ?? "",
        engineNo: vehicle?.engineNo ?? "",
        color: vehicle?.color ?? "",
        modelYear: vehicle?.modelYear ?? new Date().getFullYear(),
        coverType: vehicle?.coverType ?? "Comprehensive",
        usage: vehicle?.usage ?? "Private",
        vehicleValue: vehicle?.vehicleValue ?? 0,
        premiumRate: vehicle?.premiumRate ?? 0,
        state: vehicle?.state ?? "",
        seatCapacity: vehicle?.seatCapacity ?? 0,
        waxCode: vehicle?.waxCode ?? "",
        location: vehicle?.location ?? "",
        startDate: vehicle?.startDate ?? new Date().toISOString().split("T")[0],
        endDate: vehicle?.endDate ?? new Date().toISOString().split("T")[0],
        trackingCost: vehicle?.trackingCost ?? 0,
        rescueCost: vehicle?.rescueCost ?? 0,
        discounts: vehicle?.discounts ?? [],
        loadings: vehicle?.loadings ?? [],
        _collapsed: false,
        _showDetails: false,
        uiId: vehicle?.uiId ?? `vehicle_${Date.now()}`,
    })

    const [formData, setFormData] = useState<PolicyMotorVehicleUI>(initialForm())
    const [calculatedPremium, setCalculatedPremium] = useState<{
        basicPremium?: number
        premiumAfterDiscounts?: number
        grossPremium?: number
        netPremium?: number
    }>({})

    useEffect(() => {
        if (vehicle) {
            setFormData(initialForm())
            // If vehicle has step data, populate calculated premium
            if (vehicle.step1_BasicPremium?.resultingAmount) {
                setCalculatedPremium(prev => ({
                    ...prev,
                    basicPremium: vehicle.step1_BasicPremium?.resultingAmount
                }))
            }
            if (vehicle.step4_FinalPremium?.resultingAmount) {
                setCalculatedPremium(prev => ({
                    ...prev,
                    netPremium: vehicle.step4_FinalPremium?.resultingAmount
                }))
            }
        }
    }, [vehicle])

    const handleInputChange = (field: keyof PolicyMotorVehicleUI, value: any) => {
        const numeric = ["vehicleValue", "premiumRate", "seatCapacity", "trackingCost", "rescueCost", "modelYear"]
        const parsed = numeric.includes(field as string) ? (value === "" ? 0 : Number(value)) : value
        setFormData((prev) => ({ ...prev, [field]: parsed }))
        // Reset calculations when fields change
        if (numeric.includes(field as string)) {
            setCalculatedPremium({})
        }
    }

    const handleAddDiscount = () => {
        const newDiscount: PolicyMotorAdjustment = {
            adjustmentName: "",
            adjustmentType: "Discount",
            rate: 0,
            appliedOn: "Premium",
            baseAmount: 0,
            amount: 0,
            sequenceOrder: formData.discounts.length + 1,
            formula: "",
        }
        setFormData((prev) => ({
            ...prev,
            discounts: [...prev.discounts, newDiscount],
        }))
    }

    const handleAddLoading = () => {
        const newLoading: PolicyMotorAdjustment = {
            adjustmentName: "",
            adjustmentType: "Loading",
            rate: 0,
            appliedOn: "SumInsured",
            baseAmount: 0,
            amount: 0,
            sequenceOrder: formData.loadings.length + 1,
            formula: "",
        }
        setFormData((prev) => ({
            ...prev,
            loadings: [...prev.loadings, newLoading],
        }))
    }

    const handleRemoveDiscount = (index: number) => {
        setFormData((prev) => ({
            ...prev,
            discounts: prev.discounts.filter((_, i) => i !== index),
        }))
    }

    const handleRemoveLoading = (index: number) => {
        setFormData((prev) => ({
            ...prev,
            loadings: prev.loadings.filter((_, i) => i !== index),
        }))
    }

    const handleAdjustmentChange = (
        type: "discount" | "loading",
        index: number,
        field: keyof PolicyMotorAdjustment,
        value: any,
    ) => {
        const numeric = ["rate", "baseAmount", "amount", "sequenceOrder"]
        const parsed = numeric.includes(field as string) ? (value === "" ? 0 : Number(value)) : value

        if (type === "discount") {
            const updated = [...formData.discounts]
            updated[index] = { ...updated[index], [field]: parsed }
            setFormData((prev) => ({ ...prev, discounts: updated }))
        } else {
            const updated = [...formData.loadings]
            updated[index] = { ...updated[index], [field]: parsed }
            setFormData((prev) => ({ ...prev, loadings: updated }))
        }
    }

    const handleCalculateStep1 = async () => {
        if (!formData.vehicleType || !formData.vehicleValue || !formData.premiumRate || !formData.coverType) {
            toast.warning("Please fill in vehicle type, value, rate, and cover type")
            return
        }

        setCalculatingStep("step1")
        try {
            const result = await (
                dispatch(
                    calculateMotorBasicPremium({
                        vehicleType: formData.vehicleType,
                        vehicleValue: formData.vehicleValue,
                        premiumRate: formData.premiumRate,
                        coverType: formData.coverType,
                        usage: formData.usage,
                    }),
                ) as any
            ).unwrap()

            setCalculatedPremium((prev) => ({
                ...prev,
                basicPremium: result.basicPremium,
            }))

            toast.success(`Basic Premium: ${formatCurrency(result.basicPremium)}`)
        } catch (err: any) {
            toast.error("Failed to calculate basic premium")
        } finally {
            setCalculatingStep(null)
        }
    }

    const handleApplyDiscountsAndLoadings = async () => {
        if (!calculatedPremium.basicPremium) {
            toast.warning("Calculate basic premium first")
            return
        }

        setCalculatingStep("apply")
        try {
            // Apply discounts
            let premiumAfterDiscounts = calculatedPremium.basicPremium
            if (formData.discounts.length > 0) {
                const discountResult = await (
                    dispatch(
                        applyMotorDiscounts({
                            basicPremium: calculatedPremium.basicPremium,
                            vehicleValue: formData.vehicleValue,
                            discounts: formData.discounts,
                        }),
                    ) as any
                ).unwrap()
                premiumAfterDiscounts = discountResult.premiumAfterDiscounts
                setCalculatedPremium((prev) => ({
                    ...prev,
                    premiumAfterDiscounts: discountResult.premiumAfterDiscounts,
                }))
                toast.success(`Premium After Discounts: ${formatCurrency(discountResult.premiumAfterDiscounts)}`)
            }

            // Apply loadings
            let grossPremium = premiumAfterDiscounts
            if (formData.loadings.length > 0) {
                const loadingResult = await (
                    dispatch(
                        applyMotorLoadings({
                            premiumAfterDiscounts: premiumAfterDiscounts,
                            vehicleValue: formData.vehicleValue,
                            loadings: formData.loadings,
                        }),
                    ) as any
                ).unwrap()
                grossPremium = loadingResult.grossPremium
                setCalculatedPremium((prev) => ({
                    ...prev,
                    grossPremium: loadingResult.grossPremium,
                }))
                toast.success(`Gross Premium: ${formatCurrency(loadingResult.grossPremium)}`)
            } else {
                // If no loadings, gross premium equals premium after discounts
                setCalculatedPremium((prev) => ({
                    ...prev,
                    grossPremium: premiumAfterDiscounts,
                }))
            }

            // Auto-calculate final premium
            await handleCalculateStep4(grossPremium)

        } catch (err: any) {
            if (err?.status == 400) {
                toast.error("Invalid discount or loading configuration")
            } else {
                toast.error("Failed to apply discounts or loadings")
            }
            console.log(err)
        } finally {
            setCalculatingStep(null)
        }
    }

    const handleCalculateStep4 = async (grossPremium?: number) => {
        const premium = grossPremium || calculatedPremium.grossPremium
        if (!premium) {
            toast.warning("Calculate gross premium first")
            return
        }

        setCalculatingStep("step4")
        try {
            const result = await (
                dispatch(
                    calculateMotorFinalPremium({
                        grossPremium: premium,
                        trackingCost: formData.trackingCost || 0,
                        rescueCost: formData.rescueCost || 0,
                    }),
                ) as any
            ).unwrap()

            setCalculatedPremium((prev) => ({
                ...prev,
                netPremium: result.netPremium,
            }))

            toast.success(`Net Premium: ${formatCurrency(result.netPremium)}`)
        } catch (err: any) {
            toast.error("Failed to calculate final premium")
        } finally {
            setCalculatingStep(null)
        }
    }

    const handleSave = () => {
        if (!formData.vehicleRegNo || !formData.vehicleType) {
            toast.warning("Please fill in vehicle registration and type")
            return
        }

        setIsSaving(true)

        // Save the vehicle with all calculated values
        const vehicleToSave = {
            ...formData,
            // Add calculated values to the vehicle object
            step1_BasicPremium: calculatedPremium.basicPremium ? {
                stepName: "Basic Premium",
                startingAmount: formData.vehicleValue,
                adjustments: [],
                totalAdjustment: 0,
                resultingAmount: calculatedPremium.basicPremium,
                formula: `${formData.vehicleValue} × ${formData.premiumRate}%`
            } : undefined,
            step4_FinalPremium: calculatedPremium.netPremium ? {
                stepName: "Final Premium",
                startingAmount: calculatedPremium.grossPremium || calculatedPremium.premiumAfterDiscounts || calculatedPremium.basicPremium || 0,
                adjustments: [],
                totalAdjustment: 0,
                resultingAmount: calculatedPremium.netPremium,
                formula: `Gross Premium + Tracking + Rescue`
            } : undefined,
        }

        onSave(vehicleToSave)
        setFormData(initialForm())
        setCalculatedPremium({})
        setIsSaving(false)
        toast.success("Vehicle saved successfully!")
    }

    const formatCurrency = (amount: number | null | undefined) => {
        if (amount === null || amount === undefined) return "N/A"
        return new Intl.NumberFormat("en-NG", {
            style: "currency",
            currency: "NGN",
        }).format(amount)
    }

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="add-vehicle-modal max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{vehicle ? "Edit Policy Vehicle" : "Add Policy New Vehicle"}</DialogTitle>
                </DialogHeader>

                <div className="modal-content">
                    {/* Vehicle Information */}
                    <div className="form-section">
                        <h4>Vehicle Information</h4>
                        <div className="form-grid grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="form-field">
                                <Label htmlFor="vehicleRegNo">Registration No *</Label>
                                <Input
                                    id="vehicleRegNo"
                                    value={formData.vehicleRegNo}
                                    onChange={(e) => handleInputChange("vehicleRegNo", e.target.value)}
                                    placeholder="e.g., ABC-123-XY"
                                />
                            </div>

                            <div className="form-field">
                                <Label htmlFor="vehicleType">Vehicle Type *</Label>
                                <select
                                    id="vehicleType"
                                    value={formData.vehicleType}
                                    onChange={(e) => handleInputChange("vehicleType", e.target.value)}
                                    className="form-select w-full p-2 border rounded-md"
                                >
                                    <option value="">Select Type</option>
                                    <option value="Private Car">Private Car</option>
                                    <option value="Commercial Vehicle">Commercial Vehicle</option>
                                    <option value="Motorcycle">Motorcycle</option>
                                    <option value="Truck">Truck</option>
                                    <option value="Bus">Bus</option>
                                </select>
                            </div>

                            <div className="form-field">
                                <Label htmlFor="vehicleMake">Make</Label>
                                <Input
                                    id="vehicleMake"
                                    value={formData.vehicleMake}
                                    onChange={(e) => handleInputChange("vehicleMake", e.target.value)}
                                    placeholder="e.g., Toyota"
                                />
                            </div>

                            <div className="form-field">
                                <Label htmlFor="vehicleModel">Model</Label>
                                <Input
                                    id="vehicleModel"
                                    value={formData.vehicleModel}
                                    onChange={(e) => handleInputChange("vehicleModel", e.target.value)}
                                    placeholder="e.g., Camry"
                                />
                            </div>

                            <div className="form-field">
                                <Label htmlFor="modelYear">Model Year</Label>
                                <Input
                                    id="modelYear"
                                    type="number"
                                    value={formData.modelYear}
                                    onChange={(e) => handleInputChange("modelYear", e.target.value)}
                                />
                            </div>

                            <div className="form-field">
                                <Label htmlFor="color">Color</Label>
                                <Input
                                    id="color"
                                    value={formData.color}
                                    onChange={(e) => handleInputChange("color", e.target.value)}
                                    placeholder="e.g., Silver"
                                />
                            </div>

                            <div className="form-field">
                                <Label htmlFor="chassisNo">Chassis No</Label>
                                <Input
                                    id="chassisNo"
                                    value={formData.chassisNo}
                                    onChange={(e) => handleInputChange("chassisNo", e.target.value)}
                                />
                            </div>

                            <div className="form-field">
                                <Label htmlFor="engineNo">Engine No</Label>
                                <Input
                                    id="engineNo"
                                    value={formData.engineNo}
                                    onChange={(e) => handleInputChange("engineNo", e.target.value)}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Coverage Information */}
                    <div className="form-section">
                        <h4>Coverage Information</h4>
                        <div className="form-grid grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="form-field">
                                <Label htmlFor="coverType">Cover Type *</Label>
                                <select
                                    id="coverType"
                                    value={formData.coverType}
                                    onChange={(e) => handleInputChange("coverType", e.target.value)}
                                    className="form-select w-full p-2 border rounded-md"
                                >
                                    {motorAdjustmentOptions?.coverTypes && motorAdjustmentOptions.coverTypes.length > 0 ? (
                                        motorAdjustmentOptions.coverTypes.map((type) => (
                                            <option key={type} value={type}>
                                                {type.replace(/_/g, " ")}
                                            </option>
                                        ))
                                    ) : (
                                        <>
                                            <option value="Comprehensive">Comprehensive</option>
                                            <option value="Third Party">Third Party</option>
                                            <option value="Third Party Fire & Theft">Third Party Fire & Theft</option>
                                        </>
                                    )}
                                </select>
                            </div>

                            <div className="form-field">
                                <Label htmlFor="usage">Usage *</Label>
                                <select
                                    id="usage"
                                    value={formData.usage}
                                    onChange={(e) => handleInputChange("usage", e.target.value)}
                                    className="form-select w-full p-2 border rounded-md"
                                >
                                    {motorAdjustmentOptions?.usageTypes && motorAdjustmentOptions.usageTypes.length > 0 ? (
                                        motorAdjustmentOptions.usageTypes.map((type) => (
                                            <option key={type} value={type}>
                                                {type.replace(/_/g, " ")}
                                            </option>
                                        ))
                                    ) : (
                                        <>
                                            <option value="Private">Private</option>
                                            <option value="Commercial">Commercial</option>
                                            <option value="Hire">Hire</option>
                                        </>
                                    )}
                                </select>
                            </div>

                            <div className="form-field">
                                <Label htmlFor="vehicleValue">Vehicle Value *</Label>
                                <Input
                                    id="vehicleValue"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={formData.vehicleValue}
                                    onChange={(e) => handleInputChange("vehicleValue", e.target.value)}
                                />
                            </div>

                            <div className="form-field">
                                <Label htmlFor="premiumRate">Premium Rate (%) *</Label>
                                <Input
                                    id="premiumRate"
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="0.01"
                                    value={formData.premiumRate}
                                    onChange={(e) => handleInputChange("premiumRate", e.target.value)}
                                />
                            </div>

                            <div className="form-field">
                                <Label htmlFor="seatCapacity">Seat Capacity</Label>
                                <Input
                                    id="seatCapacity"
                                    type="number"
                                    min="0"
                                    value={formData.seatCapacity}
                                    onChange={(e) => handleInputChange("seatCapacity", e.target.value)}
                                />
                            </div>

                            <div className="form-field">
                                <Label htmlFor="location">Location</Label>
                                <Input
                                    id="location"
                                    value={formData.location}
                                    onChange={(e) => handleInputChange("location", e.target.value)}
                                    placeholder="e.g., Lagos"
                                />
                            </div>
                        </div>

                        {/* Calculation Results Section */}
                        <div className="flex flex-wrap items-center justify-between mt-4 pt-4 border-t gap-4">
                            <div className="">
                                <h5 className="font-medium">Calculation Results</h5>
                                {calculatedPremium.basicPremium && (
                                    <div className="result-row flex justify-between gap-4 mt-1">
                                        <span>Basic Premium:</span>
                                        <span className="font-medium">{formatCurrency(calculatedPremium.basicPremium)}</span>
                                    </div>
                                )}
                                {calculatedPremium.premiumAfterDiscounts && (
                                    <div className="result-row flex justify-between gap-4 mt-1">
                                        <span>After Discounts:</span>
                                        <span className="font-medium">{formatCurrency(calculatedPremium.premiumAfterDiscounts)}</span>
                                    </div>
                                )}
                                {calculatedPremium.grossPremium && (
                                    <div className="result-row flex justify-between gap-4 mt-1">
                                        <span>Gross Premium:</span>
                                        <span className="font-medium">{formatCurrency(calculatedPremium.grossPremium)}</span>
                                    </div>
                                )}
                                {calculatedPremium.netPremium && (
                                    <div className="result-row flex justify-between gap-4 mt-1 border-t pt-1">
                                        <span className="font-bold">Net Premium:</span>
                                        <span className="font-bold">{formatCurrency(calculatedPremium.netPremium)}</span>
                                    </div>
                                )}
                                {!calculatedPremium.basicPremium && (
                                    <div className="text-sm text-gray-400 mt-1">Click "Calculate Basic Premium" to start</div>
                                )}
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <Button 
                                    onClick={handleCalculateStep1} 
                                    disabled={calculatingStep !== null} 
                                    size="sm"
                                    variant="outline"
                                >
                                    {calculatingStep === "step1" ? "Calculating..." : "Basic Premium"}
                                </Button>
                                <Button 
                                    onClick={handleApplyDiscountsAndLoadings}
                                    disabled={calculatingStep !== null || !calculatedPremium.basicPremium}
                                    size="sm"
                                    variant="outline"
                                >
                                    {calculatingStep === "apply" ? "Applying..." : "Apply Discounts & Loadings"}
                                </Button>
                            </div>
                        </div>
                    </div>

                    {/* Additional Costs */}
                    <div className="form-section">
                        <h4>Additional Costs</h4>
                        <div className="form-grid grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="form-field">
                                <Label htmlFor="trackingCost">Tracking Cost</Label>
                                <Input
                                    id="trackingCost"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={formData.trackingCost}
                                    onChange={(e) => handleInputChange("trackingCost", e.target.value)}
                                    placeholder="0.00"
                                />
                            </div>

                            <div className="form-field">
                                <Label htmlFor="rescueCost">Rescue Cost</Label>
                                <Input
                                    id="rescueCost"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={formData.rescueCost}
                                    onChange={(e) => handleInputChange("rescueCost", e.target.value)}
                                    placeholder="0.00"
                                />
                            </div>
                        </div>
                        <div className="mt-2">
                            <Button 
                                onClick={() => handleCalculateStep4()}
                                disabled={calculatingStep !== null || !calculatedPremium.grossPremium}
                                size="sm"
                                variant="outline"
                            >
                                {calculatingStep === "step4" ? "Calculating..." : "Calculate Final Premium"}
                            </Button>
                        </div>
                    </div>

                    {/* Discounts */}
                    <div className="form-section">
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <h4>Discounts ({formData.discounts.length})</h4>
                            <Button onClick={handleAddDiscount} size="sm" variant="outline">
                                Add Discount
                            </Button>
                        </div>
                        <div className="flex flex-col-reverse gap-3">
                            {formData.discounts.length === 0 ? (
                                <div className="text-sm text-gray-400 py-2">No discounts added. Click "Add Discount" to apply one.</div>
                            ) : (
                                formData.discounts.map((discount, index) => (
                                    <div key={index} className="adjustment-item border p-3 rounded-md">
                                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                                            <div className="form-field">
                                                <Label>Name</Label>
                                                <Input
                                                    list={`discount-options-${index}`}
                                                    value={discount.adjustmentName}
                                                    onChange={(e) => handleAdjustmentChange("discount", index, "adjustmentName", e.target.value)}
                                                    placeholder="e.g., NCB Discount"
                                                />
                                                {motorAdjustmentOptions?.standardDiscounts && (
                                                    <datalist id={`discount-options-${index}`}>
                                                        {motorAdjustmentOptions.standardDiscounts.map((opt) => (
                                                            <option key={opt} value={opt} />
                                                        ))}
                                                    </datalist>
                                                )}
                                            </div>

                                            <div className="form-field">
                                                <div className="w-full flex justify-between">
                                                    <Label>Rate (%)</Label>
                                                    <Label className="text-xs">{calculatedPremium.basicPremium ? formatCurrency(calculatedPremium.basicPremium * (discount.rate / 100)) : "N/A"}</Label>
                                                </div>
                                                <Input
                                                    type="number"
                                                    min="0"
                                                    max="100"
                                                    step="0.01"
                                                    value={discount.rate}
                                                    onChange={(e) => handleAdjustmentChange("discount", index, "rate", e.target.value)}
                                                    placeholder="0"
                                                />
                                            </div>

                                            <div className="form-field">
                                                <Label>Applied On</Label>
                                                <select
                                                    value={discount.appliedOn}
                                                    onChange={(e) => handleAdjustmentChange("discount", index, "appliedOn", e.target.value)}
                                                    className="form-select w-full p-2 border rounded-md"
                                                >
                                                    <option value="Premium">Premium</option>
                                                    <option value="SumInsured">Sum Insured</option>
                                                </select>
                                            </div>

                                            <div className="flex items-end">
                                                <Button
                                                    onClick={() => handleRemoveDiscount(index)}
                                                    size="sm"
                                                    variant="outline"
                                                    className="text-red-600 border-red-600 w-full"
                                                >
                                                    Remove
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Loadings */}
                    <div className="form-section">
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <h4>Loadings ({formData.loadings.length})</h4>
                            <Button onClick={handleAddLoading} size="sm" variant="outline">
                                Add Loading
                            </Button>
                        </div>
                        <div className="flex flex-col-reverse gap-3">
                            {formData.loadings.length === 0 ? (
                                <div className="text-sm text-gray-400 py-2">No loadings added. Click "Add Loading" to apply one.</div>
                            ) : (
                                formData.loadings.map((loading, index) => (
                                    <div key={index} className="adjustment-item border p-3 rounded-md">
                                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                                            <div className="form-field">
                                                <Label>Name</Label>
                                                <Input
                                                    list={`loading-options-${index}`}
                                                    value={loading.adjustmentName}
                                                    onChange={(e) => handleAdjustmentChange("loading", index, "adjustmentName", e.target.value)}
                                                    placeholder="e.g., Inexperienced Driver"
                                                />
                                                {motorAdjustmentOptions?.standardLoadings && (
                                                    <datalist id={`loading-options-${index}`}>
                                                        {motorAdjustmentOptions.standardLoadings.map((opt) => (
                                                            <option key={opt} value={opt} />
                                                        ))}
                                                    </datalist>
                                                )}
                                            </div>

                                            <div className="form-field">
                                                <div className="w-full flex justify-between">
                                                    <Label>Rate (%)</Label>
                                                    <Label className="text-xs">{calculatedPremium.premiumAfterDiscounts ? formatCurrency(calculatedPremium.premiumAfterDiscounts * (loading.rate / 100)) : "N/A"}</Label>
                                                </div>
                                                <Input
                                                    type="number"
                                                    min="0"
                                                    max="100"
                                                    step="0.01"
                                                    value={loading.rate}
                                                    onChange={(e) => handleAdjustmentChange("loading", index, "rate", e.target.value)}
                                                    placeholder="0"
                                                />
                                            </div>

                                            <div className="form-field">
                                                <Label>Applied On</Label>
                                                <select
                                                    value={loading.appliedOn}
                                                    onChange={(e) => handleAdjustmentChange("loading", index, "appliedOn", e.target.value)}
                                                    className="form-select w-full p-2 border rounded-md"
                                                >
                                                    <option value="SumInsured">Sum Insured</option>
                                                    <option value="Premium">Premium</option>
                                                </select>
                                            </div>

                                            <div className="flex items-end">
                                                <Button
                                                    onClick={() => handleRemoveLoading(index)}
                                                    size="sm"
                                                    variant="outline"
                                                    className="text-red-600 border-red-600 w-full"
                                                >
                                                    Remove
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    <div className="modal-actions flex justify-end gap-3 mt-4 pt-4 border-t">
                        <Button 
                            disabled={isSaving || calculatingStep !== null} 
                            onClick={handleSave} 
                            className="w-[120px] bg-indigo-600 hover:bg-indigo-700"
                        >
                            {isSaving ? (
                                <>
                                    <span className="animate-spin inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2"></span>
                                    Saving...
                                </>
                            ) : (
                                "Save Vehicle"
                            )}
                        </Button>
                        <Button onClick={onClose} variant="outline" disabled={isSaving}>
                            Cancel
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}

export default AddPolicyVehicleModal