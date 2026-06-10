// CSU.tsx
import { useEffect } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";

const CSU = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    // Redirect from /csu to /csu/enquiries
    if (location.pathname === "/csu") {
      navigate("customers");
    }
  }, [location, navigate]);

  return <Outlet />;
};

export default CSU;