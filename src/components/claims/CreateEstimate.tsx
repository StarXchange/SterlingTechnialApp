//@ts-nocheck
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "../ui/new-button";
import EstimateTabs from "./EstimateTabs";
import RegisterClaimForm, { type RegisterClaimFormData } from "./RegisterClaimForm";

const CreateEstimate = () => {
    const navigate = useNavigate();
    const { claimNo } = useParams<{ claimNo?: string }>();

    const handleSuccess = (data: RegisterClaimFormData) => {
        console.log("Claim Registration (Estimate) saved successfully:", data);
        // Optionally navigate or show toast
        navigate(-1);
    };

    return (
        <div className="flex flex-col h-full bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            {/* ── Tab bar — pinned at top ─── */}
            <div className="flex-none bg-white z-10">
                <EstimateTabs />
            </div>

            {/* ── Scrollable content area ─────────────────────── */}
            <div className="flex-1 overflow-y-auto relative bg-[#f9fafb] no-scrollbar">
                <div className="max-w-[1100px] mx-auto min-h-full px-8 py-7">

                    {/* Page header */}
                    <div className="ccn-page-header" style={{ paddingLeft: 0, paddingRight: 0 }}>
                        <div>
                            <h1>{claimNo ? "Claim Edit" : "Claim Edit"}</h1>
                            <p>{claimNo ? "View or modify claim registration details" : "Edit claim details"}</p>
                        </div>
                        <Button variant="outline" onClick={() => navigate("/claims/reserved")}>← Back</Button>
                    </div>

                    {/* Reusable Form */}
                    <RegisterClaimForm
                        claimNo={claimNo} // This can also just be for display, it is passed down
                        estimationId={claimNo} // Pass the route param down as estimationId so RegisterClaimForm fetches it
                        submitLabel="Save Changes"
                        onCancel={() => navigate("/claims/reserved")}
                        onSuccess={handleSuccess}
                    />

                </div>
            </div>
        </div>
    );
};

export default CreateEstimate;
