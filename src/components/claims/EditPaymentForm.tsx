//@ts-nocheck
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "../../features/store";
import { Button } from "../ui/new-button";
import { Input } from "../ui/new-input";
import ClaimPaymentForm from "./ClaimPaymentForm";
import { confirmClaimPayment } from "../../features/reducers/claimsReducers/claimsSlice";

const EditPaymentForm = () => {
    const { claimPaidID } = useParams<{ claimPaidID?: string }>();
    const navigate = useNavigate();
    const dispatch = useDispatch<AppDispatch>();

    // Redux state
    const { loadingPayments, currentPayment } = useSelector((state: RootState) => state.claims);

    // Approval state
    const [confirmData, setConfirmData] = useState({
        chequeNo: "",
        paymentDate: new Date().toISOString().split("T")[0],
    });

    const handleConfirm = async () => {
        if (!claimPaidID || !currentPayment) return;
        try {
            const todayISO = new Date().toISOString();
            const payload = {
                chequeNo: confirmData.chequeNo || null,
                paymentDate: confirmData.paymentDate ? new Date(confirmData.paymentDate).toISOString() : todayISO,
                dischargeDate1: (currentPayment as any).dischargeDate1 || currentPayment.dischargeSignedDate || todayISO,
                dischargeDate2: (currentPayment as any).dischargeDate2 || currentPayment.dischargeSentDate || todayISO,
                dischargeDate3: (currentPayment as any).dischargeDate3 || currentPayment.dischargeReceivedDate || todayISO,
                confirmAction: "Approve"
            };

            console.group("✅ Claim Payment – Approve (Edit Flow)");
            console.log("ID:", claimPaidID);
            console.log("Payload →", payload);
            console.groupEnd();

            await dispatch(confirmClaimPayment({ id: Number(claimPaidID), payload })).unwrap();
            navigate("/claims/payments");
        } catch (err) {
            console.error("Failed to approve payment:", err);
        }
    };

    return (
        <div className="ccn-page">
            <div className="ccn-page-header">
                <div>
                    <h1 className="ccn-page-title">Edit / Approve Claim Payment</h1>
                    <p className="ccn-page-subtitle">Review payment details and adjust status.</p>
                </div>
            </div>

            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
                <ClaimPaymentForm
                    claimPaidID={claimPaidID}
                    onCancel={() => navigate("/claims/payments")}
                    onSuccess={() => navigate("/claims/payments")}
                />

                {/* approval Section - only if we have a payment record */}
                {claimPaidID && (
                    <div style={{
                        marginTop: '2rem',
                        padding: '1.5rem',
                        background: '#f8fafc',
                        borderRadius: '12px',
                        border: '1px solid #e5e7eb',
                        boxShadow: '0 1px 4px rgba(0,0,0,0.06)'
                    }}>
                        <h3 style={{ fontSize: '0.875rem', fontWeight: 700, color: '#1e40af', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '1.25rem', paddingBottom: '0.75rem', borderBottom: '2px solid #dbeafe' }}>
                            Approval & Confirmation
                        </h3>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem', marginBottom: '1.5rem' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                <label style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Cheque Reference (Optional)</label>
                                <Input
                                    value={confirmData.chequeNo}
                                    onChange={(e) => setConfirmData(p => ({ ...p, chequeNo: e.target.value }))}
                                    placeholder="CHQ-..."
                                />
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                <label style={{ fontSize: '11px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Payment Date</label>
                                <Input
                                    type="date"
                                    value={confirmData.paymentDate}
                                    onChange={(e) => setConfirmData(p => ({ ...p, paymentDate: e.target.value }))}
                                />
                            </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid #f1f5f9', paddingTop: '1.5rem' }}>
                            <Button
                                type="button"
                                className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-8 rounded shadow-sm"
                                onClick={handleConfirm}
                                disabled={loadingPayments}
                            >
                                {loadingPayments ? "Approving..." : "Approve Payment"}
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default EditPaymentForm;
