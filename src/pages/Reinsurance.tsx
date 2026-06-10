//@ts-nocheck
import { useEffect } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";


const Quotations = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (location.pathname === "/reinsurance") {
      navigate("facultative-inwards");
    }
  }, [navigate]);

  return (
   
        <Outlet />
 
  );
};

export default Quotations;
