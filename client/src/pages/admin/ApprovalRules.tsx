import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Play, 
  Pause, 
  Settings, 
  Users, 
  ArrowRight, 
  CheckCircle, 
  XCircle, 
  Clock, 
  AlertCircle,
  BarChart3,
  Target,
  GitBranch,
  Eye,
  Save,
  X,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/axios';
import { toast } from 'sonner';

interface ApprovalRule {
  id: number;
  name: string;
  description: string;
  ruleType: 'SEQUENTIAL' | 'CONDITIONAL' | 'HYBRID';
  percentageThreshold?: number;
  specificApproverId?: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  steps: Array<{
    id: number;
    stepOrder: number;
    approverId?: number;
    approver?: {
      id: number;
      name: string;
      email: string;
      role: string;
    };
    isManagerStep: boolean;
    description: string;
  }>;
}

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
}

interface RuleFormData {
  name: string;
  description: string;
  ruleType: 'SEQUENTIAL' | 'CONDITIONAL' | 'HYBRID';
  percentageThreshold?: number;
  specificApproverId?: number;
  steps: Array<{
    stepOrder: number;
    approverId?: number;
    isManagerStep: boolean;
    description: string;
  }>;
}

const RuleCard: React.FC<{
  rule: ApprovalRule;
  onEdit: (rule: ApprovalRule) => void;
  onDelete: (rule: ApprovalRule) => void;
  onToggle: (rule: ApprovalRule) => void;
  onTest: (rule: ApprovalRule) => void;
}> = ({ rule, onEdit, onDelete, onToggle, onTest }) => {
  const getRuleIcon = () => {
    switch (rule.ruleType) {
      case 'SEQUENTIAL':
        return <ArrowRight className="w-5 h-5 text-blue-500" />;
      case 'CONDITIONAL':
        return <BarChart3 className="w-5 h-5 text-purple-500" />;
      case 'HYBRID':
        return <GitBranch className="w-5 h-5 text-green-500" />;
      default:
        return <Settings className="w-5 h-5 text-slate-500" />;
    }
  };

  const getRuleTypeDescription = () => {
    switch (rule.ruleType) {
      case 'SEQUENTIAL':
        return 'All steps must be approved in order';
      case 'CONDITIONAL':
        return `Approval based on ${rule.percentageThreshold}% threshold or specific approver`;
      case 'HYBRID':
        return `Combination: ${rule.percentageThreshold}% OR specific approver`;
      default:
        return 'Unknown rule type';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-slate-900 border border-slate-800 rounded-xl p-6"
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          {getRuleIcon()}
          <div>
            <h3 className="text-lg font-semibold text-white">{rule.name}</h3>
            <p className="text-slate-400 text-sm">{rule.description}</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
            rule.isActive 
              ? 'bg-green-500/20 text-green-400' 
              : 'bg-slate-500/20 text-slate-400'
          }`}>
            {rule.isActive ? 'Active' : 'Inactive'}
          </span>
        </div>
      </div>

      {/* Rule Details */}
      <div className="mb-4 p-4 bg-slate-800 rounded-lg">
        <p className="text-slate-300 text-sm mb-2">{getRuleTypeDescription()}</p>
        {rule.steps.length > 0 && (
          <div className="flex items-center space-x-2 text-sm text-slate-400">
            <Users className="w-4 h-4" />
            <span>{rule.steps.length} approval step{rule.steps.length > 1 ? 's' : ''}</span>
          </div>
        )}
      </div>

      {/* Approval Steps */}
      {rule.steps.length > 0 && (
        <div className="mb-4">
          <h4 className="text-sm font-medium text-slate-300 mb-2">Approval Flow:</h4>
          <div className="space-y-2">
            {rule.steps.map((step, index) => (
              <div key={step.id} className="flex items-center space-x-3 p-2 bg-slate-800 rounded">
                <div className="w-6 h-6 bg-indigo-500 rounded-full flex items-center justify-center text-xs text-white font-medium">
                  {step.stepOrder}
                </div>
                <div className="flex-1">
                  <p className="text-white text-sm">
                    {step.isManagerStep ? 'Employee Manager' : step.approver?.name}
                  </p>
                  {step.description && (
                    <p className="text-slate-400 text-xs">{step.description}</p>
                  )}
                </div>
                {index < rule.steps.length - 1 && (
                  <ArrowRight className="w-4 h-4 text-slate-500" />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between pt-4 border-t border-slate-700">
        <div className="text-xs text-slate-400">
          Created {new Date(rule.createdAt).toLocaleDateString()}
        </div>
        
        <div className="flex items-center space-x-2">
          <button
            onClick={() => onTest(rule)}
            className="flex items-center space-x-1 px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
          >
            <Play className="w-3 h-3" />
            <span className="text-sm">Test</span>
          </button>
          
          <button
            onClick={() => onEdit(rule)}
            className="flex items-center space-x-1 px-3 py-1 bg-indigo-600 text-white rounded hover:bg-indigo-700 transition-colors"
          >
            <Edit className="w-3 h-3" />
            <span className="text-sm">Edit</span>
          </button>
          
          <button
            onClick={() => onToggle(rule)}
            className={`flex items-center space-x-1 px-3 py-1 rounded transition-colors ${
              rule.isActive 
                ? 'bg-yellow-600 text-white hover:bg-yellow-700' 
                : 'bg-green-600 text-white hover:bg-green-700'
            }`}
          >
            {rule.isActive ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span className="text-sm">{rule.isActive ? 'Deactivate' : 'Activate'}</span>
          </button>
          
          <button
            onClick={() => onDelete(rule)}
            className="flex items-center space-x-1 px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
          >
            <Trash2 className="w-3 h-3" />
            <span className="text-sm">Delete</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
};

const StepBuilder: React.FC<{
  steps: RuleFormData['steps'];
  users: User[];
  onChange: (steps: RuleFormData['steps']) => void;
}> = ({ steps, users, onChange }) => {
  const addStep = () => {
    const newStep = {
      stepOrder: steps.length + 1,
      isManagerStep: false,
      description: '',
      approverId: users[0]?.id
    };
    onChange([...steps, newStep]);
  };

  const removeStep = (index: number) => {
    const newSteps = steps.filter((_, i) => i !== index);
    // Reorder steps
    const reorderedSteps = newSteps.map((step, i) => ({
      ...step,
      stepOrder: i + 1
    }));
    onChange(reorderedSteps);
  };

  const updateStep = (index: number, field: string, value: any) => {
    const newSteps = [...steps];
    newSteps[index] = { ...newSteps[index], [field]: value };
    onChange(newSteps);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-lg font-semibold text-white">Approval Steps</h4>
        <button
          type="button"
          onClick={addStep}
          className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Add Step</span>
        </button>
      </div>

      {steps.length === 0 ? (
        <div className="text-center py-8 bg-slate-800 rounded-lg border-2 border-dashed border-slate-600">
          <AlertCircle className="w-12 h-12 text-slate-500 mx-auto mb-4" />
          <p className="text-slate-400">No approval steps added</p>
          <p className="text-slate-500 text-sm mt-2">Add steps to define the approval workflow</p>
        </div>
      ) : (
        <div className="space-y-3">
          {steps.map((step, index) => (
            <div key={index} className="bg-slate-800 rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-indigo-500 rounded-full flex items-center justify-center text-white font-medium">
                    {step.stepOrder}
                  </div>
                  <h5 className="text-white font-medium">Step {step.stepOrder}</h5>
                </div>
                
                {steps.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeStep(index)}
                    className="text-red-400 hover:text-red-300 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Approver Type
                  </label>
                  <select
                    value={step.isManagerStep ? 'manager' : 'user'}
                    onChange={(e) => updateStep(index, 'isManagerStep', e.target.value === 'manager')}
                    className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="user">Specific User</option>
                    <option value="manager">Employee Manager</option>
                  </select>
                </div>

                {!step.isManagerStep && (
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      Approver
                    </label>
                    <select
                      value={step.approverId || ''}
                      onChange={(e) => updateStep(index, 'approverId', parseInt(e.target.value))}
                      className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="">Select approver</option>
                      {users.map(user => (
                        <option key={user.id} value={user.id}>
                          {user.name} ({user.role})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Description (Optional)
                  </label>
                  <input
                    type="text"
                    value={step.description}
                    onChange={(e) => updateStep(index, 'description', e.target.value)}
                    placeholder="Describe this approval step"
                    className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const ApprovalRules: React.FC = () => {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingRule, setEditingRule] = useState<ApprovalRule | null>(null);
  const [showTestModal, setShowTestModal] = useState(false);
  const [testingRule, setTestingRule] = useState<ApprovalRule | null>(null);

  const queryClient = useQueryClient();

  // Fetch approval rules
  const {
    data: rulesData,
    isLoading: isLoadingRules,
    error: rulesError,
    refetch: refetchRules
  } = useQuery({
    queryKey: ['approval-rules'],
    queryFn: async () => {
      const response = await api.get('/approval-rules');
      return response.data;
    },
  });

  // Fetch users for dropdowns
  const {
    data: usersData
  } = useQuery({
    queryKey: ['users-for-rules'],
    queryFn: async () => {
      const response = await api.get('/users');
      return response.data.users;
    },
  });

  // Create rule mutation
  const createRuleMutation = useMutation({
    mutationFn: async (ruleData: RuleFormData) => {
      const response = await api.post('/approval-rules', ruleData);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approval-rules'] });
      setShowCreateModal(false);
      toast.success('Approval rule created successfully');
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || 'Failed to create approval rule';
      toast.error(errorMessage);
    },
  });

  // Update rule mutation
  const updateRuleMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: RuleFormData }) => {
      const response = await api.put(`/approval-rules/${id}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approval-rules'] });
      setEditingRule(null);
      toast.success('Approval rule updated successfully');
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || 'Failed to update approval rule';
      toast.error(errorMessage);
    },
  });

  // Delete rule mutation
  const deleteRuleMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await api.delete(`/approval-rules/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approval-rules'] });
      toast.success('Approval rule deleted successfully');
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || 'Failed to delete approval rule';
      toast.error(errorMessage);
    },
  });

  // Toggle rule mutation
  const toggleRuleMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await api.patch(`/approval-rules/${id}/toggle`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approval-rules'] });
      toast.success('Rule activation toggled successfully');
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || 'Failed to toggle rule activation';
      toast.error(errorMessage);
    },
  });

  // Test rule mutation
  const testRuleMutation = useMutation({
    mutationFn: async ({ id, testData }: { id: number; testData: any }) => {
      const response = await api.post(`/approval-rules/${id}/test`, testData);
      return response.data;
    },
    onSuccess: (data) => {
      toast.success('Rule test completed');
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || 'Failed to test approval rule';
      toast.error(errorMessage);
    },
  });

  const rules = rulesData?.rules || [];
  const users = usersData || [];

  const handleCreateRule = (ruleData: RuleFormData) => {
    createRuleMutation.mutate(ruleData);
  };

  const handleUpdateRule = (ruleData: RuleFormData) => {
    if (editingRule) {
      updateRuleMutation.mutate({ id: editingRule.id, data: ruleData });
    }
  };

  const handleDeleteRule = (rule: ApprovalRule) => {
    if (window.confirm(`Are you sure you want to delete the rule "${rule.name}"?`)) {
      deleteRuleMutation.mutate(rule.id);
    }
  };

  const handleToggleRule = (rule: ApprovalRule) => {
    const action = rule.isActive ? 'deactivate' : 'activate';
    if (window.confirm(`Are you sure you want to ${action} the rule "${rule.name}"?`)) {
      toggleRuleMutation.mutate(rule.id);
    }
  };

  const handleTestRule = (rule: ApprovalRule) => {
    setTestingRule(rule);
    setShowTestModal(true);
  };

  if (isLoadingRules) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  if (rulesError) {
    return (
      <div className="text-center py-8">
        <p className="text-red-400">Failed to load approval rules</p>
        <button
          onClick={() => refetchRules()}
          className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Approval Rules</h1>
          <p className="text-slate-400 mt-1">Configure and manage approval workflows</p>
        </div>
        
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Create Rule</span>
        </button>
      </div>

      {/* Rules List */}
      <div className="space-y-4">
        {rules.length === 0 ? (
          <div className="text-center py-12">
            <Settings className="w-16 h-16 text-slate-500 mx-auto mb-4" />
            <p className="text-slate-400">No approval rules configured</p>
            <p className="text-slate-500 text-sm mt-2">Create your first approval rule to get started</p>
          </div>
        ) : (
          rules.map((rule) => (
            <RuleCard
              key={rule.id}
              rule={rule}
              onEdit={setEditingRule}
              onDelete={handleDeleteRule}
              onToggle={handleToggleRule}
              onTest={handleTestRule}
            />
          ))
        )}
      </div>

      {/* Create/Edit Modal */}
      {(showCreateModal || editingRule) && (
        <RuleFormModal
          rule={editingRule}
          users={users}
          onClose={() => {
            setShowCreateModal(false);
            setEditingRule(null);
          }}
          onSubmit={editingRule ? handleUpdateRule : handleCreateRule}
          isLoading={createRuleMutation.isPending || updateRuleMutation.isPending}
        />
      )}

      {/* Test Modal */}
      {showTestModal && testingRule && (
        <TestRuleModal
          rule={testingRule}
          users={users}
          onClose={() => {
            setShowTestModal(false);
            setTestingRule(null);
          }}
        />
      )}
    </div>
  );
};

// Rule Form Modal Component
const RuleFormModal: React.FC<{
  rule?: ApprovalRule | null;
  users: User[];
  onClose: () => void;
  onSubmit: (data: RuleFormData) => void;
  isLoading: boolean;
}> = ({ rule, users, onClose, onSubmit, isLoading }) => {
  const [formData, setFormData] = useState<RuleFormData>({
    name: rule?.name || '',
    description: rule?.description || '',
    ruleType: rule?.ruleType || 'SEQUENTIAL',
    percentageThreshold: rule?.percentageThreshold,
    specificApproverId: rule?.specificApproverId,
    steps: rule?.steps || []
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (!formData.name.trim()) {
      toast.error('Rule name is required');
      return;
    }

    if (formData.steps.length === 0) {
      toast.error('At least one approval step is required');
      return;
    }

    // Validate steps
    for (const step of formData.steps) {
      if (!step.isManagerStep && !step.approverId) {
        toast.error('All non-manager steps must have an approver assigned');
        return;
      }
    }

    // Validate rule type specific requirements
    if (formData.ruleType === 'CONDITIONAL' && !formData.percentageThreshold && !formData.specificApproverId) {
      toast.error('Conditional rules must have either a percentage threshold or specific approver');
      return;
    }

    onSubmit(formData);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white">
              {rule ? 'Edit Approval Rule' : 'Create Approval Rule'}
            </h2>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Rule Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="Enter rule name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Rule Type *
                </label>
                <select
                  value={formData.ruleType}
                  onChange={(e) => setFormData(prev => ({ ...prev, ruleType: e.target.value as any }))}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="SEQUENTIAL">Sequential</option>
                  <option value="CONDITIONAL">Conditional</option>
                  <option value="HYBRID">Hybrid</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                rows={3}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                placeholder="Describe this approval rule"
              />
            </div>

            {/* Rule Type Specific Settings */}
            {(formData.ruleType === 'CONDITIONAL' || formData.ruleType === 'HYBRID') && (
              <div className="bg-slate-800 rounded-lg p-4">
                <h4 className="text-white font-medium mb-4">Conditional Settings</h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      Percentage Threshold
                    </label>
                    <input
                      type="number"
                      value={formData.percentageThreshold || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, percentageThreshold: e.target.value ? parseInt(e.target.value) : undefined }))}
                      min="1"
                      max="100"
                      className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="e.g., 50 for 50%"
                    />
                    <p className="text-xs text-slate-400 mt-1">Percentage of approvers required</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      Specific Approver
                    </label>
                    <select
                      value={formData.specificApproverId || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, specificApproverId: e.target.value ? parseInt(e.target.value) : undefined }))}
                      className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="">Select specific approver</option>
                      {users.map(user => (
                        <option key={user.id} value={user.id}>
                          {user.name} ({user.role})
                        </option>
                      ))}
                    </select>
                    <p className="text-xs text-slate-400 mt-1">This approver can approve regardless of percentage</p>
                  </div>
                </div>

                {formData.ruleType === 'HYBRID' && (
                  <p className="text-sm text-slate-300 mt-2">
                    <strong>Hybrid Rule:</strong> Approval will be granted if either the percentage threshold is met OR the specific approver approves.
                  </p>
                )}
              </div>
            )}

            {/* Approval Steps */}
            <StepBuilder
              steps={formData.steps}
              users={users}
              onChange={(steps) => setFormData(prev => ({ ...prev, steps }))}
            />

            {/* Actions */}
            <div className="flex space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-3 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 flex items-center justify-center space-x-2 px-4 py-3 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white rounded-lg hover:from-indigo-700 hover:to-indigo-800 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>{rule ? 'Updating...' : 'Creating...'}</span>
                  </>
                ) : (
                  <>
                    <Save className="w-5 h-5" />
                    <span>{rule ? 'Update Rule' : 'Create Rule'}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

// Test Rule Modal Component
const TestRuleModal: React.FC<{
  rule: ApprovalRule;
  users: User[];
  onClose: () => void;
}> = ({ rule, users, onClose }) => {
  const [testData, setTestData] = useState({
    testAmount: 100,
    testCategory: 'Travel',
    testUserId: users[0]?.id
  });
  const [testResult, setTestResult] = useState<any>(null);
  const [isTesting, setIsTesting] = useState(false);

  const handleTest = async () => {
    setIsTesting(true);
    try {
      const response = await api.post(`/approval-rules/${rule.id}/test`, testData);
      setTestResult(response.data.testResult);
    } catch (error) {
      console.error('Test error:', error);
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white">Test Approval Rule</h2>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="mb-6 p-4 bg-slate-800 rounded-lg">
            <h3 className="text-white font-medium mb-2">{rule.name}</h3>
            <p className="text-slate-400 text-sm">{rule.description}</p>
          </div>

          <div className="space-y-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Test Amount
              </label>
              <input
                type="number"
                value={testData.testAmount}
                onChange={(e) => setTestData(prev => ({ ...prev, testAmount: parseFloat(e.target.value) }))}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Test Category
              </label>
              <select
                value={testData.testCategory}
                onChange={(e) => setTestData(prev => ({ ...prev, testCategory: e.target.value }))}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="Travel">Travel</option>
                <option value="Meals">Meals</option>
                <option value="Accommodation">Accommodation</option>
                <option value="Office">Office</option>
                <option value="Software">Software</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Test User
              </label>
              <select
                value={testData.testUserId}
                onChange={(e) => setTestData(prev => ({ ...prev, testUserId: parseInt(e.target.value) }))}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {users.map(user => (
                  <option key={user.id} value={user.id}>
                    {user.name} ({user.role})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            onClick={handleTest}
            disabled={isTesting}
            className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isTesting ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                <span>Testing...</span>
              </>
            ) : (
              <>
                <Play className="w-5 h-5" />
                <span>Run Test</span>
              </>
            )}
          </button>

          {testResult && (
            <div className="mt-6 p-4 bg-slate-800 rounded-lg">
              <h4 className="text-white font-medium mb-4">Test Results</h4>
              
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-slate-400">Total Steps:</span>
                  <span className="text-white">{testResult.totalSteps}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-slate-400">Auto Approved:</span>
                  <span className={`font-medium ${testResult.wouldBeAutoApproved ? 'text-green-400' : 'text-yellow-400'}`}>
                    {testResult.wouldBeAutoApproved ? 'Yes' : 'No'}
                  </span>
                </div>

                {testResult.firstApprover && (
                  <div>
                    <span className="text-slate-400">First Approver:</span>
                    <div className="text-white mt-1">
                      <p className="font-medium">{testResult.firstApprover.name}</p>
                      <p className="text-sm text-slate-400">{testResult.firstApprover.email}</p>
                      <p className="text-xs text-slate-500">
                        {testResult.firstApprover.isManagerStep ? 'Employee Manager' : testResult.firstApprover.role}
                      </p>
                    </div>
                  </div>
                )}

                {testResult.steps.length > 0 && (
                  <div>
                    <span className="text-slate-400">Approval Flow:</span>
                    <div className="mt-2 space-y-2">
                      {testResult.steps.map((step: any, index: number) => (
                        <div key={index} className="flex items-center space-x-3 p-2 bg-slate-700 rounded">
                          <div className="w-6 h-6 bg-indigo-500 rounded-full flex items-center justify-center text-xs text-white font-medium">
                            {step.stepOrder}
                          </div>
                          <div className="flex-1">
                            <p className="text-white text-sm">{step.approver.name}</p>
                            <p className="text-slate-400 text-xs">{step.status}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};