//@ts-nocheck
import { useNavigate, useParams } from "react-router-dom";
import ClaimNotificationForm, { type ClaimNotificationFormData } from "./ClaimNotificationForm";
import "./CreateClaimsNotification.css";

const EditClaimsNotification = () => {
    const navigate = useNavigate();
    const { notificationId } = useParams<{ notificationId?: string }>();

    const handleSuccess = (data: ClaimNotificationFormData) => {
        console.log("Notification updated successfully:", data);
        navigate("/claims/notifications");
    };

    return (
        <div className="ccn-page">
            <div className="ccn-page-header" style={{ paddingLeft: 0, paddingRight: 0 }}>
                <div>
                    <h1 className="ccn-page-title">Edit Claims Notification</h1>
                    <p className="ccn-page-subtitle">Update claims notification details and loss information.</p>
                </div>
            </div>

            <ClaimNotificationForm
                notificationIdParam={notificationId}
                onCancel={() => navigate("/claims/notifications")}
                onSuccess={handleSuccess}
            />
        </div>
    );
};

export default EditClaimsNotification;
