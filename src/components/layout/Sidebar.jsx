import React, { useState, useMemo } from 'react';
import { NavLink, Link } from 'react-router-dom';
import logoImg from '../../assets/logo.png';
import { useAuth } from '../../context/AuthContext';
import { getDefaultRoute, hasModuleAccess } from '../../utils/rolePermissions';
import { 
  LayoutDashboard,
  User,
  Users,
  UserCog,
  ShoppingCart,
  Network,
  Monitor,
  Truck,
  ClipboardList,
  UserPlus,
  ShieldCheck,
  FileText,
  PanelLeftClose,
  PanelLeftOpen,
  Settings
} from 'lucide-react';

const sidebarItems = [
  { name: 'Dashboard',       icon: LayoutDashboard, path: '/',                module: 'dashboard' },
  { name: 'Customer',        icon: User,            path: '/customers',       module: 'customers' },
  { name: 'Sales',           icon: Users,           path: '/sales',           module: 'sales' },
  { name: 'Vendors',         icon: UserCog,         path: '/vendors',         module: 'vendors' },
  { name: 'Purchase',        icon: ShoppingCart,    path: '/purchase',        module: 'purchase' },
  { name: 'Inventory',       icon: Network,         path: '/inventory',       module: 'inventory' },
  { name: 'Machine',         icon: Settings,        path: '/machine',         module: 'machine' },
  { name: 'Production',      icon: Monitor,         path: '/production',      module: 'production_any' },
  { name: 'Supply Chain',    icon: Truck,           path: '/supply-chain',    module: 'supply_chain' },
  { name: 'Accounting',      icon: ClipboardList,   path: '/accounting',      module: 'accounting' },
  { name: 'HRMS',            icon: UserPlus,        path: '/hrms',            module: 'hrms' },
  { name: 'User Management', icon: ShieldCheck,     path: '/user-management', module: 'user_management' },
  { name: 'Report',          icon: FileText,        path: '/report',          module: 'report' },
];

/*
 * The logo image (CORRNEX wordmark) is ~2170 x 724 px with white padding around it.
 * These values crop that padding in CSS so the logo fills the header nicely.
 * If you trim the PNG yourself, set the crops to 0 and size the <img> directly.
 */
const LOGO_W = 2170;
const LOGO_H = 724;
// Full wordmark region (C + ORRNEX)
const FULL = { x: 280, y: 150, w: 1610, h: 400 };
// Only the "C" mark region (used when sidebar is collapsed)
const MARK = { x: 285, y: 160, w: 370, h: 380 };

// Renders a cropped region of the logo image at a given display height
const CroppedLogo = ({ region, height }) => {
  const scale = height / region.h;
  return (
    <div
      style={{
        width: region.w * scale,
        height,
        overflow: 'hidden',
        position: 'relative',
        flexShrink: 0,
      }}
    >
      <img
        src={logoImg}
        alt="Corrnex"
        draggable={false}
        style={{
          position: 'absolute',
          left: -region.x * scale,
          top: -region.y * scale,
          width: LOGO_W * scale,
          height: LOGO_H * scale,
          maxWidth: 'none',
        }}
      />
    </div>
  );
};

const Sidebar = () => {
  const [collapsed, setCollapsed] = useState(false);
  const { user } = useAuth();

  const visibleItems = useMemo(
    () => sidebarItems.filter((item) => hasModuleAccess(user, item.module)),
    [user]
  );
  const homePath = getDefaultRoute(user) || '/';

  return (
    <aside
      className="bg-white border-r border-gray-200 flex flex-col h-full flex-shrink-0"
      style={{
        width: collapsed ? '68px' : '220px',
        transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        overflow: 'hidden'
      }}
    >
      {/* Logo / Brand */}
      <Link
        to={homePath}
        className="flex items-center flex-shrink-0 border-b border-[#e8ecef] h-[52px] hover:bg-gray-50/50 cursor-pointer"
        style={{
          padding: collapsed ? '0' : '0 20px',
          justifyContent: collapsed ? 'center' : 'flex-start',
          transition: 'all 0.3s ease',
          textDecoration: 'none'
        }}
      >
        {collapsed ? (
          // Collapsed: show only the "C" mark
          <CroppedLogo region={MARK} height={32} />
        ) : (
          // Expanded: show the full CORRNEX logo
          <CroppedLogo region={FULL} height={34} />
        )}
      </Link>

      <nav
        className="flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar"
        style={{
          padding: collapsed ? '16px 8px' : '16px 20px 16px 12px',
          transition: 'padding 0.3s ease',
        }}
      >
        {visibleItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              title={collapsed ? item.name : ''}
              className={({ isActive }) => `
                flex items-center rounded-[8px] mb-2 text-[14px] font-semibold whitespace-nowrap transition-all duration-200
                ${isActive 
                  ? 'bg-black text-white shadow-sm' 
                  : 'bg-transparent text-[#374151] hover:bg-gray-50 hover:text-black'}
              `}
              style={({ isActive }) => ({
                padding: collapsed ? '10px' : '10px 14px',
                justifyContent: collapsed ? 'center' : 'flex-start',
              })}
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`w-[18px] h-[18px] min-w-[18px] ${isActive ? 'text-white' : 'text-gray-700'}`}
                    strokeWidth={isActive ? 2 : 1.8}
                  />
                  <span
                    style={{
                      marginLeft: collapsed ? '0px' : '14px',
                      opacity: collapsed ? 0 : 1,
                      maxWidth: collapsed ? '0px' : '160px',
                      overflow: 'hidden',
                      display: 'inline-block',
                      transition: 'opacity 0.2s ease, max-width 0.3s ease, margin-left 0.3s ease',
                    }}
                  >
                    {item.name}
                  </span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Collapse Toggle */}
      <div
        className="flex-shrink-0 border-t border-gray-100"
        style={{
          padding: collapsed ? '12px 8px' : '12px 14px',
          transition: 'padding 0.3s ease',
        }}
      >
        <button
          onClick={() => setCollapsed(!collapsed)}
          title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          className="w-full flex items-center justify-center py-2.5 rounded-lg border-none bg-transparent text-gray-500 hover:bg-gray-100 hover:text-gray-900 transition-colors"
        >
          {collapsed
            ? <PanelLeftOpen className="w-5 h-5" strokeWidth={1.8} />
            : <PanelLeftClose className="w-5 h-5" strokeWidth={1.8} />
          }
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;