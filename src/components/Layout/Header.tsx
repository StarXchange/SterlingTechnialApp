//@ts-nocheck
import React, { useState, useEffect } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  Menu,
  X,
  LogOut,
  User,
  Shield,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { Button } from "../ui/new-button";
import type { RootState, AppDispatch } from "../../features/store";
import { getAllRisks } from "../../features/reducers/adminReducers/riskSlice";
import { SERVER_URL } from "../../utils/constants";

const Header: React.FC = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [csuOpen, setCsuOpen] = useState(false);
  const [quotationsOpen, setQuotationsOpen] = useState(false);
  const [underwritingOpen, setUnderwritingOpen] = useState(false);
  const [claimsOpen, setClaimsOpen] = useState(false);
  const [reinsuranceOpen, setReinsuranceOpen] = useState(false);

  const [openSubmenus, setOpenSubmenus] = useState<Record<string, boolean>>({
    // Quotations submenus
    quotations: false,
    pendingQuotations: false,
    // Underwriting submenus
    policyAdmin: false,
    renewals: false,
    endorsements: false,
    // Reinsurance submenus
    facultativeInwards: false,
    facultativeOutwards: false,
    treaties: false,
    authorization: false,
    maintenance: false,
    // Claims submenus
    claimsNotifications: false,
    claimsReserved: false,
    claimsPayments: false,
  });

  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch<AppDispatch>();

  // Get user and risks from Redux store
  const { user } = useSelector(
    (state: RootState) => state.auth || { user: null },
  );
  const { risks } = useSelector(
    (state: RootState) => state.risks || { risks: [] },
  );

  // Check if user is admin
  const isAdmin =
    user?.role === "admin" ||
    user?.isAdmin === true ||
    user?.userType === "admin";

  // Fetch risks when needed
  const fetchRisksIfNeeded = () => {
    if (!risks || risks.length === 0) {
      dispatch(
        getAllRisks({
          pageNumber: 1,
          pageSize: 100,
          baseUrl: SERVER_URL,
        }) as any,
      );
    }
  };

  // Fetch risks on component mount
  useEffect(() => {
    fetchRisksIfNeeded();
  }, []);

  const EXTERNAL_MODULE_URL =
    "https://sterlingquotestest.newgibsonline.com/login";

  const navItems = [
    {
      title: "Home",
      link: "/dashboard",
      icon: "🏠",
      show: true,
      external: false,
    },
    // CSU: temporarily redirects to external app — original internal link: "/csu"
    {
      title: "CSU",
      link: EXTERNAL_MODULE_URL,
      icon: "👥",
      show: true,
      external: true,
    },
    // Quotation: internal route
    {
      title: "Quotation",
      link: "/quotations",
      icon: "📄",
      show: true,
      external: false,
    },
    {
      title: "Underwriting",
      link: "/underwritings",
      icon: "🔒",
      show: true,
      external: false,
    },
    {
      title: "Claims",
      link: "/claims",
      icon: "⚖️",
      show: true,
      external: false,
    },
    {
      title: "Reinsurance",
      link: "/reinsurance",
      icon: "🔄",
      show: true,
      external: false,
    },
    {
      title: "Security",
      link: "/security",
      icon: "🛡️",
      show: true,
      external: false,
    },
    {
      title: "Admin",
      link: "/admin",
      icon: "⚙️",
      show: isAdmin,
      external: false,
    },
  ];

  // CSU menu items (static - no risks)
  const csuItems = [
    { title: "Customers",    link: EXTERNAL_MODULE_URL , icon: "📦" },
   
  ];

  // Quotations dynamic risk items
  const quotationsSubItems = [
    { title: "All Quotations", link: "/quotations" },
    ...(risks || []).map((risk: any) => ({
      title: risk.riskName,
      link: `/quotations/quotes/${risk.riskID}`,
    })),
  ];

  const pendingQuotationsSubItems = [
    { title: "All Pending", link: "/quotations/pending" },
    ...(risks || []).map((risk: any) => ({
      title: risk.riskName,
      link: `/quotations/pending/${risk.riskID}`,
    })),
  ];

  // Underwriting dynamic risk items
  const policyAdminSubItems = [
    { title: "All Policies", link: "/underwritings" },
    ...(risks || []).map((risk: any) => ({
      title: risk.riskName,
      link: `/underwritings/${risk.riskID}`,
    })),
  ];

  const renewalsSubItems = [
    { title: "All Renewals", link: "/underwritings/renewals" },
    ...(risks || []).map((risk: any) => ({
      title: risk.riskName,
      link: `/underwritings/renewals/${risk.riskID}`,
    })),
  ];

  const endorsementsSubItems = [
    { title: "All Endorsements", link: "/underwritings/endorsements" },
    ...(risks || []).map((risk: any) => ({
      title: risk.riskName,
      link: `/underwritings/endorsements/${risk.riskID}`,
    })),
  ];

  // Reinsurance dynamic risk items
  const facultativeInwardsSubItems = [
    { title: "All Inwards", link: "/reinsurance/facultative-inwards" },
    ...(risks || []).map((risk: any) => ({
      title: risk.riskName,
      link: `/reinsurance/facultative-inwards/${risk.riskID}`,
    })),
  ];

  const facultativeOutwardsSubItems = [
    { title: "All Outwards", link: "/reinsurance/facultative-outwards" },
    ...(risks || []).map((risk: any) => ({
      title: risk.riskName,
      link: `/reinsurance/facultative-outwards/${risk.riskID}`,
    })),
  ];

  const authorizationSubItems = [
    { title: "All Authorizations", link: "/reinsurance/authorization" },
    ...(risks || []).map((risk: any) => ({
      title: risk.riskName,
      link: `/reinsurance/authorization/${risk.riskID}`,
    })),
  ];

  // Claims dynamic risk items
  const claimsNotificationsSubItems = [
    { title: "All Notifications", link: "/claims/notifications" },
    ...(risks || []).map((risk: any) => ({
      title: risk.riskName,
      link: `/claims/notifications/${risk.riskID}`,
    })),
  ];

  const claimsReservedSubItems = [
    { title: "All Reserved", link: "/claims/reserved" },
    ...(risks || []).map((risk: any) => ({
      title: risk.riskName,
      link: `/claims/reserved/${risk.riskID}`,
    })),
  ];

  const claimsPaymentsSubItems = [
    { title: "All Payments", link: "/claims/payments" },
    ...(risks || []).map((risk: any) => ({
      title: risk.riskName,
      link: `/claims/payments/${risk.riskID}`,
    })),
  ];

  // Reinsurance dropdown items
  const reinsuranceItems = [
    {
      title: "Enquiries/Approval",
      link: "/reinsurance/enquiries-approval",
      icon: "📋",
      hasDropdown: false,
    },
    {
      title: "Facultative Inwards",
      icon: "📥",
      hasDropdown: true,
      dropdownKey: "facultativeInwards",
      subItems: facultativeInwardsSubItems,
    },
    {
      title: "Facultative Outwards",
      icon: "📤",
      hasDropdown: true,
      dropdownKey: "facultativeOutwards",
      subItems: facultativeOutwardsSubItems,
    },
    {
      title: "Treaties",
      icon: "📜",
      hasDropdown: true,
      dropdownKey: "treaties",
      subItems: [
        {
          title: "Process Underwriting Treaty",
          link: "/reinsurance/treaties/process-underwriting-treaty",
        },
        {
          title: "RI Distribution",
          link: "/reinsurance/treaties/ri-distribution",
        },
        {
          title: "Final RI Distribution",
          link: "/reinsurance/treaties/final-ri-distribution",
        },
        {
          title: "Process Claims Paid",
          link: "/reinsurance/treaties/process-claims-paid",
        },
        {
          title: "Claims Paid Recoveries",
          link: "/reinsurance/treaties/claims-paid-recoveries",
        },
        {
          title: "Process Outstanding Claims",
          link: "/reinsurance/treaties/process-outstanding-claims",
        },
        {
          title: "Outstanding Claims Recoveries",
          link: "/reinsurance/treaties/outstanding-claims-recoveries",
        },
        {
          title: "Premium and Losses Summary",
          link: "/reinsurance/treaties/premium-losses-summary",
        },
        {
          title: "Premium Adjustment and Profit Commission",
          link: "/reinsurance/treaties/premium-adjustment-profit-commission",
        },
      ],
    },
    {
      title: "Authorization",
      icon: "✓",
      hasDropdown: true,
      dropdownKey: "authorization",
      subItems: authorizationSubItems,
    },
    {
      title: "Maintenance",
      icon: "⚙️",
      hasDropdown: true,
      dropdownKey: "maintenance",
      subItems: [
        {
          title: "Treaty Distribution",
          link: "/reinsurance/maintenance/treaty-distribution",
        },
        {
          title: "Bond Quota Share Rates",
          link: "/reinsurance/maintenance/bond-quota-share-rates",
        },
        {
          title: "Risk Profile Ranges",
          link: "/reinsurance/maintenance/risk-profile-ranges",
        },
        {
          title: "Treaty Proportion Rules",
          link: "/reinsurance/maintenance/treaty-proportion-rules",
        },
        {
          title: "Excess of Loss Treaty Rules",
          link: "/reinsurance/maintenance/excess-of-loss-treaty-rules",
        },
        {
          title: "Loss Ratio Range",
          link: "/reinsurance/maintenance/loss-ratio-range",
        },
        {
          title: "Risk Classification",
          link: "/reinsurance/maintenance/risk-classification",
        },
      ],
    },
  ];

  // Claims dropdown items
  const claimsItems = [
    {
      title: "Notifications",
      icon: "🔔",
      hasDropdown: true,
      dropdownKey: "claimsNotifications",
      subItems: claimsNotificationsSubItems,
    },
    {
      title: "Reserved",
      icon: "🗂️",
      hasDropdown: true,
      dropdownKey: "claimsReserved",
      subItems: claimsReservedSubItems,
    },
    {
      title: "Payments",
      icon: "💳",
      hasDropdown: true,
      dropdownKey: "claimsPayments",
      subItems: claimsPaymentsSubItems,
    },
  ];

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setMenuOpen(false);
    navigate("/");
  };

  // Close mobile menu on route change
  useEffect(() => {
    setMenuOpen(false);
    setCsuOpen(false);
    setQuotationsOpen(false);
    setUnderwritingOpen(false);
    setClaimsOpen(false);
    setReinsuranceOpen(false);
  }, [location.pathname]);

  const toggleSubmenu = (key: string) => {
    // Fetch risks if opening a dynamic section
    if (
      key === "quotations" ||
      key === "pendingQuotations" ||
      key === "policyAdmin" ||
      key === "renewals" ||
      key === "endorsements" ||
      key === "facultativeInwards" ||
      key === "facultativeOutwards" ||
      key === "authorization" ||
      key === "claimsNotifications" ||
      key === "claimsReserved" ||
      key === "claimsPayments"
    ) {
      fetchRisksIfNeeded();
    }
    setOpenSubmenus((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Render sub-items with proper indentation
  const renderSubItems = (subItems: any[], parentKey: string) => {
    const isLoading =
      (parentKey === "quotations" ||
        parentKey === "pendingQuotations" ||
        parentKey === "policyAdmin" ||
        parentKey === "renewals" ||
        parentKey === "endorsements" ||
        parentKey === "facultativeInwards" ||
        parentKey === "facultativeOutwards" ||
        parentKey === "authorization" ||
        parentKey === "claimsNotifications" ||
        parentKey === "claimsReserved" ||
        parentKey === "claimsPayments") &&
      (!risks || risks.length === 0) &&
      openSubmenus[parentKey];

    return (
      <div className="ml-6 mt-1 space-y-1 border-l-2 border-gray-200 pl-3">
        {isLoading ? (
          <div className="px-3 py-2 text-sm text-gray-500 animate-pulse">
            Loading risks...
          </div>
        ) : (
          subItems.map((subItem, idx) => (
            <NavLink
              key={idx}
              to={subItem.link}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                `block px-3 py-2 text-sm rounded-lg transition-all ${
                  isActive
                    ? "bg-secondary/10 text-secondary font-medium"
                    : "text-gray-600 hover:bg-gray-100"
                }`
              }
            >
              {subItem.title}
            </NavLink>
          ))
        )}
      </div>
    );
  };

  return (
    <>
      <header
        className="bg-white border-b border-gray-200 px-5 flex items-center justify-between h-16 shadow ml-auto"
        style={{ backgroundColor: "rgb(255, 206, 187)" }}
      >
        {/* Logo Section */}
        <div className="flex items-center">
          <span className="font-extrabold text-2xl tracking-wide hidden sm:block ml-2 bg-gradient-to-r from-gray-800 to-gray-700 bg-clip-text text-transparent">
            GIBS <span className="text-secondary">NON-LIFE</span>
          </span>
          <span className="font-extrabold text-xl sm:hidden ml-2 text-gray-800">
            GIBS
          </span>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden xl:flex items-center gap-1">
          {navItems
            .filter((item) => item.show)
            .map((item, index) =>
              item.external ? (
                // External link — opens in new tab
                <a
                  key={index}
                  href={item.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-transparent border-none text-gray-600 text-sm font-medium cursor-pointer transition-all duration-200 ease-in-out border-b-2 border-transparent hover:text-gray-900 hover:bg-white/30 rounded-t-lg"
                >
                  <span className="flex items-center gap-2">
                    <span>{item.icon}</span>
                    <span>{item.title}</span>
                  </span>
                </a>
              ) : (
                <NavLink
                  key={index}
                  to={item.link}
                  className={({ isActive }) =>
                    `px-4 py-2 bg-transparent border-none text-gray-600 text-sm font-medium cursor-pointer transition-all duration-200 ease-in-out border-b-2 border-transparent hover:text-gray-900 hover:bg-white/30 rounded-t-lg ${
                      isActive
                        ? "text-secondary border-b-secondary font-semibold bg-white/20"
                        : ""
                    }`
                  }
                >
                  <span className="flex items-center gap-2">
                    <span>{item.icon}</span>
                    <span>{item.title}</span>
                  </span>
                </NavLink>
              ),
            )}

          {/* User Info & Logout */}
          <div className="flex items-center gap-2 ml-4 pl-4 border-l border-gray-300">
            {user && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <User size={16} />
                <span className="max-w-[100px] truncate">
                  {user?.name || user?.email || "User"}
                </span>
              </div>
            )}
            <Button
              onClick={handleLogout}
              variant="destructive"
              size="sm"
              className="flex items-center gap-2"
            >
              <LogOut size={16} />
              <span className="hidden lg:inline">Logout</span>
            </Button>
          </div>
        </nav>

        {/* Mobile Menu Button */}
        <button
          className="block xl:hidden w-fit p-2 text-gray-700 hover:text-gray-900 transition-colors"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
        >
          {menuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>

        {/* Mobile Sidebar */}
        <div
          className={`fixed top-0 right-0 h-full w-80 bg-white shadow-2xl transform transition-transform duration-300 ease-in-out z-50 overflow-y-auto ${
            menuOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          {/* Mobile Sidebar Header */}
          <div
            className="sticky top-0 flex justify-between items-center p-5 border-b z-10"
            style={{ backgroundColor: "rgb(255, 206, 187)" }}
          >
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-xl text-gray-800">
                GIBS <span className="text-secondary">NON-LIFE</span>
              </span>
            </div>
            <button
              onClick={() => setMenuOpen(false)}
              className="p-1 hover:bg-black/5 rounded-full transition-colors"
              aria-label="Close menu"
            >
              <X size={20} />
            </button>
          </div>

          {/* User Info in Mobile */}
          {user && (
            <div className="p-4 bg-gradient-to-r from-gray-50 to-white border-b">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-secondary/20 rounded-full flex items-center justify-center">
                  <User size={20} className="text-secondary" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-gray-800">
                    {user?.name || "User"}
                  </p>
                  <p className="text-xs text-gray-500 truncate">
                    {user?.email || ""}
                  </p>
                  {isAdmin && (
                    <span className="inline-flex items-center gap-1 text-xs bg-secondary/10 text-secondary px-2 py-0.5 rounded-full mt-1">
                      <Shield size={12} />
                      Admin
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Mobile Navigation Links */}
          <nav className="flex flex-col p-4 space-y-2">
            {/* CSU Dropdown */}
            <div className="border-b border-gray-200 pb-2">
              <button
                onClick={() => setCsuOpen(!csuOpen)}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-gray-700 hover:bg-gray-100 transition-all"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl">👥</span>
                  <span className="font-medium">CSU</span>
                </div>
                {csuOpen ? (
                  <ChevronDown size={20} />
                ) : (
                  <ChevronRight size={20} />
                )}
              </button>

              {csuOpen && (
                <div className="mt-2 ml-4 space-y-1">
                  {csuItems.map((item, idx) => (
                    <NavLink
                      key={idx}
                      to={item.link}
                      onClick={() => setMenuOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-4 py-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-all ${
                          isActive ? "bg-secondary/10 text-secondary" : ""
                        }`
                      }
                    >
                      <span>{item.icon}</span>
                      <span>{item.title}</span>
                    </NavLink>
                  ))}
                </div>
              )}
            </div>

            {/* Quotations Dropdown */}
            <div className="border-b border-gray-200 pb-2">
              <button
                onClick={() => setQuotationsOpen(!quotationsOpen)}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-gray-700 hover:bg-gray-100 transition-all"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl">📄</span>
                  <span className="font-medium">Quotations</span>
                </div>
                {quotationsOpen ? (
                  <ChevronDown size={20} />
                ) : (
                  <ChevronRight size={20} />
                )}
              </button>

              {quotationsOpen && (
                <div className="mt-2 ml-4 space-y-1">
                  {/* Quotations section */}
                  <button
                    onClick={() => toggleSubmenu("quotations")}
                    className="w-full flex items-center justify-between px-4 py-2 rounded-lg text-gray-700 hover:bg-gray-100 transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <span>📋</span>
                      <span className="font-medium">Quotations</span>
                    </div>
                    {openSubmenus.quotations ? (
                      <ChevronDown size={16} />
                    ) : (
                      <ChevronRight size={16} />
                    )}
                  </button>
                  {openSubmenus.quotations &&
                    renderSubItems(quotationsSubItems, "quotations")}

                  {/* Convert to Policy link */}
                  <NavLink
                    to="/quotations/convert-to-policy"
                    onClick={() => setMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-4 py-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-all ${
                        isActive ? "bg-secondary/10 text-secondary" : ""
                      }`
                    }
                  >
                    <span>↔️</span>
                    <span>Convert to Policy</span>
                  </NavLink>
                </div>
              )}
            </div>

            {/* Underwriting Dropdown */}
            <div className="border-b border-gray-200 pb-2">
              <button
                onClick={() => setUnderwritingOpen(!underwritingOpen)}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-gray-700 hover:bg-gray-100 transition-all"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl">🔒</span>
                  <span className="font-medium">Underwriting</span>
                </div>
                {underwritingOpen ? (
                  <ChevronDown size={20} />
                ) : (
                  <ChevronRight size={20} />
                )}
              </button>

              {underwritingOpen && (
                <div className="mt-2 ml-4 space-y-1">
                  {/* Policy Admin */}
                  <button
                    onClick={() => toggleSubmenu("policyAdmin")}
                    className="w-full flex items-center justify-between px-4 py-2 rounded-lg text-gray-700 hover:bg-gray-100 transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <span>🔒</span>
                      <span className="font-medium">Policy Admin</span>
                    </div>
                    {openSubmenus.policyAdmin ? (
                      <ChevronDown size={16} />
                    ) : (
                      <ChevronRight size={16} />
                    )}
                  </button>
                  {openSubmenus.policyAdmin &&
                    renderSubItems(policyAdminSubItems, "policyAdmin")}

                  {/* Renewals */}
                  <button
                    onClick={() => toggleSubmenu("renewals")}
                    className="w-full flex items-center justify-between px-4 py-2 rounded-lg text-gray-700 hover:bg-gray-100 transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <span>🔄</span>
                      <span className="font-medium">Policy Renewals</span>
                    </div>
                    {openSubmenus.renewals ? (
                      <ChevronDown size={16} />
                    ) : (
                      <ChevronRight size={16} />
                    )}
                  </button>
                  {openSubmenus.renewals &&
                    renderSubItems(renewalsSubItems, "renewals")}

                  {/* Endorsements */}
                  <button
                    onClick={() => toggleSubmenu("endorsements")}
                    className="w-full flex items-center justify-between px-4 py-2 rounded-lg text-gray-700 hover:bg-gray-100 transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <span>📝</span>
                      <span className="font-medium">Endorsements</span>
                    </div>
                    {openSubmenus.endorsements ? (
                      <ChevronDown size={16} />
                    ) : (
                      <ChevronRight size={16} />
                    )}
                  </button>
                  {openSubmenus.endorsements &&
                    renderSubItems(endorsementsSubItems, "endorsements")}

                  {/* Convert Quotes link */}
                  <NavLink
                    to="/underwritings/convert-quotes"
                    onClick={() => setMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-4 py-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-all ${
                        isActive ? "bg-secondary/10 text-secondary" : ""
                      }`
                    }
                  >
                    <span>↔️</span>
                    <span>Convert Quotes</span>
                  </NavLink>
                </div>
              )}
            </div>

            {/* Claims Dropdown */}
            <div className="border-b border-gray-200 pb-2">
              <button
                onClick={() => setClaimsOpen(!claimsOpen)}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-gray-700 hover:bg-gray-100 transition-all"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl">⚖️</span>
                  <span className="font-medium">Claims</span>
                </div>
                {claimsOpen ? (
                  <ChevronDown size={20} />
                ) : (
                  <ChevronRight size={20} />
                )}
              </button>

              {claimsOpen && (
                <div className="mt-2 ml-4 space-y-1">
                  {claimsItems.map((item, idx) => (
                    <div key={idx}>
                      <button
                        onClick={() => toggleSubmenu(item.dropdownKey)}
                        className="w-full flex items-center justify-between px-4 py-2 rounded-lg text-gray-700 hover:bg-gray-100 transition-all"
                      >
                        <div className="flex items-center gap-3">
                          <span>{item.icon}</span>
                          <span className="font-medium">{item.title}</span>
                        </div>
                        {openSubmenus[item.dropdownKey] ? (
                          <ChevronDown size={16} />
                        ) : (
                          <ChevronRight size={16} />
                        )}
                      </button>
                      {openSubmenus[item.dropdownKey] &&
                        renderSubItems(item.subItems, item.dropdownKey)}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Reinsurance Dropdown */}
            <div className="border-b border-gray-200 pb-2">
              <button
                onClick={() => setReinsuranceOpen(!reinsuranceOpen)}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-gray-700 hover:bg-gray-100 transition-all"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl">🔄</span>
                  <span className="font-medium">Reinsurance</span>
                </div>
                {reinsuranceOpen ? (
                  <ChevronDown size={20} />
                ) : (
                  <ChevronRight size={20} />
                )}
              </button>

              {reinsuranceOpen && (
                <div className="mt-2 ml-4 space-y-1">
                  {reinsuranceItems.map((item, idx) => (
                    <div key={idx}>
                      {!item.hasDropdown ? (
                        <NavLink
                          to={item.link}
                          onClick={() => setMenuOpen(false)}
                          className={({ isActive }) =>
                            `flex items-center gap-3 px-4 py-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-all ${
                              isActive ? "bg-secondary/10 text-secondary" : ""
                            }`
                          }
                        >
                          <span>{item.icon}</span>
                          <span>{item.title}</span>
                        </NavLink>
                      ) : (
                        <>
                          <button
                            onClick={() => toggleSubmenu(item.dropdownKey)}
                            className="w-full flex items-center justify-between px-4 py-2 rounded-lg text-gray-700 hover:bg-gray-100 transition-all"
                          >
                            <div className="flex items-center gap-3">
                              <span>{item.icon}</span>
                              <span className="font-medium">{item.title}</span>
                            </div>
                            {openSubmenus[item.dropdownKey] ? (
                              <ChevronDown size={16} />
                            ) : (
                              <ChevronRight size={16} />
                            )}
                          </button>
                          {openSubmenus[item.dropdownKey] &&
                            renderSubItems(item.subItems, item.dropdownKey)}
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Security Link (Visible to all) */}
            <div className="border-b border-gray-200 pb-2">
              <NavLink
                to="/security"
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-xl text-gray-700 hover:bg-gray-100 transition-all ${
                    isActive ? "bg-secondary/10 text-secondary" : ""
                  }`
                }
              >
                <span className="text-xl">🛡️</span>
                <span className="font-medium">Security</span>
              </NavLink>
            </div>

            {/* Admin Links */}
            {isAdmin && (
              <div className="border-b border-gray-200 pb-2 flex flex-col gap-1">
                <NavLink
                  to="/admin"
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3 rounded-xl text-gray-700 hover:bg-gray-100 transition-all ${
                      isActive ? "bg-secondary/10 text-secondary" : ""
                    }`
                  }
                >
                  <span className="text-xl">⚙️</span>
                  <span className="font-medium">Admin</span>
                </NavLink>
              </div>
            )}

            {/* Mobile Logout Button */}
            <div className="border-t border-gray-200 mt-4 pt-4">
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 rounded-xl transition-colors"
              >
                <LogOut size={20} />
                <span>Logout</span>
              </button>
            </div>
          </nav>

          {/* Mobile Footer */}
          <div className="p-4 text-xs text-gray-400 border-t mt-4">
            <p>© 2024 GIBS NON-LIFE</p>
          </div>
        </div>

        {/* Overlay */}
        {menuOpen && (
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 xl:hidden"
            onClick={() => setMenuOpen(false)}
          />
        )}
      </header>
    </>
  );
};

export default Header;
