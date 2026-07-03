//@ts-nocheck
import React, { useEffect, useState, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { getAllRisks } from "../../features/reducers/adminReducers/riskSlice";
import type { AppDispatch, RootState } from "../../features/store";
import { 
  ChevronDown, 
  FileCheck, 
  RefreshCw, 
  FilePen, 
  FileOutput
} from "lucide-react";

const SIDEBAR_BG = "#0d47a1";
const ACTIVE_BG = "rgba(255,255,255,0.15)";
const HOVER_BG = "rgba(255,255,255,0.08)";

const UnderwritingSidebar: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const location = useLocation();
  const { risks } = useSelector((s: RootState) => s.risks);

  const [openSections, setOpenSections] = useState({
    policyAdmin: true,
    renewals: false,
    endorsements: false,
  });

  useEffect(() => {
    dispatch(
      getAllRisks({
        pageNumber: 1,
        pageSize: 100,
        baseUrl: "https://gibsucrapi.newgibsonline.com/api",
      }) as any,
    );
  }, [dispatch]);

  const navItems = useMemo(
    () => ({
      policyAdmin: [
        { path: "/underwritings", label: "All Policies", icon: "📋", id: "all" },
        ...(risks || []).map((risk) => ({
          path: `/underwritings/${risk.riskID}`,
          label: risk.riskName,
          icon: "🔸",
          id: risk.riskID,
        })),
      ],
      renewals: [
        { path: "/underwritings/renewals", label: "All Renewals", icon: "📋", id: "all" },
        ...(risks || []).map((risk) => ({
          path: `/underwritings/renewals/${risk.riskID}`,
          label: risk.riskName,
          icon: "🔸",
          id: risk.riskID,
        })),
      ],
      endorsements: [
        { path: "/underwritings/endorsements", label: "All Endorsements", icon: "📋", id: "all" },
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

  const toggleSection = (section: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [section]: !prev[section] }));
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
  }: {
    title: string;
    icon: string;
    section: keyof typeof openSections;
    basePath: string;
    items: Array<{ path: string; label: string; icon: string; id: string }>;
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
        <NavSection
          title="Policy Admin"
          icon="🔒"
          section="policyAdmin"
          basePath="/underwritings"
          items={navItems.policyAdmin}
        />

        <NavSection
          title="Policy Renewals"
          icon="🔄"
          section="renewals"
          basePath="/underwritings/renewals"
          items={navItems.renewals}
        />

        <NavSection
          title="Endorsements"
          icon="📝"
          section="endorsements"
          basePath="/underwritings/endorsements"
          items={navItems.endorsements}
        />

        <Link
          to="/underwritings/convert-quotes"
          className="flex items-center gap-3 px-4 py-3 text-white/80 no-underline transition-all duration-150 border-l-4 border-transparent hover:bg-white/10 hover:text-white max-md:justify-center max-md:px-2"
          style={{
            backgroundColor: isActive("/underwritings/convert-quotes") ? ACTIVE_BG : "transparent",
            borderLeftColor: isActive("/underwritings/convert-quotes") ? "white" : "transparent",
            color: isActive("/underwritings/convert-quotes") ? "white" : "rgba(255,255,255,0.8)",
          }}
        >
          <span style={{ fontSize: "17px" }}>↔️</span>
          <span className="text-sm font-bold max-md:hidden">Convert Quotes</span>
        </Link>
      </nav>
    </aside>
  );
};

export default UnderwritingSidebar;