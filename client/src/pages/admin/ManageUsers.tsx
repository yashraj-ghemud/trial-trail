import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Users, 
  Shield, 
  UserCheck, 
  UserX, 
  Plus, 
  Search, 
  Filter,
  MoreHorizontal,
  Eye,
  Edit,
  Trash2
} from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/axios';
import { getRoleColor, getStatusColor, getInitials } from '../../lib/utils';
import { toast } from 'sonner';
import { CreateMemberDialog } from '../../components/shared/CreateMemberDialog';
import { ChangeRoleDialog, AssignManagerDialog } from '../../components/shared/UserManagementDialogs';

// Types
interface User {
  id: number;
  name: string;
  email: string;
  role: 'ADMIN' | 'MANAGER' | 'EMPLOYEE';
  isActive: boolean;
  manager?: {
    id: number;
    name: string;
    email: string;
  };
  _count: {
    employees: number;
  };
  createdAt: string;
}

interface UserStats {
  total: number;
  admins: number;
  managers: number;
  employees: number;
  active: number;
  inactive: number;
}

// Stat Card Component
const StatCard: React.FC<{
  title: string;
  value: number;
  icon: React.ElementType;
  color: string;
  bgColor: string;
}> = ({ title, value, icon: Icon, color, bgColor }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.3 }}
    className="bg-slate-900 border border-slate-800 rounded-xl p-6"
  >
    <div className="flex items-center justify-between">
      <div>
        <p className="text-slate-400 text-sm font-medium">{title}</p>
        <p className="text-2xl font-bold text-white mt-1">{value}</p>
      </div>
      <div className={`w-12 h-12 ${bgColor} rounded-lg flex items-center justify-center`}>
        <Icon className={`w-6 h-6 ${color}`} />
      </div>
    </div>
  </motion.div>
);

// User Row Component
const UserRow: React.FC<{
  user: User;
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
  onToggleActive: (user: User) => void;
  onChangeRole: (user: User) => void;
  onAssignManager: (user: User) => void;
}> = ({ user, onEdit, onDelete, onToggleActive, onChangeRole, onAssignManager }) => {
  const [showActions, setShowActions] = useState(false);

  return (
    <motion.tr
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2 }}
      className="border-b border-slate-800 hover:bg-slate-900/50 transition-colors"
    >
      <td className="p-4">
        <div className="flex items-center space-x-3">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
            user.role === 'ADMIN' ? 'bg-indigo-500' :
            user.role === 'MANAGER' ? 'bg-purple-500' : 'bg-green-500'
          }`}>
            <span className="text-white font-medium">
              {getInitials(user.name)}
            </span>
          </div>
          <div>
            <p className="text-white font-medium">{user.name}</p>
            <p className="text-slate-400 text-sm">{user.email}</p>
          </div>
        </div>
      </td>
      
      <td className="p-4">
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRoleColor(user.role).bg} ${getRoleColor(user.role).text}`}>
          {user.role}
        </span>
      </td>
      
      <td className="p-4">
        {user.manager ? (
          <div>
            <p className="text-white text-sm">{user.manager.name}</p>
            <p className="text-slate-400 text-xs">{user.manager.email}</p>
          </div>
        ) : (
          <span className="text-slate-500 text-sm">No manager</span>
        )}
      </td>
      
      <td className="p-4">
        <div className="flex items-center space-x-2">
          <div className={`w-2 h-2 rounded-full ${user.isActive ? 'bg-green-500' : 'bg-gray-500'}`}></div>
          <span className={`text-sm font-medium ${user.isActive ? 'text-green-400' : 'text-gray-400'}`}>
            {user.isActive ? 'Active' : 'Inactive'}
          </span>
        </div>
      </td>
      
      <td className="p-4">
        <div className="relative">
          <button
            onClick={() => setShowActions(!showActions)}
            className="p-1 text-slate-400 hover:text-white transition-colors"
          >
            <MoreHorizontal className="w-5 h-5" />
          </button>
          
          {showActions && (
            <div className="absolute right-0 mt-1 w-48 bg-slate-800 border border-slate-700 rounded-lg shadow-lg z-10">
              <button
                onClick={() => {
                  onChangeRole(user);
                  setShowActions(false);
                }}
                className="w-full px-4 py-2 text-left text-sm text-slate-300 hover:bg-slate-700 transition-colors flex items-center space-x-2"
              >
                <Edit className="w-4 h-4" />
                <span>Change Role</span>
              </button>
              <button
                onClick={() => {
                  onAssignManager(user);
                  setShowActions(false);
                }}
                className="w-full px-4 py-2 text-left text-sm text-slate-300 hover:bg-slate-700 transition-colors flex items-center space-x-2"
              >
                <Users className="w-4 h-4" />
                <span>Assign Manager</span>
              </button>
              <button
                onClick={() => {
                  onToggleActive(user);
                  setShowActions(false);
                }}
                className="w-full px-4 py-2 text-left text-sm text-slate-300 hover:bg-slate-700 transition-colors flex items-center space-x-2"
              >
                {user.isActive ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                <span>{user.isActive ? 'Deactivate' : 'Activate'}</span>
              </button>
              <button
                onClick={() => {
                  onDelete(user);
                  setShowActions(false);
                }}
                className="w-full px-4 py-2 text-left text-sm text-red-400 hover:bg-slate-700 transition-colors flex items-center space-x-2"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete</span>
              </button>
            </div>
          )}
        </div>
      </td>
    </motion.tr>
  );
};

