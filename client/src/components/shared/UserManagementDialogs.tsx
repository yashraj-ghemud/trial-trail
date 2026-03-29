import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/axios';
import { toast } from 'sonner';

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  manager?: {
    id: number;
    name: string;
    email: string;
  };
  _count?: {
    employees: number;
  };
}

interface ChangeRoleDialogProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
}

interface AssignManagerDialogProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
}

// Change Role Dialog
export const ChangeRoleDialog: React.FC<ChangeRoleDialogProps> = ({ isOpen, onClose, user }) => {
  const [role, setRole] = useState(user?.role || 'EMPLOYEE');
  const queryClient = useQueryClient();

  const changeRoleMutation = useMutation({
    mutationFn: async (newRole: string) => {
      const response = await api.patch(`/users/${user?.id}/role`, { role: newRole });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('User role updated successfully');
      handleClose();
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || 'Failed to update role';
      toast.error(errorMessage);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (role !== user?.role) {
      changeRoleMutation.mutate(role);
    }
  };

  const handleClose = () => {
    setRole(user?.role || 'EMPLOYEE');
    onClose();
  };

  if (!isOpen || !user) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-800">
          <h2 className="text-xl font-bold text-white">Change Role</h2>
          <button
            onClick={handleClose}
            className="text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6">
          <div className="mb-6">
            <p className="text-slate-300 mb-4">
              Change role for <span className="font-semibold text-white">{user.name}</span>
            </p>
            <p className="text-sm text-slate-400">Current role: <span className="font-medium">{user.role}</span></p>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-slate-300 mb-2">
              New Role
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="EMPLOYEE">Employee</option>
              <option value="MANAGER">Manager</option>
              <option value="ADMIN">Admin</option>
            </select>
          </div>

          {/* Warning for role changes */}
          {role !== user.role && (
            <div className="mb-6 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
              <p className="text-sm text-yellow-400">
                ⚠️ Changing user role will affect their permissions and access to different features.
              </p>
            </div>
          )}

          <div className="flex space-x-3">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={changeRoleMutation.isPending || role === user.role}
              className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {changeRoleMutation.isPending ? 'Updating...' : 'Update Role'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Assign Manager Dialog
export const AssignManagerDialog: React.FC<AssignManagerDialogProps> = ({ isOpen, onClose, user }) => {
  const [managerId, setManagerId] = useState(user?.manager?.id?.toString() || '');
  const queryClient = useQueryClient();

  // Fetch available managers
  const { data: managersData, isLoading: isLoadingManagers } = useQuery({
    queryKey: ['available-managers'],
    queryFn: async () => {
      const response = await api.get('/users');
      const users = response.data.users as User[];
      return users.filter(u =>
        u.role === 'MANAGER' &&
        u.isActive &&
        u.id !== user?.id // Exclude the user themselves
      );
    },
    enabled: isOpen && !!user,
  });

  const assignManagerMutation = useMutation({
    mutationFn: async (newManagerId: string) => {
      const response = await api.patch(`/users/${user?.id}/manager`, {
        managerId: newManagerId || null
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('Manager assigned successfully');
      handleClose();
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || 'Failed to assign manager';
      toast.error(errorMessage);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    assignManagerMutation.mutate(managerId);
  };

  const handleClose = () => {
    setManagerId(user?.manager?.id?.toString() || '');
    onClose();
  };

  if (!isOpen || !user) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-800">
          <h2 className="text-xl font-bold text-white">Assign Manager</h2>
          <button
            onClick={handleClose}
            className="text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6">
          <div className="mb-6">
            <p className="text-slate-300 mb-2">
              Assign manager for <span className="font-semibold text-white">{user.name}</span>
            </p>
            {user.manager && (
              <p className="text-sm text-slate-400">
                Current manager: <span className="font-medium">{user.manager.name}</span>
              </p>
            )}
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Select Manager
            </label>
            {isLoadingManagers ? (
              <div className="flex items-center justify-center py-4">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-500"></div>
              </div>
            ) : (
              <select
                value={managerId}
                onChange={(e) => setManagerId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">No manager</option>
                {managersData?.map((manager) => (
                  <option key={manager.id} value={manager.id}>
                    {manager.name} ({manager.email})
                    {manager._count?.employees > 0 && ` - ${manager._count.employees} reports`}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Manager info */}
          {managerId && managersData && (
            <div className="mb-6 p-4 bg-indigo-500/10 border border-indigo-500/30 rounded-lg">
              {(() => {
                const selectedManager = managersData.find(m => m.id.toString() === managerId);
                return selectedManager ? (
                  <div>
                    <p className="text-sm font-medium text-indigo-400">Selected Manager:</p>
                    <p className="text-white">{selectedManager.name}</p>
                    <p className="text-sm text-slate-400">{selectedManager.email}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      Currently managing {selectedManager._count?.employees || 0} employees
                    </p>
                  </div>
                ) : null;
              })()}
            </div>
          )}

          <div className="flex space-x-3">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={assignManagerMutation.isPending}
              className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {assignManagerMutation.isPending ? 'Assigning...' : 'Assign Manager'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};