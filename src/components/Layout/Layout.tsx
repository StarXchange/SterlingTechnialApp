//@ts-nocheck
//@ts-nocheck
import React from "react";
import Header from "./Header";
import { Outlet, useLocation } from "react-router-dom";

const Layout: React.FC = () => {
  const location = useLocation();
  
  // Check if we're in a route that uses the sidebar
  const hasSidebar = location.pathname.includes("/underwritings", "/claims");
  
  return (
    <div className="flex flex-col relative h-screen overflow-hidden">
      {/* Header - Always visible */}
      <div className="fixed top-0 h-[60px] w-full z-[100]">
        <Header />
      </div>

      {/* Main Content */}
      <main className={`w-full mt-[60px] flex-1 h-full overflow-y-auto ${hasSidebar ? "ml-0" : "ml-0"}`}>
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;