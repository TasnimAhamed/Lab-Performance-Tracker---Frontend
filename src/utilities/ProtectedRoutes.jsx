import React, { useEffect, useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import axios from 'axios';

const ProtectedRoute = ({ allowedRoles }) => {
  const token = localStorage.getItem('token');
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState(localStorage.getItem('userRole')?.trim() || '');

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    const verifyRole = async () => {
      try {
        const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';
        const response = await axios.get(`${baseUrl}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (response.data?.success) {
          const freshUser = response.data.data || response.data.result;
          if (freshUser) {
            const freshRole = freshUser.role?.trim();
            
            // Sync with local storage
            localStorage.setItem('userRole', freshRole);
            localStorage.setItem('user', JSON.stringify(freshUser));
            
            setRole(freshRole);
          }
        }
      } catch (err) {
        console.error("Token verification or role sync failed:", err);
        // Clear stale session on auth errors
        localStorage.removeItem('token');
        localStorage.removeItem('userRole');
        localStorage.removeItem('user');
      } finally {
        setLoading(false);
      }
    };

    verifyRole();
  }, [token]);

  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#E0FEF9] flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-4 border-cyan-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs font-semibold text-teal-900 font-sans">Verifying session...</p>
        </div>
      </div>
    );
  }

  if (!allowedRoles.includes(role)) {
    console.error("Access Denied: Role mismatch!");
    
    // Auto-redirect to the correct layout if role was changed
    if (role === 'Teacher') {
      return <Navigate to="/teacher" replace />;
    } else if (role === 'Maintance') {
      return <Navigate to="/maintance" replace />;
    } else if (role === 'Student') {
      return <Navigate to="/student" replace />;
    }
    
    return <Navigate to="/nothuman" replace />; 
  }

  return <Outlet />;
};

export default ProtectedRoute;