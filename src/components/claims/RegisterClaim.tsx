//@ts-nocheck
import { useNavigate, useParams } from "react-router-dom";
import RegisterClaimForm, { type RegisterClaimFormData } from "./RegisterClaimForm";

const RegisterClaim = () => {
    const navigate = useNavigate();
    const { notificationId } = useParams<{ notificationId?: string }>();

    const handleSuccess = (data: RegisterClaimFormData) => {
        console.log("Claim registered successfully:", data);
        navigate("/claims/reserved");
    };

    return (
        <div className="ccn-page">
            <div className="ccn-page-header">
                <div>
                    <h1 className="ccn-page-title">Register Claim</h1>
                    <p className="ccn-page-subtitle">Complete the claim registration by providing all necessary details.</p>
                </div>
            </div>

            <RegisterClaimForm
                notificationIdParam={notificationId}
                onCancel={() => navigate("/claims/reserved")}
                onSuccess={handleSuccess}
            />
        </div>
    );
};

export default RegisterClaim;
