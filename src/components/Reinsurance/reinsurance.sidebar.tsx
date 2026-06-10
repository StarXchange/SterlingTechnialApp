//@ts-nocheck
// src/components/sidebar/ReinsuranceSidebar.tsx
import React, { useState, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { getAllRisks } from "../../features/reducers/adminReducers/riskSlice";
import type { AppDispatch, RootState } from "../../features/store";
import { SERVER_URL } from "../../utils/constants"; 

const ReinsuranceSidebar: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const location = useLocation();
  const { risks } = useSelector((s: RootState) => s.risks);
  
  // State management for collapsible sections
  const [openSections, setOpenSections] = useState({
    facultativeInwards: false,
    facultativeOutwards: false,
    treaties: false,
    authorization: false,
    maintenance: false,
  });
3

  // Treaty dropdown items (static - no dynamic risks)
  const treatySubItems = useMemo(() => [
    { path: "/reinsurance/treaties/process-underwriting-treaty", label: "Process Underwriting Treaty", icon: "⚙️", id: "process-underwriting" },
    { path: "/reinsurance/treaties/ri-distribution", label: "RI Distribution", icon: "🔄", id: "ri-distribution" },
    { path: "/reinsurance/treaties/final-ri-distribution", label: "Final RI Distribution", icon: "✅", id: "final-ri-distribution" },
    { path: "/reinsurance/treaties/process-claims-paid", label: "Process Claims Paid", icon: "💰", id: "process-claims-paid" },
    { path: "/reinsurance/treaties/claims-paid-recoveries", label: "Claims Paid Recoveries", icon: "📥", id: "claims-paid-recoveries" },
    { path: "/reinsurance/treaties/process-outstanding-claims", label: "Process Outstanding Claims", icon: "⏳", id: "process-outstanding-claims" },
    { path: "/reinsurance/treaties/outstanding-claims-recoveries", label: "Outstanding Claims Recoveries", icon: "📤", id: "outstanding-claims-recoveries" },
    { path: "/reinsurance/treaties/premium-losses-summary", label: "Premium and Losses Summary", icon: "📊", id: "premium-losses-summary" },
    { path: "/reinsurance/treaties/premium-adjustment-profit-commission", label: "Premium Adjustment and Profit Commission", icon: "📈", id: "premium-adjustment-profit-commission" },
  ], []);

  // Maintenance dropdown items
  const maintenanceSubItems = useMemo(() => [
    { path: "/reinsurance/maintenance/treaty-distribution", label: "Treaty Distribution", icon: "📋", id: "treaty-distribution" },
    { path: "/reinsurance/maintenance/bond-quota-share-rates", label: "Bond Quota Share Rates", icon: "📊", id: "bond-quota-share-rates" },
    { path: "/reinsurance/maintenance/risk-profile-ranges", label: "Risk Profile Ranges", icon: "📈", id: "risk-profile-ranges" },
    { path: "/reinsurance/maintenance/treaty-proportion-rules", label: "Treaty Proportion Rules", icon: "⚖️", id: "treaty-proportion-rules" },
    { path: "/reinsurance/maintenance/excess-of-loss-treaty-rules", label: "Excess of Loss Treaty Rules", icon: "🔒", id: "excess-of-loss-treaty-rules" },
    { path: "/reinsurance/maintenance/loss-ratio-range", label: "Loss Ratio Range", icon: "📉", id: "loss-ratio-range" },
    { path: "/reinsurance/maintenance/risk-classification", label: "Risk Classification", icon: "🏷️", id: "risk-classification" },
  ], []);

  // Memoized navigation items for other sections (unchanged)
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

  // Helper functions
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

  // Section component for reusability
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
  }) => (
    <div className="space-y-1">
      <button
        onClick={() => toggleSection(section)}
        className={`
          w-full flex items-center justify-between py-3 px-5 
          text-white/90 no-underline transition-all duration-200 
          border-l-4 border-transparent 
          hover:bg-white/10 hover:text-white
          max-md:justify-center max-md:py-4 max-md:px-2.5
          ${isSectionActive(basePath) ? "bg-white/15 text-white border-l-orange-500" : ""}
        `}
        aria-expanded={openSections[section]}
      >
        <div className="flex items-center">
          <span className="mr-3 text-base max-md:mr-0">{icon}</span>
          <span className="text-sm font-medium max-md:hidden">{title}</span>
        </div>
        <span className="text-sm max-md:hidden">
          {openSections[section] ? "▾" : "▸"}
        </span>
      </button>

      <div
        className={`
          pl-6 transition-all duration-200 overflow-hidden
          max-md:hidden
          ${openSections[section] ? "opacity-100 max-h-[600px]" : "opacity-0 max-h-0"}
        `}
      >
        {!isStatic && !risks && openSections[section] && (
          <div className="py-2 px-3 text-xs text-white/70 animate-pulse">
            Loading risks...
          </div>
        )}

        {items.map((item) => (
          <Link
            key={item.id}
            to={item.path}
            className={`
              flex items-center py-2 px-3 
              text-white/80 no-underline transition-all duration-150 
              rounded-md hover:bg-white/10 hover:text-white
              ${isActive(item.path) ? "bg-white/15 text-white font-medium" : ""}
            `}
          >
            <span className="mr-3 text-sm">{item.icon}</span>
            <span className="text-sm max-md:hidden truncate">{item.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );

  return (
    <aside
      className="
        fixed left-0 top-0 bottom-0 z-50
        bg-primary text-white
        flex flex-col
        overflow-y-auto overflow-x-hidden
        md:w-64 max-md:w-16
        shadow-xl
      "
      aria-label="Reinsurance navigation"
    >
      {/* Logo/Brand */}
      <div className="flex items-center h-16 px-5 border-b border-white/10">
        <span className="font-bold text-lg tracking-wide max-md:hidden">
          GIBS REINSURANCE
        </span>
        <span className="font-bold text-xl md:hidden">
          GR
        </span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 space-y-2">
        {/* Enquiries/Approval - Direct Link (no dropdown) */}
        <Link
          to="/reinsurance/enquiries-approval"
          className={`
            flex items-center py-3 px-5 
            text-white/90 no-underline transition-all duration-200 
            border-l-4 border-transparent 
            hover:bg-white/10 hover:text-white
            max-md:justify-center max-md:py-4 max-md:px-2.5
            ${isActive("/reinsurance/enquiries-approval") ? "bg-white/15 text-white border-l-orange-500" : ""}
          `}
        >
          <span className="mr-3 text-base max-md:mr-0">📋</span>
          <span className="text-sm font-medium max-md:hidden">Enquiries/Approval</span>
        </Link>

        {/* Facultative Inwards Section */}
        <NavSection
          title="Facultative Inwards"
          icon="📥"
          section="facultativeInwards"
          basePath="/reinsurance/facultative-inwards"
          items={navItems.facultativeInwards}
        />

        {/* Facultative Outwards Section */}
        <NavSection
          title="Facultative Outwards"
          icon="📤"
          section="facultativeOutwards"
          basePath="/reinsurance/facultative-outwards"
          items={navItems.facultativeOutwards}
        />

        {/* Treaties Section - Now with static dropdown items */}
        <NavSection
          title="Treaties"
          icon="📜"
          section="treaties"
          basePath="/reinsurance/treaties"
          items={treatySubItems}
          isStatic={true}
        />

        {/* Authorization Section */}
        <NavSection
          title="Authorization"
          icon="✓"
          section="authorization"
          basePath="/reinsurance/authorization"
          items={navItems.authorization}
        />

        {/* Maintenance Section - Now with static dropdown items */}
        <NavSection
          title="Maintenance"
          icon="⚙️"
          section="maintenance"
          basePath="/reinsurance/maintenance"
          items={maintenanceSubItems}
          isStatic={true}
        />
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-white/10 text-xs text-white/50 max-md:hidden">
        <p>© 2026 GIBSLIFE</p>
      </div>
    </aside>
  );
};

export default ReinsuranceSidebar;