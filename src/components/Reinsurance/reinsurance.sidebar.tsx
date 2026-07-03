//@ts-nocheck
import React, { useState, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { getAllRisks } from "../../features/reducers/adminReducers/riskSlice";
import type { AppDispatch, RootState } from "../../features/store";
import { SERVER_URL } from "../../utils/constants";
import { ChevronDown } from "lucide-react";

const SIDEBAR_BG = "#0d47a1";
const ACTIVE_BG = "rgba(255,255,255,0.15)";
const HOVER_BG = "rgba(255,255,255,0.08)";

const ReinsuranceSidebar: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const location = useLocation();
  const { risks } = useSelector((s: RootState) => s.risks);

  const [openSections, setOpenSections] = useState({
    facultativeInwards: false,
    facultativeOutwards: false,
    treaties: false,
    authorization: false,
    maintenance: false,
  });

  const treatySubItems = useMemo(() => [
    { path: "/reinsurance/treaties/process-underwriting-treaty", label: "Process Underwriting Treaty", icon: "⚙️", id: "process-underwriting" },
    { path: "/reinsurance/treaties/ri-distribution", label: "RI Distribution", icon: "🔄", id: "ri-distribution" },
    { path: "/reinsurance/treaties/final-ri-distribution", label: "Final RI Distribution", icon: "✅", id: "final-ri-distribution" },
    { path: "/reinsurance/treaties/process-claims-paid", label: "Process Claims Paid", icon: "💰", id: "process-claims-paid" },
    { path: "/reinsurance/treaties/claims-paid-recoveries", label: "Claims Paid Recoveries", icon: "📥", id: "claims-paid-recoveries" },
    { path: "/reinsurance/treaties/process-outstanding-claims", label: "Process Outstanding Claims", icon: "⏳", id: "process-outstanding-claims" },
    { path: "/reinsurance/treaties/outstanding-claims-recoveries", label: "Outstanding Claims Recoveries", icon: "📤", id: "outstanding-claims-recoveries" },
    { path: "/reinsurance/treaties/premium-losses-summary", label: "Premium and Losses Summary", icon: "📊", id: "premium-losses-summary" },
    { path: "/reinsurance/treaties/premium-adjustment-profit-commission", label: "Premium Adjustment & Profit", icon: "📈", id: "premium-adjustment-profit-commission" },
  ], []);

  const maintenanceSubItems = useMemo(() => [
    { path: "/reinsurance/maintenance/treaty-distribution", label: "Treaty Distribution", icon: "📋", id: "treaty-distribution" },
    { path: "/reinsurance/maintenance/bond-quota-share-rates", label: "Bond Quota Share Rates", icon: "📊", id: "bond-quota-share-rates" },
    { path: "/reinsurance/maintenance/risk-profile-ranges", label: "Risk Profile Ranges", icon: "📈", id: "risk-profile-ranges" },
    { path: "/reinsurance/maintenance/treaty-proportion-rules", label: "Treaty Proportion Rules", icon: "⚖️", id: "treaty-proportion-rules" },
    { path: "/reinsurance/maintenance/excess-of-loss-treaty-rules", label: "Excess of Loss Treaty Rules", icon: "🔒", id: "excess-of-loss-treaty-rules" },
    { path: "/reinsurance/maintenance/loss-ratio-range", label: "Loss Ratio Range", icon: "📉", id: "loss-ratio-range" },
    { path: "/reinsurance/maintenance/risk-classification", label: "Risk Classification", icon: "🏷️", id: "risk-classification" },
  ], []);

  const navItems = useMemo(() => ({
    facultativeInwards: [
      { path: "/reinsurance/facultative-inwards", label: "All Inwards", icon: "📥", id: "all-inwards" },
      ...(risks || []).map((risk) => ({
        path: `/reinsurance/facultative-inwards/${risk.riskID}`,
        label: risk.riskName,
        icon: "🔸",
        id: `inwards-${risk.riskID}`,
      })),
    ],
    facultativeOutwards: [
      { path: "/reinsurance/facultative-outwards", label: "All Outwards", icon: "📤", id: "all-outwards" },
      ...(risks || []).map((risk) => ({
        path: `/reinsurance/facultative-outwards/${risk.riskID}`,
        label: risk.riskName,
        icon: "🔸",
        id: `outwards-${risk.riskID}`,
      })),
    ],
    authorization: [
      { path: "/reinsurance/authorization", label: "All Authorizations", icon: "✓", id: "all-auth" },
      ...(risks || []).map((risk) => ({
        path: `/reinsurance/authorization/${risk.riskID}`,
        label: risk.riskName,
        icon: "🔸",
        id: `auth-${risk.riskID}`,
      })),
    ],
  }), [risks]);

  const toggleSection = (section: keyof typeof openSections) => {
    const needsRisks = ["facultativeInwards", "facultativeOutwards", "authorization"];
    if (needsRisks.includes(section) && !openSections[section] && (!risks || risks.length === 0)) {
      dispatch(getAllRisks({ 
        pageNumber: 1, 
        pageSize: 100,
        baseUrl: SERVER_URL
      }) as any);
    }
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const isActive = (path: string) => {
    return location.pathname === path || location.pathname.startsWith(path + "/");
  };

  const isSectionActive = (basePath: string) => {
    return location.pathname.includes(basePath);
  };

  const NavSection = ({ 
    title, 
    icon, 
    section, 
    basePath,
    items,
    isStatic = false
  }: { 
    title: string; 
    icon: string; 
    section: keyof typeof openSections;
    basePath: string;
    items: Array<{ path: string; label: string; icon: string; id: string }>;
    isStatic?: boolean;
  }) => {
    const isOpen = openSections[section];
    const hasActive = isSectionActive(basePath);

    return (
      <div>
        <button
          onClick={() => toggleSection(section)}
          className="w-full flex items-center gap-3 px-4 py-3 text-left transition-all duration-200 hover:bg-white/10 max-md:justify-center max-md:px-2"
          style={{
            backgroundColor: isOpen || hasActive ? HOVER_BG : "transparent",
            color: hasActive ? "white" : "rgba(255,255,255,0.85)",
          }}
        >
          <span className="flex-shrink-0" style={{ fontSize: "17px" }}>{icon}</span>
          <span className="text-sm font-bold flex-1 max-md:hidden">{title}</span>
          <ChevronDown
            size={14}
            className="max-md:hidden flex-shrink-0 transition-transform duration-200"
            style={{
              transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
              color: "rgba(255,255,255,0.5)",
            }}
          />
        </button>

        <div
          style={{
            maxHeight: isOpen ? `${items.length * 44}px` : "0px",
            overflow: "hidden",
            transition: "max-height 0.25s ease-in-out",
          }}
        >
          {items.map((item) => (
            <Link
              key={item.id}
              to={item.path}
              className="flex items-center gap-3 py-2.5 pl-10 pr-4 text-white/60 no-underline transition-all duration-150 border-l-4 border-transparent hover:text-white hover:bg-white/10 max-md:justify-center max-md:pl-2 max-md:pr-2"
              style={{
                backgroundColor: isActive(item.path) ? ACTIVE_BG : "transparent",
                borderLeftColor: isActive(item.path) ? "white" : "transparent",
                color: isActive(item.path) ? "white" : "rgba(255,255,255,0.6)",
              }}
            >
              <span style={{ fontSize: "14px" }}>{item.icon}</span>
              <span className="text-xs font-medium max-md:hidden leading-tight">{item.label}</span>
            </Link>
          ))}
        </div>
      </div>
    );
  };

  return (
    <aside
      className="fixed left-0 top-16 h-[calc(100vh-64px)] z-100 text-white flex flex-col overflow-y-auto md:w-52 max-md:w-16"
      style={{ backgroundColor: SIDEBAR_BG }}
    >
      <nav className="flex-1 py-2 overflow-y-auto">
        <Link
          to="/reinsurance/enquiries-approval"
          className="flex items-center gap-3 px-4 py-3 text-white/80 no-underline transition-all duration-150 border-l-4 border-transparent hover:bg-white/10 hover:text-white max-md:justify-center max-md:px-2"
          style={{
            backgroundColor: isActive("/reinsurance/enquiries-approval") ? ACTIVE_BG : "transparent",
            borderLeftColor: isActive("/reinsurance/enquiries-approval") ? "white" : "transparent",
            color: isActive("/reinsurance/enquiries-approval") ? "white" : "rgba(255,255,255,0.8)",
          }}
        >
          <span style={{ fontSize: "17px" }}>📋</span>
          <span className="text-sm font-bold max-md:hidden">Enquiries/Approval</span>
        </Link>

        <div className="mx-4 my-2 border-t border-white/10" />

        <NavSection
          title="Facultative Inwards"
          icon="📥"
          section="facultativeInwards"
          basePath="/reinsurance/facultative-inwards"
          items={navItems.facultativeInwards}
        />

        <NavSection
          title="Facultative Outwards"
          icon="📤"
          section="facultativeOutwards"
          basePath="/reinsurance/facultative-outwards"
          items={navItems.facultativeOutwards}
        />

        <NavSection
          title="Treaties"
          icon="📜"
          section="treaties"
          basePath="/reinsurance/treaties"
          items={treatySubItems}
          isStatic={true}
        />

        <NavSection
          title="Authorization"
          icon="✓"
          section="authorization"
          basePath="/reinsurance/authorization"
          items={navItems.authorization}
        />

        <NavSection
          title="Maintenance"
          icon="⚙️"
          section="maintenance"
          basePath="/reinsurance/maintenance"
          items={maintenanceSubItems}
          isStatic={true}
        />
      </nav>
    </aside>
  );
};

export default ReinsuranceSidebar;