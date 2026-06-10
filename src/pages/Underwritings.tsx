//@ts-nocheck
//@ts-nocheck
import { useEffect } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import UnderwritingSidebar from "../components/underwritings/underwritings.sidebar";

const Underwritings = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (location.pathname === "/underwritings") {
      navigate("underwritings");
    }
  }, [navigate]);

  return (
    <Outlet />
  );
};

export default Underwritings;
