import React from "react";
import { useLocation } from "react-router-dom";
import SecurityRoles from "../components/admin/security-page/security.roles";
import ManagePermissions from "../components/security/ManagePermissions";
import ManageUsers from "../components/admin/security-page/security.users";

const Security: React.FC = () => {
  const location = useLocation();
  const getPageTitle = () => {
    if (location.pathname.includes("/users")) return "Manage Users";
    if (location.pathname.includes("/roles")) return "Manage Roles";
    if (location.pathname.includes("/permissions")) return "Manage Permissions";
    return "Security";
  };

  const renderContent = () => {
    if (location.pathname.includes("/users")) {
      return <ManageUsers />;
    }
    if (location.pathname.includes("/roles")) {
      return <SecurityRoles />;
    }
    if (location.pathname.includes("/permissions")) {
      return <ManagePermissions />;
    }
    return (
      <div className="bg-white p-6 rounded-lg shadow-sm">
        <h1 className="text-2xl font-bold mb-4">{getPageTitle()}</h1>
        <p className="text-gray-600">
          This is the {getPageTitle()} section. Waiting for further instructions
          on what to add here.
        </p>
      </div>
    );
  };

  return (
    <div className="flex w-full h-full p-6">
      <div className="flex-1 w-full max-w-7xl mx-auto">{renderContent()}</div>
    </div>
  );
};

export default Security;
