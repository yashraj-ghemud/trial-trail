import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Plus,
  Receipt,
  CheckSquare,
  BarChart3,
  Users,
  Settings,
  FileText,
  LogOut,
  User
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { getRoleColor } from '../../lib/utils';

interface NavItem {
  id: string;
  label: string;
  icon: React.ElementType;
  href: string;
  roles?: string[];
  badge?: number;
}

export const Sidebar: React.FC = () => {
  const location = useLocation();
  const { user, logout } = useAuthStore();

  const navigationItems: NavItem[] = [
    // Employee items
    {
      id: 'home',
      label: 'Home',
      icon: LayoutDashboard,
      href: '/employee/expenses',
      roles: ['EMPLOYEE', 'MANAGER', 'ADMIN']
    },
    {
      id: 'submit',
      label: 'Submit Expense',
      icon: Plus,
      href: '/employee/submit',
      roles: ['EMPLOYEE', 'MANAGER', 'ADMIN']
    },
    {
      id: 'my-expenses',
      label: 'My Expenses',
      icon: Receipt,
      href: '/employee/expenses',
      roles: ['EMPLOYEE', 'MANAGER', 'ADMIN']
    },

    // Manager items
    {
      id: 'approval-queue',
      label: 'Approval Queue',
      icon: CheckSquare,
      href: '/manager/queue',
      roles: ['MANAGER', 'ADMIN']
    },

    // Admin items
    {
      id: 'admin-dashboard',
      label: 'Admin Dashboard',
      icon: BarChart3,
      href: '/admin/dashboard',
      roles: ['ADMIN']
    },
    {
      id: 'manage-users',
      label: 'Manage Users',
      icon: Users,
      href: '/admin/users',
      roles: ['ADMIN']
    },
    {
      id: 'approval-rules',
      label: 'Approval Rules',
      icon: Settings,
      href: '/admin/rules',
      roles: ['ADMIN']
    },
    {
      id: 'all-expenses',
      label: 'All Expenses',
      icon: FileText,
      href: '/admin/expenses',
      roles: ['ADMIN']
    },
    {
      id: 'reports',
      label: 'Reports',
      icon: BarChart3,
      href: '/admin/reports',
      roles: ['ADMIN']
    }
  ];

  // Filter navigation items based on user role
  const filteredNavItems = navigationItems.filter(item =>
    !item.roles || item.roles.includes(user?.role || '')
  );

  const isActive = (href: string) => {
    return location.pathname === href ||
      (href !== '/employee/expenses' && location.pathname.startsWith(href));
  };

  return (
    <div className="fixed left-0 top-0 h-full w-60 bg-slate-950 border-l border-indigo-900 flex flex-col z-50">
      {/* Logo */}
      <div className="p-6 border-b border-slate-800">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-indigo-500 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-lg">R</span>
          </div>
          <span className="text-white font-bold text-xl">Rembish</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {filteredNavItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);

          return (
            <Link
              key={item.id}
              to={item.href}
              className={`
                group flex items-center justify-between px-3 py-2.5 rounded-lg transition-all duration-150
                ${active
                  ? 'bg-indigo-600/20 text-indigo-400 border-l-3 border-indigo-500'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }
              `}
            >
              <div className="flex items-center space-x-3">
                <Icon className="w-5 h-5" />
                <span className="font-medium">{item.label}</span>
              </div>

              {item.badge && item.badge > 0 && (
                <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                  {item.badge > 99 ? '99+' : item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* User Section */}
      <div className="p-4 border-t border-slate-800">
        {/* User Info */}
        <div className="flex items-center space-x-3 mb-4">
          <div className="w-10 h-10 bg-indigo-500 rounded-full flex items-center justify-center">
            <User className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white font-medium truncate">
              {user?.name || 'User'}
            </p>
            <div className="flex items-center space-x-2">
              <span className={`
                inline-flex items-center px-2 py-0.5 rounded text-xs font-medium
                ${getRoleColor(user?.role || '').bg} 
                ${getRoleColor(user?.role || '').text}
              `}>
                {user?.role || 'EMPLOYEE'}
              </span>
            </div>
          </div>
        </div>

        {/* Logout Button */}
        <button
          onClick={logout}
          className="w-full flex items-center justify-center space-x-2 px-3 py-2 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-all duration-150"
        >
          <LogOut className="w-4 h-4" />
          <span className="font-medium">Logout</span>
        </button>
      </div>
    </div>
  );
};