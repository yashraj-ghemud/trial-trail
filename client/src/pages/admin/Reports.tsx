import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  FileText, 
  Download, 
  Calendar, 
  Filter, 
  Plus, 
  Settings, 
  Clock, 
  Send, 
  BarChart3,
  TrendingUp,
  Users,
  DollarSign,
  CheckCircle,
  AlertCircle,
  Play,
  Pause,
  Edit,
  Trash2,
  Eye,
  Save,
  X,
  ChevronDown,
  RefreshCw
} from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/axios';
import { toast } from 'sonner';

interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  filters: string[];
  fields: string[];
}

interface ScheduledReport {
  id: number;
  name: string;
  templateId: string;
  filters: any;
  fields: any;
  schedule: any;
  recipients: any;
  format: string;
  isActive: boolean;
  lastRun?: string;
  nextRun?: string;
  createdAt: string;
  updatedAt: string;
}

const ReportBuilder: React.FC<{
  template: ReportTemplate;
  users: any[];
  onClose: () => void;
  onGenerate: (config: any) => void;
}> = ({ template, users, onClose, onGenerate }) => {
  const [config, setConfig] = useState({
    name: template.name,
    filters: {
      dateRange: { from: '', to: '' },
      category: 'all',
      status: 'all',
      users: []
    },
    fields: template.fields,
    format: 'pdf'
  });

  const [showAdvanced, setShowAdvanced] = useState(false);

  const handleGenerate = () => {
    onGenerate({
      templateId: template.id,
      name: config.name,
      filters: config.filters,
      fields: config.fields,
      format: config.format
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-white">{template.name}</h2>
              <p className="text-slate-400 mt-1">{template.description}</p>
            </div>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="space-y-6">
            {/* Report Name */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Report Name
              </label>
              <input
                type="text"
                value={config.name}
                onChange={(e) => setConfig(prev => ({ ...prev, name: e.target.value }))}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Enter report name"
              />
            </div>

            {/* Filters */}
            <div className="bg-slate-800 rounded-lg p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white">Filters</h3>
                <button
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="flex items-center space-x-2 text-indigo-400 hover:text-indigo-300 transition-colors"
                >
                  <Settings className="w-4 h-4" />
                  <span>{showAdvanced ? 'Simple' : 'Advanced'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Date Range */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Date Range
                  </label>
                  <div className="space-y-2">
                    <input
                      type="date"
                      value={config.filters.dateRange.from}
                      onChange={(e) => setConfig(prev => ({
                        ...prev,
                        filters: {
                          ...prev.filters,
                          dateRange: { ...prev.filters.dateRange, from: e.target.value }
                        }
                      }))}
                      className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="From date"
                    />
                    <input
                      type="date"
                      value={config.filters.dateRange.to}
                      onChange={(e) => setConfig(prev => ({
                        ...prev,
                        filters: {
                          ...prev.filters,
                          dateRange: { ...prev.filters.dateRange, to: e.target.value }
                        }
                      }))}
                      className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="To date"
                    />
                  </div>
                </div>

                {/* Category Filter */}
                {template.filters.includes('category') && (
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      Category
                    </label>
                    <select
                      value={config.filters.category}
                      onChange={(e) => setConfig(prev => ({
                        ...prev,
                        filters: { ...prev.filters, category: e.target.value }
                      }))}
                      className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="all">All Categories</option>
                      <option value="Travel">Travel</option>
                      <option value="Meals">Meals</option>
                      <option value="Accommodation">Accommodation</option>
                      <option value="Office">Office</option>
                      <option value="Software">Software</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                )}

                {/* Status Filter */}
                {template.filters.includes('status') && (
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      Status
                    </label>
                    <select
                      value={config.filters.status}
                      onChange={(e) => setConfig(prev => ({
                        ...prev,
                        filters: { ...prev.filters, status: e.target.value }
                      }))}
                      className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="all">All Status</option>
                      <option value="PENDING">Pending</option>
                      <option value="IN_REVIEW">In Review</option>
                      <option value="APPROVED">Approved</option>
                      <option value="REJECTED">Rejected</option>
                    </select>
                  </div>
                )}

                {/* Users Filter */}
                {template.filters.includes('users') && (
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      Users
                    </label>
                    <select
                      multiple
                      value={config.filters.users}
                      onChange={(e) => setConfig(prev => ({
                        ...prev,
                        filters: {
                          ...prev.filters,
                          users: Array.from(e.target.selectedOptions, option => parseInt(option.value))
                        }
                      }))}
                      className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      {users.map(user => (
                        <option key={user.id} value={user.id}>
                          {user.name} ({user.role})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Advanced Filters */}
              {showAdvanced && (
                <div className="mt-4 pt-4 border-t border-slate-600">
                  <p className="text-slate-400 text-sm mb-2">Additional filters coming soon...</p>
                </div>
              )}
            </div>

            {/* Export Format */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Export Format
              </label>
              <div className="grid grid-cols-3 gap-3">
                {['pdf', 'excel', 'csv'].map(format => (
                  <button
                    key={format}
                    onClick={() => setConfig(prev => ({ ...prev, format }))}
                    className={`px-4 py-2 rounded-lg border-2 transition-colors ${
                      config.format === format
                        ? 'border-indigo-500 bg-indigo-500/20 text-indigo-400'
                        : 'border-slate-600 bg-slate-700 text-slate-400 hover:border-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {format.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex space-x-3 pt-4">
              <button
                onClick={onClose}
                className="flex-1 px-4 py-3 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleGenerate}
                className="flex-1 flex items-center justify-center space-x-2 px-4 py-3 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white rounded-lg hover:from-indigo-700 hover:to-indigo-800 transition-all duration-200"
              >
                <Download className="w-5 h-5" />
                <span>Generate Report</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const ScheduledReportCard: React.FC<{
  report: ScheduledReport;
  onToggle: (id: number) => void;
  onEdit: (report: ScheduledReport) => void;
  onDelete: (id: number) => void;
}> = ({ report, onToggle, onEdit, onDelete }) => {
  const getFrequencyDisplay = () => {
    if (report.schedule?.frequency) {
      return `${report.schedule.frequency.charAt(0).toUpperCase() + report.schedule.frequency.slice(1)}`;
    }
    return 'Custom';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-slate-900 border border-slate-800 rounded-xl p-6"
    >
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-white">{report.name}</h3>
          <p className="text-slate-400 text-sm">{report.templateId} Report</p>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
            report.isActive 
              ? 'bg-green-500/20 text-green-400' 
              : 'bg-slate-500/20 text-slate-400'
          }`}>
            {report.isActive ? 'Active' : 'Inactive'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <div>
          <p className="text-slate-400 text-sm">Frequency</p>
          <p className="text-white font-medium">{getFrequencyDisplay()}</p>
        </div>
        <div>
          <p className="text-slate-400 text-sm">Format</p>
          <p className="text-white font-medium uppercase">{report.format}</p>
        </div>
        <div>
          <p className="text-slate-400 text-sm">Last Run</p>
          <p className="text-white font-medium">
            {report.lastRun ? new Date(report.lastRun).toLocaleDateString() : 'Never'}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="text-xs text-slate-400">
          Created {new Date(report.createdAt).toLocaleDateString()}
        </div>
        
        <div className="flex items-center space-x-2">
          <button
            onClick={() => onToggle(report.id)}
            className={`flex items-center space-x-1 px-3 py-1 rounded text-sm transition-colors ${
              report.isActive 
                ? 'bg-yellow-600 text-white hover:bg-yellow-700' 
                : 'bg-green-600 text-white hover:bg-green-700'
            }`}
          >
            {report.isActive ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{report.isActive ? 'Pause' : 'Start'}</span>
          </button>
          
          <button
            onClick={() => onEdit(report)}
            className="flex items-center space-x-1 px-3 py-1 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700 transition-colors"
          >
            <Edit className="w-3 h-3" />
            <span>Edit</span>
          </button>
          
          <button
            onClick={() => onDelete(report.id)}
            className="flex items-center space-x-1 px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700 transition-colors"
          >
            <Trash2 className="w-3 h-3" />
            <span>Delete</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export const Reports: React.FC = () => {
  const [selectedTemplate, setSelectedTemplate] = useState<ReportTemplate | null>(null);
  const [showBuilder, setShowBuilder] = useState(false);

  const queryClient = useQueryClient();

  // Fetch report templates
  const {
    data: templatesData,
    isLoading: isLoadingTemplates
  } = useQuery({
    queryKey: ['report-templates'],
    queryFn: async () => {
      const response = await api.get('/reports/templates');
      return response.data;
    },
  });

  // Fetch scheduled reports
  const {
    data: scheduledData,
    isLoading: isLoadingScheduled,
    refetch: refetchScheduled
  } = useQuery({
    queryKey: ['scheduled-reports'],
    queryFn: async () => {
      const response = await api.get('/reports/scheduled');
      return response.data;
    },
  });

  // Generate report mutation
  const generateReportMutation = useMutation({
    mutationFn: async (config: any) => {
      const response = await api.post('/reports/generate', config);
      return response.data;
    },
    onSuccess: (data, variables) => {
      // Create download link
      const blob = new Blob([data], { type: 'application/octet-stream' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${variables.name}.${variables.format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast.success('Report generated and downloaded successfully');
      setShowBuilder(false);
      setSelectedTemplate(null);
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || 'Failed to generate report';
      toast.error(errorMessage);
    },
  });

  const templates = templatesData?.templates || [];
  const scheduledReports = scheduledData?.scheduledReports || [];

  const handleGenerateReport = (config: any) => {
    generateReportMutation.mutate(config);
  };

  const getCategoryIcon = (templateId: string) => {
    const icons = {
      'expense-summary': <BarChart3 className="w-6 h-6 text-blue-500" />,
      'user-expenses': <Users className="w-6 h-6 text-green-500" />,
      'tax-report': <DollarSign className="w-6 h-6 text-purple-500" />,
      'approval-efficiency': <TrendingUp className="w-6 h-6 text-orange-500" />,
      'financial-statement': <FileText className="w-6 h-6 text-indigo-500" />
    };
    return icons[templateId] || <FileText className="w-6 h-6 text-slate-500" />;
  };

  if (isLoadingTemplates || isLoadingScheduled) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Reports</h1>
          <p className="text-slate-400 mt-1">Generate and manage custom reports</p>
        </div>
        
        <button
          onClick={() => refetchScheduled()}
          className="flex items-center space-x-2 px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Report Templates */}
      <div>
        <h2 className="text-xl font-semibold text-white mb-4">Report Templates</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {templates.map((template) => (
            <motion.div
              key={template.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              whileHover={{ scale: 1.05 }}
              onClick={() => {
                setSelectedTemplate(template);
                setShowBuilder(true);
              }}
              className="bg-slate-900 border border-slate-800 rounded-xl p-6 cursor-pointer hover:border-slate-700 transition-all duration-200"
            >
              <div className="flex items-center space-x-3 mb-3">
                {getCategoryIcon(template.id)}
                <div>
                  <h3 className="text-lg font-semibold text-white">{template.name}</h3>
                  <p className="text-xs text-slate-400 uppercase">{template.category}</p>
                </div>
              </div>
              <p className="text-slate-300 text-sm mb-4">{template.description}</p>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">
                  {template.fields.length} fields available
                </span>
                <button className="flex items-center space-x-1 px-3 py-1 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700 transition-colors">
                  <Plus className="w-3 h-3" />
                  <span>Generate</span>
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Scheduled Reports */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-white">Scheduled Reports</h2>
          <button className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors">
            <Plus className="w-4 h-4" />
            <span>Schedule Report</span>
          </button>
        </div>

        {scheduledReports.length === 0 ? (
          <div className="text-center py-12">
            <Clock className="w-16 h-16 text-slate-500 mx-auto mb-4" />
            <p className="text-slate-400">No scheduled reports</p>
            <p className="text-slate-500 text-sm mt-2">Create automated reports to save time</p>
          </div>
        ) : (
          <div className="space-y-4">
            {scheduledReports.map((report) => (
              <ScheduledReportCard
                key={report.id}
                report={report}
                onToggle={(id) => {
                  // Toggle scheduled report
                  console.log('Toggle report:', id);
                }}
                onEdit={(report) => {
                  // Edit scheduled report
                  console.log('Edit report:', report);
                }}
                onDelete={(id) => {
                  if (window.confirm('Are you sure you want to delete this scheduled report?')) {
                    console.log('Delete report:', id);
                  }
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Report Builder Modal */}
      {showBuilder && selectedTemplate && (
        <ReportBuilder
          template={selectedTemplate}
          users={[]} // Pass users from API
          onClose={() => {
            setShowBuilder(false);
            setSelectedTemplate(null);
          }}
          onGenerate={handleGenerateReport}
        />
      )}
    </div>
  );
};