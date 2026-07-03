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
  Home,
  Users,
  FileText,
  PenTool,
  Scale,
  RefreshCw,
  UserCog,
  LayoutDashboard,
  Lock,
} from "lucide-react";
import { Button } from "../ui/new-button";
import type { RootState, AppDispatch } from "../../features/store";
import { getAllRisks } from "../../features/reducers/adminReducers/riskSlice";
import { SERVER_URL } from "../../utils/constants";

const Header: React.FC = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [time, setTime] = useState(0);
  const [mousePosition, setMousePosition] = useState({ x: 50, y: 50 });
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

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

  // Animated background effects
  useEffect(() => {
    const interval = setInterval(() => {
      setTime((prev) => (prev + 1) % 360);
    }, 50);
    return () => clearInterval(interval);
  }, []);

  // Mouse move effect for interactive background
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const sidebar = document.getElementById("mobile-sidebar");
      if (sidebar) {
        const rect = sidebar.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        setMousePosition({ x, y });
      }
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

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

  // Navigation items with icons
  const navItems = [
    {
      title: "Dashboard",
      link: "/dashboard",
      icon: LayoutDashboard,
      show: true,
      external: false,
    },
    {
      title: "CSU",
      link: EXTERNAL_MODULE_URL,
      icon: Users,
      show: true,
      external: true,
    },
    // {
    //   title: "Quotation",
    //   link: "/quotations",
    //   icon: FileText,
    //   show: true,
    //   external: false,
    //   hasDropdown: true,
    //   dropdownKey: "quotations",
    // },
    {
      title: "Underwriting",
      link: "/underwritings",
      icon: PenTool,
      show: true,
      external: false,
      hasDropdown: true,
      dropdownKey: "underwriting",
    },
    {
      title: "Claims",
      link: "/claims",
      icon: Scale,
      show: true,
      external: false,
      hasDropdown: true,
      dropdownKey: "claims",
    },
    {
      title: "Reinsurance",
      link: "/reinsurance",
      icon: RefreshCw,
      show: true,
      external: false,
      hasDropdown: true,
      dropdownKey: "reinsurance",
    },
    {
      title: "Security",
      link: "/security",
      icon: Lock,
      show: true,
      external: false,
      hasDropdown: true,
      dropdownKey: "security",
    },
    {
      title: "Admin",
      link: "/admin",
      icon: UserCog,
      show: isAdmin,
      external: false,
      hasDropdown: true,
      dropdownKey: "admin",
    },
  ];

  // Dropdown items for each section
  const dropdownItems = {
    // quotations: {
    //   sections: [
    //     {
    //       title: "Quotations",
    //       items: [
    //         { title: "All Quotations", link: "/quotations" },
    //         ...(risks || []).map((risk: any) => ({
    //           title: risk.riskName,
    //           link: `/quotations/quotes/${risk.riskID}`,
    //         })),
    //       ],
    //     },
    //     {
    //       title: "Pending Quotations",
    //       items: [
    //         { title: "All Pending", link: "/quotations/pending" },
    //         ...(risks || []).map((risk: any) => ({
    //           title: risk.riskName,
    //           link: `/quotations/pending/${risk.riskID}`,
    //         })),
    //       ],
    //     },
    //   ],
    //   extraLinks: [{ title: "Convert to Policy", link: "/quotations/convert-to-policy" }],
    // },
    underwriting: {
      sections: [
        {
          title: "Policy Admin",
          items: [
            { title: "All Policies", link: "/underwritings" },
            ...(risks || []).map((risk: any) => ({
              title: risk.riskName,
              link: `/underwritings/${risk.riskID}`,
            })),
          ],
        },
        {
          title: "Policy Renewals",
          items: [
            { title: "All Renewals", link: "/underwritings/renewals" },
            ...(risks || []).map((risk: any) => ({
              title: risk.riskName,
              link: `/underwritings/renewals/${risk.riskID}`,
            })),
          ],
        },
        {
          title: "Endorsements",
          items: [
            { title: "All Endorsements", link: "/underwritings/endorsements" },
            ...(risks || []).map((risk: any) => ({
              title: risk.riskName,
              link: `/underwritings/endorsements/${risk.riskID}`,
            })),
          ],
        },
      ],
      extraLinks: [{ title: "Convert Quotes", link: "/underwritings/convert-quotes" }],
    },
    claims: {
      sections: [
        {
          title: "Notifications",
          items: [
            { title: "All Notifications", link: "/claims/notifications" },
            ...(risks || []).map((risk: any) => ({
              title: risk.riskName,
              link: `/claims/notifications/${risk.riskID}`,
            })),
          ],
        },
        {
          title: "Reserved",
          items: [
            { title: "All Reserved", link: "/claims/reserved" },
            ...(risks || []).map((risk: any) => ({
              title: risk.riskName,
              link: `/claims/reserved/${risk.riskID}`,
            })),
          ],
        },
        {
          title: "Payments",
          items: [
            { title: "All Payments", link: "/claims/payments" },
            ...(risks || []).map((risk: any) => ({
              title: risk.riskName,
              link: `/claims/payments/${risk.riskID}`,
            })),
          ],
        },
      ],
    },
    reinsurance: {
      sections: [
        {
          title: "Enquiries/Approval",
          items: [{ title: "Enquiries/Approval", link: "/reinsurance/enquiries-approval" }],
        },
        {
          title: "Facultative Inwards",
          items: [
            { title: "All Inwards", link: "/reinsurance/facultative-inwards" },
            ...(risks || []).map((risk: any) => ({
              title: risk.riskName,
              link: `/reinsurance/facultative-inwards/${risk.riskID}`,
            })),
          ],
        },
        {
          title: "Facultative Outwards",
          items: [
            { title: "All Outwards", link: "/reinsurance/facultative-outwards" },
            ...(risks || []).map((risk: any) => ({
              title: risk.riskName,
              link: `/reinsurance/facultative-outwards/${risk.riskID}`,
            })),
          ],
        },
        {
          title: "Treaties",
          items: [
            { title: "Process Underwriting Treaty", link: "/reinsurance/treaties/process-underwriting-treaty" },
            { title: "RI Distribution", link: "/reinsurance/treaties/ri-distribution" },
            { title: "Final RI Distribution", link: "/reinsurance/treaties/final-ri-distribution" },
            { title: "Process Claims Paid", link: "/reinsurance/treaties/process-claims-paid" },
            { title: "Claims Paid Recoveries", link: "/reinsurance/treaties/claims-paid-recoveries" },
            { title: "Process Outstanding Claims", link: "/reinsurance/treaties/process-outstanding-claims" },
            { title: "Outstanding Claims Recoveries", link: "/reinsurance/treaties/outstanding-claims-recoveries" },
            { title: "Premium and Losses Summary", link: "/reinsurance/treaties/premium-losses-summary" },
            { title: "Premium Adjustment and Profit Commission", link: "/reinsurance/treaties/premium-adjustment-profit-commission" },
          ],
        },
        {
          title: "Authorization",
          items: [
            { title: "All Authorizations", link: "/reinsurance/authorization" },
            ...(risks || []).map((risk: any) => ({
              title: risk.riskName,
              link: `/reinsurance/authorization/${risk.riskID}`,
            })),
          ],
        },
        {
          title: "Maintenance",
          items: [
            { title: "Treaty Distribution", link: "/reinsurance/maintenance/treaty-distribution" },
            { title: "Bond Quota Share Rates", link: "/reinsurance/maintenance/bond-quota-share-rates" },
            { title: "Risk Profile Ranges", link: "/reinsurance/maintenance/risk-profile-ranges" },
            { title: "Treaty Proportion Rules", link: "/reinsurance/maintenance/treaty-proportion-rules" },
            { title: "Excess of Loss Treaty Rules", link: "/reinsurance/maintenance/excess-of-loss-treaty-rules" },
            { title: "Loss Ratio Range", link: "/reinsurance/maintenance/loss-ratio-range" },
            { title: "Risk Classification", link: "/reinsurance/maintenance/risk-classification" },
          ],
        },
      ],
    },
    security: {
      sections: [
        {
          title: "Security",
          items: [
            { title: "Manage Users", link: "/security/users" },
            { title: "Manage Roles", link: "/security/roles" },
            { title: "Manage Permissions", link: "/security/permissions" },
          ],
        },
      ],
    },
    admin: {
      sections: [
        {
          title: "Admin",
          items: [
            { title: "Overview", link: "/admin" },
            { title: "Company", link: "/admin/company" },
            { title: "Security", link: "/admin/security" },
          ],
        },
      ],
    },
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setMenuOpen(false);
    navigate("/");
  };

  // Close mobile menu on route change
  useEffect(() => {
    setMenuOpen(false);
    setOpenDropdown(null);
  }, [location.pathname]);

  const toggleDropdown = (key: string) => {
    // Fetch risks if opening a dynamic section
    if (
      key === "quotations" ||
      key === "underwriting" ||
      key === "claims" ||
      key === "reinsurance"
    ) {
      fetchRisksIfNeeded();
    }
    setOpenDropdown(openDropdown === key ? null : key);
  };

  // Render dropdown items for mobile
  const renderDropdownItems = (key: string) => {
    const data = dropdownItems[key];
    if (!data) return null;

    return (
      <div className="ml-6 border-l-2 border-blue-400/30 pl-3 mt-1 space-y-1">
        {data.sections.map((section, idx) => (
          <div key={idx} className="mb-2">
            <div className="px-4 py-1 text-xs font-semibold text-blue-300/70 uppercase tracking-wider">
              {section.title}
            </div>
            {section.items.map((item, itemIdx) => (
              <NavLink
                key={itemIdx}
                to={item.link}
                onClick={() => {
                  setMenuOpen(false);
                  setOpenDropdown(null);
                }}
                className={({ isActive }) =>
                  `block px-4 py-2 rounded-lg text-sm transition-all duration-200 ${
                    isActive
                      ? "text-blue-300 bg-blue-500/20 font-medium"
                      : "text-white/60 hover:text-white hover:bg-white/5"
                  }`
                }
              >
                {item.title}
              </NavLink>
            ))}
          </div>
        ))}
        {data.extraLinks &&
          data.extraLinks.map((link, idx) => (
            <NavLink
              key={`extra-${idx}`}
              to={link.link}
              onClick={() => {
                setMenuOpen(false);
                setOpenDropdown(null);
              }}
              className={({ isActive }) =>
                `block px-4 py-2 rounded-lg text-sm transition-all duration-200 ${
                  isActive
                    ? "text-blue-300 bg-blue-500/20 font-medium"
                    : "text-white/60 hover:text-white hover:bg-white/5"
                }`
              }
            >
              {link.title}
            </NavLink>
          ))}
      </div>
    );
  };

  return (
    <header className="bg-gradient-to-r from-blue-900 to-blue-700 border-b border-white/10 px-5 flex items-center justify-between h-16 shadow w-full relative">
      {/* Logo Section */}
      <NavLink to="/dashboard" className="flex items-center gap-3 no-underline">
        <span className="text-white font-bold text-xl tracking-wider cursor-pointer hover:text-gray-300 transition-colors">
          GIBS NON-LIFE TECHNICAL
        </span>
      </NavLink>

      {/* Desktop Navigation */}
      <nav className="hidden xl:flex items-center gap-1 flex-1">
        <div className="flex items-center gap-1 ml-auto">
          {navItems
            .filter((item) => item.show)
            .map((item, index) =>
              item.external ? (
                <a
                  key={index}
                  href={item.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative flex items-center gap-2 px-4 py-2 rounded-lg text-white/80 text-sm font-medium transition-all duration-200 hover:bg-white/10 hover:text-white"
                >
                  <item.icon size={18} />
                  <span>{item.title}</span>
                </a>
              ) : (
                <NavLink
                  key={index}
                  to={item.link}
                  className={({ isActive }) =>
                    `relative flex items-center gap-2 px-4 py-2 rounded-lg text-white/80 text-sm font-medium transition-all duration-200 hover:bg-white/10 hover:text-white ${
                      isActive ? "bg-blue-500/20 text-blue-300" : ""
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-blue-400 rounded-r-full" />
                      )}
                      <item.icon size={18} />
                      <span>{item.title}</span>
                    </>
                  )}
                </NavLink>
              ),
            )}

          {/* User Info & Logout */}
          <div className="flex items-center gap-2 ml-4 pl-4 border-l border-white/20">
            {user && (
              <div className="flex items-center gap-2 text-sm text-white/80">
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
              className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white border-none"
            >
              <LogOut size={16} />
              <span className="hidden lg:inline">Logout</span>
            </Button>
          </div>
        </div>
      </nav>

      {/* Mobile Menu Button */}
      <button
        className="block xl:hidden w-fit p-2 text-white hover:text-blue-200 transition-colors"
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label="Toggle menu"
      >
        {menuOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Mobile Sidebar with Animated Blue Background */}
      <div
        id="mobile-sidebar"
        className={`fixed top-0 right-0 h-full w-80 shadow-2xl transform transition-transform duration-300 ease-in-out z-50 overflow-y-auto ${
          menuOpen ? "translate-x-0" : "translate-x-full"
        }`}
        style={{
          background:
            "linear-gradient(180deg, #1a3a5c 0%, #0d1f3c 50%, #1a3a5c 100%)",
        }}
      >
        {/* Animated Rotating Gradient Background */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `conic-gradient(from ${time}deg at 50% 50%, 
              #1a3a5c, #2563eb, #3b82f6, #60a5fa, #93c5fd, #3b82f6, #1a3a5c)`,
            opacity: 0.3,
            filter: "blur(60px)",
            transform: "scale(1.5)",
          }}
        />

        {/* Floating Blue Orbs */}
        <div
          className="absolute pointer-events-none"
          style={{
            width: "300px",
            height: "300px",
            background:
              "radial-gradient(circle, rgba(59, 130, 246, 0.2) 0%, transparent 70%)",
            borderRadius: "50%",
            filter: "blur(40px)",
            left: `${30 + Math.sin(time * 0.02) * 20}%`,
            top: `${20 + Math.cos(time * 0.015) * 30}%`,
            animation: "float 8s ease-in-out infinite",
          }}
        />

        <div
          className="absolute pointer-events-none"
          style={{
            width: "200px",
            height: "200px",
            background:
              "radial-gradient(circle, rgba(96, 165, 250, 0.15) 0%, transparent 70%)",
            borderRadius: "50%",
            filter: "blur(30px)",
            right: `${10 + Math.cos(time * 0.025) * 25}%`,
            bottom: `${15 + Math.sin(time * 0.018) * 35}%`,
            animation: "float 6s ease-in-out infinite reverse",
          }}
        />

        <div
          className="absolute pointer-events-none"
          style={{
            width: "150px",
            height: "150px",
            background:
              "radial-gradient(circle, rgba(147, 197, 253, 0.12) 0%, transparent 70%)",
            borderRadius: "50%",
            filter: "blur(25px)",
            left: `${10 + Math.sin(time * 0.03) * 30}%`,
            top: `${60 + Math.cos(time * 0.02) * 25}%`,
            animation: "float 7s ease-in-out infinite",
          }}
        />

        {/* Mouse Following Blue Light */}
        <div
          className="absolute pointer-events-none transition-all duration-300"
          style={{
            width: "350px",
            height: "350px",
            background: `radial-gradient(circle at ${mousePosition.x}% ${mousePosition.y}%, rgba(59, 130, 246, 0.15) 0%, transparent 60%)`,
            filter: "blur(50px)",
            left: "50%",
            top: "50%",
            transform: "translate(-50%, -50%)",
            opacity: 0.8,
          }}
        />

        {/* Shimmer Scan Line */}
        <div
          className="absolute inset-0 pointer-events-none overflow-hidden"
          style={{
            background: `linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.05) ${
              45 + Math.sin(time * 0.03) * 15
            }%, transparent 100%)`,
            transform: `skewX(-15deg) translateX(${-100 + (time % 200)}%)`,
            transition: "transform 0.05s linear",
          }}
        />

        {/* Mobile Sidebar Header */}
        <div className="sticky top-0 z-10 flex justify-between items-center p-5 border-b border-white/10 bg-black/20 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <span className="font-extrabold text-lg text-white tracking-wider ring-2 ring-white/30 px-4 py-2 rounded-lg">
              GIBS NON-LIFE <span className="text-blue-400">TECHNICAL</span>
            </span>
          </div>
          <button
            onClick={() => setMenuOpen(false)}
            className="p-1 hover:bg-white/10 rounded-full transition-colors text-white"
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        {/* User Info in Mobile */}
        {user && (
          <div className="relative z-10 p-4 border-b border-white/10 bg-black/10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-500/20 rounded-full flex items-center justify-center">
                <User size={20} className="text-blue-300" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-white">{user?.name || "User"}</p>
                <p className="text-xs text-white/50 truncate">
                  {user?.email || ""}
                </p>
                {isAdmin && (
                  <span className="inline-flex items-center gap-1 text-xs bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded-full mt-1">
                    <Shield size={12} />
                    Admin
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Mobile Navigation Links */}
        <nav className="relative z-10 flex flex-col p-4 space-y-1 overflow-y-auto h-[calc(100vh-80px)] scrollbar-hide">
          {navItems
            .filter((item) => item.show)
            .map((item, index) => (
              <div key={index} className="mb-1">
                {item.hasDropdown ? (
                  <div className="mb-1">
                    <button
                      onClick={() => toggleDropdown(item.dropdownKey)}
                      className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl transition-all duration-200 ${
                        openDropdown === item.dropdownKey
                          ? "bg-blue-500/20 text-blue-300"
                          : "text-white/80 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <item.icon size={18} className="flex-shrink-0" />
                        <span className="text-sm font-medium">{item.title}</span>
                      </div>
                      <ChevronDown
                        size={18}
                        className={`transition-transform duration-300 ${
                          openDropdown === item.dropdownKey ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {openDropdown === item.dropdownKey &&
                      renderDropdownItems(item.dropdownKey)}
                  </div>
                ) : item.external ? (
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-all duration-200"
                    onClick={() => setMenuOpen(false)}
                  >
                    <item.icon size={18} className="flex-shrink-0" />
                    <span className="text-sm">{item.title}</span>
                  </a>
                ) : (
                  <NavLink
                    to={item.link}
                    onClick={() => setMenuOpen(false)}
                    className={({ isActive }) =>
                      `relative flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-200 ${
                        isActive
                          ? "bg-blue-500/20 text-blue-300 font-medium"
                          : "text-white/80 hover:text-white hover:bg-white/10"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-blue-400 rounded-r-full" />
                        )}
                        <item.icon size={18} className="flex-shrink-0" />
                        <span className="text-sm">{item.title}</span>
                      </>
                    )}
                  </NavLink>
                )}
              </div>
            ))}

          {/* Mobile Logout Button */}
          <div className="border-t border-white/10 mt-4 pt-4">
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 text-red-400 hover:bg-red-500/20 rounded-xl transition-all duration-200 font-medium hover:text-red-300"
            >
              <LogOut size={18} />
              <span>Logout</span>
            </button>
          </div>
        </nav>
      </div>

      {/* Overlay to close menu when clicking outside */}
      {menuOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 xl:hidden"
          onClick={() => setMenuOpen(false)}
        />
      )}

      {/* CSS Animations */}
      <style>{`
        @keyframes float {
          0%,
          100% {
            transform: translateY(0px) scale(1);
          }
          50% {
            transform: translateY(-20px) scale(1.05);
          }
        }

        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </header>
  );
};

export default Header;