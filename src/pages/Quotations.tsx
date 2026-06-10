//@ts-nocheck
//@ts-nocheck
import { useEffect } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";


const Quotations = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (location.pathname === "/quotations") {
      navigate("quotes");
    }
  }, [navigate]);

  return (
   
        <Outlet />
 
  );
};

export default Quotations;