export const ManageUsers: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showChangeRoleDialog, setShowChangeRoleDialog] = useState(false);
  const [showAssignManagerDialog, setShowAssignManagerDialog] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const queryClient = useQueryClient();

  // Fetch users
  const {
    data: usersData,
    isLoading: isLoadingUsers,
    error: usersError
  } = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const response = await api.get('/users');
      return response.data as { users: User[]; stats: UserStats };
    },
  });

  // Toggle user active status
  const toggleActiveMutation = useMutation({
    mutationFn: async (userId: number) => {
      const response = await api.patch(`/users/${userId}/toggle-active`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('User status updated successfully');
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || 'Failed to update user status';
      toast.error(errorMessage);
    },
  });

  // Delete user
  const deleteUserMutation = useMutation({
    mutationFn: async (userId: number) => {
      const response = await api.delete(`/users/${userId}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('User deleted successfully');
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || 'Failed to delete user';
      toast.error(errorMessage);
    },
  });

  // Filter users
  const filteredUsers = usersData?.users?.filter(user => {
    const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = roleFilter === 'all' || user.role === roleFilter;
    const matchesStatus = statusFilter === 'all' || 
                         (statusFilter === 'active' && user.isActive) ||
                         (statusFilter === 'inactive' && !user.isActive);
    
    return matchesSearch && matchesRole && matchesStatus;
  }) || [];

  const handleToggleActive = (user: User) => {
    if (window.confirm(`Are you sure you want to ${user.isActive ? 'deactivate' : 'activate'} ${user.name}?`)) {
      toggleActiveMutation.mutate(user.id);
    }
  };

  const handleDelete = (user: User) => {
    if (window.confirm(`Are you sure you want to delete ${user.name}? This action cannot be undone.`)) {
      deleteUserMutation.mutate(user.id);
    }
  };

  const handleChangeRole = (user: User) => {
    setSelectedUser(user);
    setShowChangeRoleDialog(true);
  };

  const handleAssignManager = (user: User) => {
    setSelectedUser(user);
    setShowAssignManagerDialog(true);
  };

  if (isLoadingUsers) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  if (usersError) {
    return (
      <div className="text-center py-8">
        <p className="text-red-400">Failed to load users</p>
      </div>
    );
  }

  const stats = usersData?.stats;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Team Members</h1>
          <p className="text-slate-400 mt-1">Manage your organization's users and their roles</p>
        </div>
        <button
          onClick={() => setShowCreateDialog(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Add Member</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Members"
          value={stats?.total || 0}
          icon={Users}
          color="text-blue-600"
          bgColor="bg-blue-500/10"
        />
        <StatCard
          title="Admins"
          value={stats?.admins || 0}
          icon={Shield}
          color="text-indigo-600"
          bgColor="bg-indigo-500/10"
        />
        <StatCard
          title="Managers"
          value={stats?.managers || 0}
          icon={UserCheck}
          color="text-purple-600"
          bgColor="bg-purple-500/10"
        />
        <StatCard
          title="Employees"
          value={stats?.employees || 0}
          icon={Users}
          color="text-green-600"
          bgColor="bg-green-500/10"
        />
      </div>

      {/* Search and Filter */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Roles</option>
            <option value="ADMIN">Admin</option>
            <option value="MANAGER">Manager</option>
            <option value="EMPLOYEE">Employee</option>
          </select>
          
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-800">
                <th className="text-left p-4 text-slate-400 font-medium">User</th>
                <th className="text-left p-4 text-slate-400 font-medium">Role</th>
                <th className="text-left p-4 text-slate-400 font-medium">Manager</th>
                <th className="text-left p-4 text-slate-400 font-medium">Status</th>
                <th className="text-left p-4 text-slate-400 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => (
                <UserRow
                  key={user.id}
                  user={user}
                  onEdit={(user) => setSelectedUser(user)}
                  onDelete={handleDelete}
                  onToggleActive={handleToggleActive}
                  onChangeRole={handleChangeRole}
                  onAssignManager={handleAssignManager}
                />
              ))}
            </tbody>
          </table>
          
          {filteredUsers.length === 0 && (
            <div className="text-center py-8">
              <Users className="w-12 h-12 text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400">No users found</p>
            </div>
          )}
        </div>
      </div>

      {/* Create Member Dialog */}
      <CreateMemberDialog
        isOpen={showCreateDialog}
        onClose={() => setShowCreateDialog(false)}
      />
      
      {/* Change Role Dialog */}
      <ChangeRoleDialog
        isOpen={showChangeRoleDialog}
        onClose={() => {
          setShowChangeRoleDialog(false);
          setSelectedUser(null);
        }}
        user={selectedUser}
      />
      
      {/* Assign Manager Dialog */}
      <AssignManagerDialog
        isOpen={showAssignManagerDialog}
        onClose={() => {
          setShowAssignManagerDialog(false);
          setSelectedUser(null);
        }}
        user={selectedUser}
      />
    </div>
  );
};