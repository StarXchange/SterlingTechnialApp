//@ts-nocheck
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Archive, FileBarChart2, Paperclip, MessageSquare } from "lucide-react";
import { useSelector } from "react-redux";
import type { RootState } from "../../features/store";
import "./EstimateTabs.css";

const EstimateTabs = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { claimNo } = useParams<{ claimNo?: string }>();

    const { risks } = useSelector((state: RootState) => state.risks);

    // Determine active tab from path segment
    const path = location.pathname;
    let activeTab = "reserved";
    if (path.includes("/estimate-details")) activeTab = "estimate-details";
    else if (path.includes("/documents")) activeTab = "documents";
    else if (path.includes("/notes")) activeTab = "notes";

    const handleTabClick = (tab: string) => {
        const base = `/claims/reserved/estimate/${claimNo ?? "create"}`;
        switch (tab) {
            case "reserved": navigate(`${base}`); break;
            case "estimate-details": navigate(`${base}/estimate-details`); break;
            case "documents": navigate(`${base}/documents`); break;
            case "notes": navigate(`${base}/notes`); break;
        }
    };

    // Try to find risk name from Redux (will show once policy is loaded)
    const { currentPolicy } = useSelector((state: RootState) => state.underwritings);
    const riskName = risks.find(r => r.riskID === currentPolicy?.riskID)?.riskName ?? "Fire";

    return (
        <div className="et-tabs-container">
            <div className="et-tabs-list">
                {/* Tab 1: Reserved Claims */}
                <button
                    className={`et-tab-item ${activeTab === "reserved" ? "active" : ""}`}
                    onClick={() => handleTabClick("reserved")}
                >
                    <div className="et-tab-divider" />
                    <Archive className="w-4 h-4 mr-2" />
                    Reserved Claims
                </button>

                {/* Tab 2: {Risk} Estimate Details */}
                <button
                    className={`et-tab-item ${activeTab === "estimate-details" ? "active" : ""}`}
                    onClick={() => handleTabClick("estimate-details")}
                >
                    <div className="et-tab-divider" />
                    <FileBarChart2 className="w-4 h-4 mr-2" />
                    {riskName} Estimate Details
                </button>

                {/* Tab 3: Attached Documents */}
                <button
                    className={`et-tab-item ${activeTab === "documents" ? "active" : ""}`}
                    onClick={() => handleTabClick("documents")}
                    disabled
                >
                    <div className="et-tab-divider" />
                    <Paperclip className="w-4 h-4 mr-2" />
                    Attached Documents <span className="et-badge-soon">Soon</span>
                </button>

                {/* Tab 4: Claims Notes */}
                <button
                    className={`et-tab-item ${activeTab === "notes" ? "active" : ""}`}
                    onClick={() => handleTabClick("notes")}
                    disabled
                >
                    <div className="et-tab-divider" />
                    <MessageSquare className="w-4 h-4 mr-2" />
                    Claims Notes <span className="et-badge-soon">Soon</span>
                </button>
            </div>
        </div>
    );
};

export default EstimateTabs;
