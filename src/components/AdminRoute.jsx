
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { checkIsAdmin } from "../services/adminService";

export default function AdminRoute({ children }) {
  const { user, loading } = useAuth();

  const [isAdmin, setIsAdmin] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;

    async function verifyAdmin() {
      if (!user) {
        setChecking(false);
        return;
      }

      try {
        const result = await checkIsAdmin();

        if (active) {
          setIsAdmin(result);
        }
      } catch (error) {
        console.error("Admin verification error:", error);

        if (active) {
          setIsAdmin(false);
        }
      } finally {
        if (active) {
          setChecking(false);
        }
      }
    }

    if (!loading) {
      verifyAdmin();
    }

    return () => {
      active = false;
    };
  }, [user, loading]);

  if (loading || checking) {
    return <div className="loading-screen">Checking administrator access...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}