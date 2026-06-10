//@ts-nocheck
//@ts-nocheck
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { FileText, Calculator, File, ScrollText, AlertCircle, Paperclip, FileCode2 } from "lucide-react";
import type { RootState } from "../../../features/store";
import "./PolicyTabs.css";
import { useComingSoon } from "./coming-soon-context";

const PolicyTabs = () => {
    const navigate = useNavigate();
    const { policyNo } = useParams<{ policyNo: string }>();
    const location = useLocation();
    const { comingSoonTab, setComingSoonTab } = useComingSoon();

    console.log("[PolicyTabs] render, comingSoonTab:", comingSoonTab);

    const { currentPolicy } = useSelector((state: RootState) => state.underwritings);
    const { risks } = useSelector((state: RootState) => state.risks);

    // Determine active tab based on path
    let activeTab = "details";
    if (location.pathname.includes("/calculator")) {
        activeTab = "calculator";
    } else if (location.pathname.includes("/policy-doc")) {
        activeTab = "policy-doc";
    } else if (location.pathname.includes("/debit-note")) {
        activeTab = "debit-note";
    }

    const handleTabClick = (tab: string) => {
        if (!policyNo) return;
        setComingSoonTab(null);

        switch (tab) {
            case "details":
                navigate(`/underwritings/edit/${encodeURIComponent(policyNo)}`);
                break;
            case "calculator":
                navigate(`/underwritings/edit/${encodeURIComponent(policyNo)}/calculator`);
                break;
            case "debit-note":
                navigate(`/underwritings/edit/${encodeURIComponent(policyNo)}/debit-note`);
                break;
            case "policy-doc":
                navigate(`/underwritings/edit/${encodeURIComponent(policyNo)}/policy-doc`);
                break;
            case "endorsements":
            case "claims":
                break;
        }
    };

    const handleComingSoonTab = (tabName: string) => {
        setComingSoonTab(tabName);
    };

    const riskName = risks.find(r => r.riskID === currentPolicy?.riskID)?.riskName || "Risk";

    return (
        <div className="pc-tabs-container">
            <div className="pc-tabs-list">
                <button
                    className={`pc-tab-item ${activeTab === "details" && !comingSoonTab ? "active" : ""}`}
                    onClick={() => handleTabClick("details")}
                >
                    <div className="pc-tab-divider"></div>
                    <FileText className="w-4 h-4 mr-2" />
                    Policy Info
                </button>
                <button
                    className={`pc-tab-item ${activeTab === "calculator" && !comingSoonTab ? "active" : ""}`}
                    onClick={() => handleTabClick("calculator")}
                >
                    <div className="pc-tab-divider"></div>
                    <Calculator className="w-4 h-4 mr-2" />
                    {riskName} Details
                </button>
                <button
                    className={`pc-tab-item ${activeTab === "debit-note" && !comingSoonTab ? "active" : ""}`}
                    onClick={() => handleTabClick("debit-note")}
                >
                    <div className="pc-tab-divider"></div>
                    <ScrollText className="w-4 h-4 mr-2" />
                    Debit Notes
                </button>
                <button
                    className={`pc-tab-item ${comingSoonTab === "coins" ? "active" : ""}`}
                    onClick={() => handleComingSoonTab("coins")}
                >
                    <div className="pc-tab-divider"></div>
                    <FileText className="w-4 h-4 mr-2" />
                    CoIns.(Ceded) <span className="pc-badge-soon">Soon</span>
                </button>
                <button
                    className={`pc-tab-item ${comingSoonTab === "orc" ? "active" : ""}`}
                    onClick={() => handleComingSoonTab("orc")}
                >
                    <div className="pc-tab-divider"></div>
                    <FileText className="w-4 h-4 mr-2" />
                    ORC Notes <span className="pc-badge-soon">Soon</span>
                </button>
                <button
                    className={`pc-tab-item ${activeTab === "policy-doc" && !comingSoonTab ? "active" : ""}`}
                    onClick={() => handleTabClick("policy-doc")}
                >
                    <div className="pc-tab-divider"></div>
                    <FileCode2 className="w-4 h-4 mr-2" />
                    Policy Doc
                </button>
                <button
                    className={`pc-tab-item ${comingSoonTab === "claims" ? "active" : ""}`}
                    onClick={() => handleComingSoonTab("claims")}
                >
                    <div className="pc-tab-divider"></div>
                    <AlertCircle className="w-4 h-4 mr-2" />
                    Claim <span className="pc-badge-soon">Soon</span>
                </button>
                <button
                    className={`pc-tab-item ${comingSoonTab === "attach" ? "active" : ""}`}
                    onClick={() => handleComingSoonTab("attach")}
                >
                    <div className="pc-tab-divider"></div>
                    <Paperclip className="w-4 h-4 mr-2" />
                    Attachments
                </button>
            </div>
        </div>
    );
};

export default PolicyTabs;
