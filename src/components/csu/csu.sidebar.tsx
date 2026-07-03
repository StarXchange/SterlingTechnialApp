//@ts-nocheck
import { Link, useLocation } from "react-router-dom";

const SIDEBAR_BG = "#0d47a1";
const ACTIVE_BG = "rgba(255,255,255,0.15)";
const HOVER_BG = "rgba(255,255,255,0.08)";

const CSUSidebar = () => {
  const location = useLocation();
  
  const menuItems = [
    { path: "/csu/customers", label: "Customers", icon: "📦" },
    { path: "/csu/enquiries", label: "Enquiries", icon: "🔒" },
    { path: "/csu/renewal-model", label: "Renewal Model", icon: "🔄" },
    { path: "/csu/partners", label: "Partners", icon: "⚡" },
    { path: "/csu/messaging", label: "Messaging", icon: "⚙️" },
    { path: "/csu/tickets", label: "Tickets", icon: "🎫" },
  ];

  const isActive = (itemPath: string) =>
    location.pathname === itemPath || location.pathname.startsWith(`${itemPath}/`);

  return (
    <aside
      className="fixed left-0 top-16 h-[calc(100vh-64px)] z-100 text-white flex flex-col overflow-y-auto md:w-52 max-md:w-16"
      style={{ backgroundColor: SIDEBAR_BG }}
    >
      <nav className="flex-1 py-2 overflow-y-auto">
        {menuItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className="flex items-center gap-3 px-4 py-3 text-white/80 no-underline transition-all duration-150 border-l-4 border-transparent hover:bg-white/10 hover:text-white max-md:justify-center max-md:px-2"
            style={{
              backgroundColor: isActive(item.path) ? ACTIVE_BG : "transparent",
              borderLeftColor: isActive(item.path) ? "white" : "transparent",
              color: isActive(item.path) ? "white" : "rgba(255,255,255,0.8)",
            }}
          >
            <span className="flex-shrink-0" style={{ fontSize: "17px" }}>{item.icon}</span>
            <span className="text-sm font-bold max-md:hidden">{item.label}</span>
          </Link>
        ))}
      </nav>
    </aside>
  );
};

export default CSUSidebar;