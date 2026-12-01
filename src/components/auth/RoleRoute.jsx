import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getDefaultRoute, hasModuleAccess } from '../../utils/rolePermissions';

const RoleRoute = ({ module, children }) => {
  const { user, logout } = useAuth();

  if (hasModuleAccess(user, module)) {
    return children || <Outlet />;
  }

  const fallbackPath = getDefaultRoute(user);
  if (fallbackPath) {
    return <Navigate to={fallbackPath} replace />;
  }

  return (
    <div className="flex-1 flex items-center justify-center p-6 bg-[#f4f7f9]">
      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-8 max-w-md w-full text-center">
        <div className="w-12 h-12 rounded-full bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-gray-900 mb-2">Access Restricted</h2>
        <p className="text-sm text-gray-500 mb-6">
          No screen permissions are configured for your role ({user?.role || 'Unknown'}). Please contact your administrator.
        </p>
        <button
          type="button"
          onClick={logout}
          className="px-5 py-2 rounded-full text-xs font-bold text-white bg-black hover:bg-gray-800 transition-colors cursor-pointer"
        >
          Sign Out
        </button>
      </div>
    </div>
  );
};

export default RoleRoute;
