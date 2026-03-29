import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  Eye, 
  Calendar,
  DollarSign,
  User,
  Filter,
  Search
} from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/axios';
import { formatCurrency, formatDate, timeAgo, getCategoryInfo, getStatusColor } from '../../lib/utils';
import { toast } from 'sonner';

interface ApprovalQueueItem {
  id: number;
  expense: {
    id: number;
    title: string;
    amount: number;
    currency: string;
    category: string;
    date: string;
    submittedBy: {
      id: number;
      name: string;
      email: string;
    };
  };
  stepOrder: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'WAITING';
  createdAt: string;
}

interface ApprovalStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  waiting: number;
}

// Approval Card Component
const ApprovalCard: React.FC<{
  item: ApprovalQueueItem;
  onApprove: (id: number) => void;
  onReject: (id: number) => void;
  onView: (id: number) => void;
}> = ({ item, onApprove, onReject, onView }) => {
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  const categoryInfo = getCategoryInfo(item.expense.category);
  const statusInfo = getStatusColor(item.status);

  const handleApprove = () => {
    if (window.confirm(`Approve expense: ${item.expense.title}?`)) {
      onApprove(item.id);
    }
  };

  const handleReject = () => {
    if (!rejectReason.trim()) {
      toast.error('Please provide a reason for rejection');
      return;
    }
    onReject(item.id, rejectReason);
    setShowRejectDialog(false);
    setRejectReason('');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="bg-slate-900 border border-slate-800 rounded-xl p-6 hover:border-slate-700 transition-all duration-200"
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-2">
            <span className="text-2xl">{categoryInfo.icon}</span>
            <h3 className="text-lg font-semibold text-white">{item.expense.title}</h3>
          </div>
          <div className="flex items-center space-x-4 text-sm text-slate-400">
            <span className="flex items-center space-x-1">
              <User className="w-4 h-4" />
              <span>{item.expense.submittedBy.name}</span>
            </span>
            <span className="flex items-center space-x-1">
              <Calendar className="w-4 h-4" />
              <span>{formatDate(item.expense.date)}</span>
            </span>
            <span className="flex items-center space-x-1">
              <Clock className="w-4 h-4" />
              <span>{timeAgo(item.createdAt)}</span>
            </span>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusInfo.bg} ${statusInfo.text}`}>
            {item.status}
          </span>
        </div>
      </div>

      {/* Amount */}
      <div className="flex items-center justify-between mb-4 p-4 bg-slate-800 rounded-lg">
        <div className="flex items-center space-x-2">
          <DollarSign className="w-5 h-5 text-green-400" />
          <span className="text-2xl font-bold text-white">
            {formatCurrency(item.expense.amount, item.expense.currency)}
          </span>
        </div>
        <span className="text-sm text-slate-400">{item.expense.currency}</span>
      </div>

      {/* Description */}
      {item.expense.description && (
        <div className="mb-4">
          <p className="text-slate-300 text-sm line-clamp-2">{item.expense.description}</p>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => onView(item.expense.id)}
          className="flex items-center space-x-2 px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors"
        >
          <Eye className="w-4 h-4" />
          <span>View Details</span>
        </button>

        {item.status === 'PENDING' && (
          <div className="flex items-center space-x-3">
            <button
              onClick={handleApprove}
              className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              <CheckCircle className="w-4 h-4" />
              <span>Approve</span>
            </button>
            
            <button
              onClick={() => setShowRejectDialog(true)}
              className="flex items-center space-x-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              <XCircle className="w-4 h-4" />
              <span>Reject</span>
            </button>
          </div>
        )}
      </div>

      {/* Reject Dialog */}
      {showRejectDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-md">
            <div className="p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Reject Expense</h3>
              <p className="text-slate-300 mb-4">
                Please provide a reason for rejecting "{item.expense.title}"
              </p>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500 resize-none"
                rows={4}
                placeholder="Enter rejection reason..."
              />
              <div className="flex space-x-3 mt-4">
                <button
                  onClick={() => setShowRejectDialog(false)}
                  className="flex-1 px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleReject}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  Reject
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};

export const ApprovalQueue: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [page, setPage] = useState(1);

  const queryClient = useQueryClient();

  // Fetch approval queue
  const {
    data: queueData,
    isLoading: isLoadingQueue,
    error: queueError
  } = useQuery({
    queryKey: ['approval-queue', statusFilter, page, searchTerm],
    queryFn: async () => {
      const params = new URLSearchParams({
        status: statusFilter,
        page: page.toString(),
        limit: '10'
      });
      
      if (searchTerm) {
        params.append('search', searchTerm);
      }

      const response = await api.get(`/approvals/queue?${params}`);
      return response.data;
    },
  });

  // Approve mutation
  const approveMutation = useMutation({
    mutationFn: async (approvalId: number) => {
      const response = await api.post(`/approvals/${approvalId}/process`, {
        action: 'APPROVED'
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approval-queue'] });
      toast.success('Expense approved successfully');
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || 'Failed to approve expense';
      toast.error(errorMessage);
    },
  });

  // Reject mutation
  const rejectMutation = useMutation({
    mutationFn: async ({ approvalId, comment }: { approvalId: number; comment: string }) => {
      const response = await api.post(`/approvals/${approvalId}/process`, {
        action: 'REJECTED',
        comment
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['approval-queue'] });
      toast.success('Expense rejected successfully');
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || 'Failed to reject expense';
      toast.error(errorMessage);
    },
  });

  const handleApprove = (approvalId: number) => {
    approveMutation.mutate(approvalId);
  };

  const handleReject = (approvalId: number, comment: string) => {
    rejectMutation.mutate({ approvalId, comment });
  };

  const handleViewExpense = (expenseId: number) => {
    // This would navigate to expense details
    window.open(`/employee/expenses?id=${expenseId}`, '_blank');
  };

  if (isLoadingQueue) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  if (queueError) {
    return (
      <div className="text-center py-8">
        <p className="text-red-400">Failed to load approval queue</p>
      </div>
    );
  }

  const approvals = queueData?.approvals || [];
  const stats = queueData?.stats || { total: 0, pending: 0, approved: 0, rejected: 0, waiting: 0 };
  const pagination = queueData?.pagination || { page: 1, pages: 1 };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Approval Queue</h1>
        <p className="text-slate-400 mt-1">Review and approve expense submissions</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm">Total</p>
              <p className="text-2xl font-bold text-white">{stats.total}</p>
            </div>
            <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
              <div className="w-6 h-6 bg-blue-500 rounded-full"></div>
            </div>
          </div>
        </div>
        
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm">Pending</p>
              <p className="text-2xl font-bold text-yellow-400">{stats.pending}</p>
            </div>
            <div className="w-12 h-12 bg-yellow-500/20 rounded-lg flex items-center justify-center">
              <Clock className="w-6 h-6 text-yellow-500" />
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm">Approved</p>
              <p className="text-2xl font-bold text-green-400">{stats.approved}</p>
            </div>
            <div className="w-12 h-12 bg-green-500/20 rounded-lg flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-green-500" />
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm">Rejected</p>
              <p className="text-2xl font-bold text-red-400">{stats.rejected}</p>
            </div>
            <div className="w-12 h-12 bg-red-500/20 rounded-lg flex items-center justify-center">
              <XCircle className="w-6 h-6 text-red-500" />
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm">Waiting</p>
              <p className="text-2xl font-bold text-blue-400">{stats.waiting}</p>
            </div>
            <div className="w-12 h-12 bg-blue-500/20 rounded-lg flex items-center justify-center">
              <div className="w-6 h-6 bg-blue-500 rounded-full animate-pulse"></div>
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search expenses..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="WAITING">Waiting</option>
            <option value="all">All Status</option>
          </select>
        </div>
      </div>

      {/* Approval List */}
      <div className="space-y-4">
        {approvals.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-green-500" />
            </div>
            <p className="text-slate-400">No expenses pending approval</p>
          </div>
        ) : (
          approvals.map((item) => (
            <ApprovalCard
              key={item.id}
              item={item}
              onApprove={handleApprove}
              onReject={handleReject}
              onView={handleViewExpense}
            />
          ))
        )}
      </div>

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex items-center justify-center space-x-2 pt-6">
          <button
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page === 1}
            className="px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          
          <span className="text-slate-400">
            Page {page} of {pagination.pages}
          </span>
          
          <button
            onClick={() => setPage(Math.min(pagination.pages, page + 1))}
            disabled={page === pagination.pages}
            className="px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};