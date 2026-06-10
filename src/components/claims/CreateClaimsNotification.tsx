//@ts-nocheck
import { useNavigate } from "react-router-dom";
import ClaimNotificationForm, { type ClaimNotificationFormData } from "./ClaimNotificationForm";
import "./CreateClaimsNotification.css";

const CreateClaimsNotification = () => {
    const navigate = useNavigate();

    const handleSuccess = (data: ClaimNotificationFormData) => {
        console.log("Notification saved successfully:", data);
        navigate("/claims/notifications");
    };

    return (
        <div className="ccn-page">
            <div className="ccn-page-header" style={{ paddingLeft: 0, paddingRight: 0 }}>
                <div>
                    <h1 className="ccn-page-title">Create Claims Notification</h1>
                    <p className="ccn-page-subtitle">Start a new claim by selecting a debit note and providing loss details.</p>
                </div>
            </div>
            
            <ClaimNotificationForm 
                onCancel={() => navigate("/claims/notifications")}
                onSuccess={handleSuccess}
            />
        </div>
    );
};

export default CreateClaimsNotification;
