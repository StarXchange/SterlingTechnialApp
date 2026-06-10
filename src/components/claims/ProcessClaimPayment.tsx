//@ts-nocheck
import { useNavigate, useParams } from "react-router-dom";
import ClaimPaymentForm, { type ClaimPaymentFormData } from "./ClaimPaymentForm";

const ProcessClaimPayment = () => {
    const navigate = useNavigate();
    const { claimNo, estimateId } = useParams<{ claimNo?: string; estimateId?: string }>();

    const handleSuccess = (data: ClaimPaymentFormData) => {
        console.log("Claim payment processed successfully:", data);
        navigate("/claims/payments");
    };

    return (
        <div className="ccn-page">
            <div className="ccn-page-header">
                <div>
                    <h1 className="ccn-page-title">Process Claim Payment</h1>
                    <p className="ccn-page-subtitle">Provide details for the claim payment adjustment and authorization.</p>
                </div>
            </div>

            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
                <ClaimPaymentForm
                    claimNo={claimNo}
                    estimateId={estimateId}
                    onCancel={() => navigate("/claims/reserved")}
                    onSuccess={handleSuccess}
                />
            </div>
        </div>
    );
};

export default ProcessClaimPayment;

