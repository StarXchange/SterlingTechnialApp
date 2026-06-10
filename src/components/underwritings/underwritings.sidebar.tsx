//@ts-nocheck
//@ts-nocheck
import React, { useEffect, useState, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { getAllRisks } from "../../features/reducers/adminReducers/riskSlice";
import type { AppDispatch, RootState } from "../../features/store";

const UnderwritingSidebar: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const location = useLocation();
  const { risks } = useSelector((s: RootState) => s.risks);

  // State management
  const [openSections, setOpenSections] = useState({
    policyAdmin: true,
    renewals: false,
    endorsements: false,
  });

  // Load risks
  useEffect(() => {
    dispatch(
      getAllRisks({
        pageNumber: 1,
        pageSize: 100,
        baseUrl: "https://gibsucrapi.newgibsonline.com/api",
      }) as any,
    );
  }, [dispatch]);

  // Memoized navigation items
  const navItems = useMemo(
    () => ({
      policyAdmin: [
        {
          path: "/underwritings",
          label: "All Policies",
          icon: "📋",
          id: "all",
        },
        ...(risks || []).map((risk) => ({
          path: `/underwritings/${risk.riskID}`,
          label: risk.riskName,
          icon: "🔸",
          id: risk.riskID,
        })),
      ],
      renewals: [
        {
          path: "/underwritings/renewals",
          label: "All Renewals",
          icon: "📋",
          id: "all",
        },
        ...(risks || []).map((risk) => ({
          path: `/underwritings/renewals/${risk.riskID}`,
          label: risk.riskName,
          icon: "🔸",
          id: risk.riskID,
        })),
      ],
      endorsements: [
        {
          path: "/underwritings/endorsements",
          label: "All Endorsements",
          icon: "📋",
          id: "all",
        },
        ...(risks || []).map((risk) => ({
          path: `/underwritings/endorsements/${risk.riskID}`,
          label: risk.riskName,
          icon: "🔸",
          id: risk.riskID,
        })),
      ],
    }),
    [risks],
  );

  // Helper functions
  const toggleSection = (section: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const isActive = (path: string) => {
    return (
      location.pathname === path || location.pathname.startsWith(path + "/")
    );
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
  }: {
    title: string;
    icon: string;
    section: keyof typeof openSections;
    basePath: string;
    items: Array<{ path: string; label: string; icon: string; id: string }>;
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
          pl-6 transition-all duration-500 overflow-hidden
          max-md:hidden
          ${openSections[section] ? "opacity-100 max-h-[2000px]" : "opacity-0 max-h-0"}
        `}
      >
        {!risks && openSections[section] && (
          <div className="py-2 px-3 text-xs text-white/70 animate-pulse">
            Loading risks...
          </div>
        )}

        {risks &&
          items.map((item) => (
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
              <span className="text-sm max-md:hidden truncate">
                {item.label}
              </span>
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
      aria-label="Main navigation"
    >
      {/* Logo/Brand */}
      <div className="flex items-center h-16 px-5 border-b border-white/10">
        <span className="font-bold text-lg tracking-wide max-md:hidden">
          GIBS ENTERPRISE 7
        </span>
        <span className="font-bold text-xl md:hidden">GE7</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 space-y-2">
        {/* Convert Quotes */}

        {/* Policy Admin Section */}
        <NavSection
          title="Policy Admin"
          icon="🔒"
          section="policyAdmin"
          basePath="/underwritings"
          items={navItems.policyAdmin}
        />

        {/* Renewals Section */}
        <NavSection
          title="Policy Renewals"
          icon="🔄"
          section="renewals"
          basePath="/underwritings/renewals"
          items={navItems.renewals}
        />

        {/* Endorsements Section */}
        <NavSection
          title="Endorsements"
          icon="📝"
          section="endorsements"
          basePath="/underwritings/endorsements"
          items={navItems.endorsements}
        />

        <Link
          to="/underwritings/convert-quotes"
          className={`
            flex items-center justify-between py-3 px-5 
            text-white/90 no-underline transition-all duration-200 
            border-l-4 border-transparent 
            hover:bg-white/10 hover:text-white
            max-md:justify-center max-md:py-4 max-md:px-2.5
            ${isActive("/underwritings/convert-quotes") ? "bg-white/15 text-white border-l-orange-500" : ""}
          `}
        >
          <div className="flex items-center">
            <span className="mr-3 text-base max-md:mr-0">↔️</span>
            <span className="text-sm font-medium max-md:hidden">
              Convert Quotes
            </span>
          </div>
        </Link>
      </nav>

      {/* Footer (optional) */}
      <div className="p-4 border-t border-white/10 text-xs text-white/50 max-md:hidden">
        <p>© 2026 GIBSLIFE</p>
      </div>
    </aside>
  );
};

export default UnderwritingSidebar;
