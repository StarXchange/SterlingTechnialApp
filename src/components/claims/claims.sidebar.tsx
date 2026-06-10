//@ts-nocheck
import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { getAllRisks } from "../../features/reducers/adminReducers/riskSlice";
import type { AppDispatch, RootState } from "../../features/store";

const ClaimsSidebar: React.FC = () => {
    const dispatch = useDispatch<AppDispatch>();
    const location = useLocation();
    const { risks } = useSelector((s: RootState) => s.risks);

    const [notificationsOpen, setNotificationsOpen] = useState(true);
    const [reservedOpen, setReservedOpen] = useState(false);
    const [paymentsOpen, setPaymentsOpen] = useState(false);

    // load risks
    useEffect(() => {
        dispatch(getAllRisks({ pageNumber: 1, pageSize: 100 }) as any);
    }, [dispatch]);

    // Build items for each section (All + each risk)
    const NotificationItems = [
        { path: "/claims/notifications", label: "All", icon: "📋", id: "all" },  // Changed: added "/claims/" prefix
        ...(risks || []).map((risk) => ({
            path: `/claims/notifications/${risk.riskID}`,  // Changed: added leading slash
            label: risk.riskName,
            icon: "🔸",
            id: risk.riskID,
        })),
    ];

    const ReservedItems = [
        { path: "/claims/reserved", label: "All", icon: "📋", id: "all" },  // Changed: added "/claims/" prefix
        ...(risks || []).map((risk) => ({
            path: `/claims/reserved/${risk.riskID}`,  // Changed: added leading slash
            label: risk.riskName,
            icon: "🔸",
            id: risk.riskID,
        })),
    ];

    const PaymentItems = [
        { path: "/claims/payments", label: "All", icon: "📋", id: "all" },  // Changed: added "/claims/" prefix
        ...(risks || []).map((risk) => ({
            path: `/claims/payments/${risk.riskID}`,  // Changed: added leading slash
            label: risk.riskName,
            icon: "🔸",
            id: risk.riskID,
        })),
    ];

    const isActive = (fullPath: string) => {
        if (location.pathname === fullPath) return true;
        if (location.pathname.startsWith(fullPath + "/")) return true;
        return false;
    };

    const renderItems = (items: typeof NotificationItems) => (
        <>
            {!risks && (
                <div className="py-2 px-2 text-xs text-white/70">Loading risks…</div>
            )}
            {risks &&
                items.map((item) => (
                    <Link
                        key={item.id}
                        to={item.path}  // Now using the full path directly
                        className={`flex items-center py-2 px-3 text-white/80 no-underline transition-all duration-150 rounded-md hover:bg-white/6 hover:text-white ${
                            isActive(item.path)  // Changed: use item.path directly
                                ? "bg-white/12 text-white font-semibold"
                                : ""
                        }`}
                    >
                        <span className="mr-3 text-sm">{item.icon}</span>
                        <span className="text-sm max-md:hidden">{item.label}</span>
                    </Link>
                ))}
            {risks && items.length === 1 && (
                <div className="py-2 px-3 text-xs text-white/70">No risk categories found.</div>
            )}
        </>
    );

    const sectionButtonClass = (keyword: string) =>
        `w-full flex items-center justify-between py-3 px-5 text-white/90 no-underline transition-all duration-200 border-l-4 border-transparent hover:bg-white/10 hover:text-white max-md:justify-center max-md:py-4 max-md:px-2.5 ${
            location.pathname.includes(`/claims/${keyword}`)
                ? "bg-white/15 text-white border-l-orange-500"
                : ""
        }`;

    return (
        <aside
            className="
        fixed left-0 top-0 bottom-0 z-100
        bg-primary text-white
        flex flex-col
        overflow-y-auto
        md:w-52 max-md:w-15
      "
            aria-label="Claims sidebar"
        >
            <div className="font-bold text-lg pt-5 pl-3 pb-4">GIBS ENTERPRISE 7</div>

            <nav className="flex-1 py-2.5">
                {/* Notifications */}
                <div>
                    <button
                        onClick={() => setNotificationsOpen((v) => !v)}
                        className={sectionButtonClass("notifications")}
                        aria-expanded={notificationsOpen}
                    >
                        <div className="flex items-center">
                            <span className="mr-3 text-base max-md:mr-0">🔔</span>
                            <span className="text-sm font-medium max-md:hidden">Notifications</span>
                        </div>
                        <span className="text-sm max-md:hidden">{notificationsOpen ? "▾" : "▸"}</span>
                    </button>
                    <div
                        className={`pl-6 transition-all max-md:hidden ${
                            notificationsOpen ? "block" : "hidden"
                        }`}
                    >
                        {renderItems(NotificationItems)}
                    </div>
                </div>

                {/* Reserved */}
                <div>
                    <button
                        onClick={() => setReservedOpen((v) => !v)}
                        className={sectionButtonClass("reserved")}
                        aria-expanded={reservedOpen}
                    >
                        <div className="flex items-center">
                            <span className="mr-3 text-base max-md:mr-0">🗂️</span>
                            <span className="text-sm font-medium max-md:hidden">Reserved</span>
                        </div>
                        <span className="text-sm max-md:hidden">{reservedOpen ? "▾" : "▸"}</span>
                    </button>
                    <div
                        className={`pl-6 transition-all max-md:hidden ${
                            reservedOpen ? "block" : "hidden"
                        }`}
                    >
                        {renderItems(ReservedItems)}
                    </div>
                </div>

                {/* Payments */}
                <div>
                    <button
                        onClick={() => setPaymentsOpen((v) => !v)}
                        className={sectionButtonClass("payments")}
                        aria-expanded={paymentsOpen}
                    >
                        <div className="flex items-center">
                            <span className="mr-3 text-base max-md:mr-0">💳</span>
                            <span className="text-sm font-medium max-md:hidden">Payments</span>
                        </div>
                        <span className="text-sm max-md:hidden">{paymentsOpen ? "▾" : "▸"}</span>
                    </button>
                    <div
                        className={`pl-6 transition-all max-md:hidden ${
                            paymentsOpen ? "block" : "hidden"
                        }`}
                    >
                        {renderItems(PaymentItems)}
                    </div>
                </div>
            </nav>
        </aside>
    );
};

export default ClaimsSidebar;