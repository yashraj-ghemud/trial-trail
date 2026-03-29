import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { 
  Search, 
  Filter, 
  Calendar, 
  DollarSign, 
  TrendingUp, 
  TrendingDown,
  Eye,
  Download,
  RefreshCw,
  FileText,
  CheckCircle,
  XCircle,
  Clock,
  BarChart3,
  PieChart
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/axios';
import { formatCurrency, formatDate, timeAgo, getCategoryInfo, getStatusColor } from '../../lib/utils';
import { ApprovalTimeline } from '../../components/shared/ApprovalTimeline';
import { ResubmitExpenseDialog } from '../../components/shared/ResubmitExpenseDialog';
import { toast } from 'sonner';

interface Expense {
  id: number;
  title: string;
  amount: number;
  currency: string;
  amountInCompanyCurrency: number;
  category: string;
  description: string;
  date: string;
  status: 'PENDING' | 'IN_REVIEW' | 'APPROVED' | 'REJECTED';
  receiptUrl?: string;
  receiptText?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
  submittedBy: {
    id: number;
    name: string;
    email: string;
  };
  approvals: Array<{
    id: number;
    stepOrder: number;
    status: string;
    approver: {
      id: number;
      name: string;
      email: string;
    };
    comment?: string;
    actedAt?: string;
    createdAt: string;
  }>;
}

interface ExpenseStats {
  total: number;
  totalAmount: number;
  approved: number;
  approvedAmount: number;
  pending: number;
  rejected: number;
}

const ExpenseCard: React.FC<{
  expense: Expense;
  onView: (expense: Expense) => void;
}> = ({ expense, onView }) => {
  const categoryInfo = getCategoryInfo(expense.category);
  const statusInfo = getStatusColor(expense.status);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="bg-slate-900 border border-slate-800 rounded-xl p-6 hover:border-slate-700 transition-all duration-200 cursor-pointer"
      onClick={() => onView(expense)}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-2">
            <span className="text-2xl">{categoryInfo.icon}</span>
            <h3 className="text-lg font-semibold text-white">{expense.title}</h3>
          </div>
          <div className="flex items-center space-x-4 text-sm text-slate-400">
            <span className="flex items-center space-x-1">
              <Calendar className="w-4 h-4" />
              <span>{formatDate(expense.date)}</span>
            </span>
            <span className="flex items-center space-x-1">
              <Clock className="w-4 h-4" />
              <span>{timeAgo(expense.createdAt)}</span>
            </span>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusInfo.bg} ${statusInfo.text}`}>
            {expense.status}
          </span>
        </div>
      </div>

      {/* Amount */}
      <div className="flex items-center justify-between mb-4 p-4 bg-slate-800 rounded-lg">
        <div className="flex items-center space-x-2">
          <DollarSign className="w-5 h-5 text-green-400" />
          <span className="text-2xl font-bold text-white">
            {formatCurrency(expense.amount, expense.currency)}
          </span>
        </div>
        <div className="text-right">
          <p className="text-sm text-slate-400">{expense.currency}</p>
          {expense.currency !== 'USD' && (
            <p className="text-xs text-slate-500">
              ≈ {formatCurrency(expense.amountInCompanyCurrency, 'USD')}
            </p>
          )}
        </div>
      </div>

      {/* Description */}
      {expense.description && (
        <div className="mb-4">
          <p className="text-slate-300 text-sm line-clamp-2">{expense.description}</p>
        </div>
      )}

      {/* Rejection Reason */}
      {expense.status === 'REJECTED' && expense.rejectionReason && (
        <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
          <p className="text-red-400 text-sm font-medium mb-1">Rejection Reason:</p>
          <p className="text-red-300 text-sm">{expense.rejectionReason}</p>
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <FileText className="w-4 h-4 text-slate-400" />
          {expense.receiptUrl ? (
            <span className="text-sm text-green-400">Receipt attached</span>
          ) : (
            <span className="text-sm text-slate-400">No receipt</span>
          )}
        </div>
        
        <button className="flex items-center space-x-2 px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors">
          <Eye className="w-4 h-4" />
          <span>View Details</span>
        </button>
      </div>
    </motion.div>
  );
};

const StatCard: React.FC<{
  title: string;
  value: string | number;
  icon: React.ReactNode;
  color: string;
  trend?: {
    value: number;
    isUp: boolean;
  };
}> = ({ title, value, icon, color, trend }) => (
  <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
    <div className="flex items-center justify-between mb-4">
      <div className={`w-12 h-12 ${color} rounded-lg flex items-center justify-center`}>
        {icon}
      </div>
      {trend && (
        <div className={`flex items-center space-x-1 text-sm ${
          trend.isUp ? 'text-green-400' : 'text-red-400'
        }`}>
          {trend.isUp ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
          <span>{trend.value}%</span>
        </div>
      )}
    </div>
    <p className="text-slate-400 text-sm mb-1">{title}</p>
    <p className="text-2xl font-bold text-white">{value}</p>
  </div>
);

export const ExpenseHistory: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showResubmitModal, setShowResubmitModal] = useState(false);

  // Fetch expenses
  const {
    data: expensesData,
    isLoading: isLoadingExpenses,
    error: expensesError,
    refetch: refetchExpenses
  } = useQuery({
    queryKey: ['my-expenses', statusFilter, categoryFilter, dateFilter, page, searchTerm],
    queryFn: async () => {
      const params = new URLSearchParams({
        status: statusFilter === 'all' ? '' : statusFilter,
        category: categoryFilter === 'all' ? '' : categoryFilter,
        page: page.toString(),
        limit: '10'
      });
      
      if (searchTerm) {
        params.append('search', searchTerm);
      }

      // Add date filter
      if (dateFilter !== 'all') {
        const now = new Date();
        let fromDate: Date;
        
        switch (dateFilter) {
          case '7days':
            fromDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            break;
          case '30days':
            fromDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            break;
          case '90days':
            fromDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
            break;
          case 'thisMonth':
            fromDate = new Date(now.getFullYear(), now.getMonth(), 1);
            break;
          case 'lastMonth':
            fromDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            break;
          default:
            fromDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        }
        
        params.append('dateFrom', fromDate.toISOString().split('T')[0]);
      }

      const response = await api.get(`/expenses/mine?${params}`);
      return response.data;
    },
  });

  const expenses = expensesData?.expenses || [];
  const stats = expensesData?.stats || {
    total: 0,
    totalAmount: 0,
    approved: 0,
    approvedAmount: 0,
    pending: 0,
    rejected: 0
  };
  const pagination = expensesData?.pagination || { page: 1, pages: 1 };

  // Filter expenses based on search
  const filteredExpenses = useMemo(() => {
    if (!searchTerm) return expenses;
    
    return expenses.filter(expense =>
      expense.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      expense.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      expense.category.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [expenses, searchTerm]);

  const handleViewExpense = (expense: Expense) => {
    setSelectedExpense(expense);
    setShowDetailModal(true);
  };

  const handleResubmitExpense = (expense: Expense) => {
    setSelectedExpense(expense);
    setShowDetailModal(false);
    setShowResubmitModal(true);
  };

  const handleResubmitSuccess = () => {
    refetchExpenses();
    setSelectedExpense(null);
  };

  const handleExport = () => {
    // Create CSV content
    const headers = ['Title', 'Amount', 'Currency', 'Category', 'Status', 'Date', 'Description'];
    const csvContent = [
      headers.join(','),
      ...filteredExpenses.map(expense => [
        `"${expense.title}"`,
        expense.amount,
        expense.currency,
        expense.category,
        expense.status,
        expense.date,
        `"${expense.description.replace(/"/g, '""')}"`
      ].join(','))
    ].join('\n');

    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `expenses_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);

    toast.success('Expenses exported successfully');
  };

  if (isLoadingExpenses) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  if (expensesError) {
    return (
      <div className="text-center py-8">
        <p className="text-red-400">Failed to load expenses</p>
        <button
          onClick={() => refetchExpenses()}
          className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <RefreshCw className="w-4 h-4 inline mr-2" />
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
          <h1 className="text-2xl font-bold text-white">My Expenses</h1>
          <p className="text-slate-400 mt-1">Track and manage your expense submissions</p>
        </div>
        <button
          onClick={handleExport}
          className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <Download className="w-4 h-4" />
          <span>Export</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Expenses"
          value={stats.total}
          icon={<FileText className="w-6 h-6 text-blue-500" />}
          color="bg-blue-500/20"
        />
        
        <StatCard
          title="Total Amount"
          value={formatCurrency(stats.totalAmount, 'USD')}
          icon={<DollarSign className="w-6 h-6 text-green-500" />}
          color="bg-green-500/20"
        />
        
        <StatCard
          title="Approved"
          value={`${stats.approved} (${formatCurrency(stats.approvedAmount, 'USD')})`}
          icon={<CheckCircle className="w-6 h-6 text-green-500" />}
          color="bg-green-500/20"
        />
        
        <StatCard
          title="Pending"
          value={stats.pending}
          icon={<Clock className="w-6 h-6 text-yellow-500" />}
          color="bg-yellow-500/20"
        />
      </div>

      {/* Search and Filter */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="relative">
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
            <option value="all">All Status</option>
            <option value="PENDING">Pending</option>
            <option value="IN_REVIEW">In Review</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
          
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Categories</option>
            <option value="Travel">Travel</option>
            <option value="Meals">Meals</option>
            <option value="Accommodation">Accommodation</option>
            <option value="Office">Office Supplies</option>
            <option value="Software">Software</option>
            <option value="Other">Other</option>
          </select>
          
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Time</option>
            <option value="7days">Last 7 Days</option>
            <option value="30days">Last 30 Days</option>
            <option value="90days">Last 90 Days</option>
            <option value="thisMonth">This Month</option>
            <option value="lastMonth">Last Month</option>
          </select>
          
          <button
            onClick={() => refetchExpenses()}
            className="px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Expenses List */}
      <div className="space-y-4">
        {filteredExpenses.length === 0 ? (
          <div className="text-center py-12">
            <FileText className="w-16 h-16 text-slate-500 mx-auto mb-4" />
            <p className="text-slate-400">No expenses found</p>
            <p className="text-slate-500 text-sm mt-2">Submit your first expense to get started</p>
          </div>
        ) : (
          filteredExpenses.map((expense) => (
            <ExpenseCard
              key={expense.id}
              expense={expense}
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

      {/* Expense Detail Modal */}
      {showDetailModal && selectedExpense && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-white">Expense Details</h2>
                <button
                  onClick={() => setShowDetailModal(false)}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  <XCircle className="w-6 h-6" />
                </button>
              </div>

              {/* Expense Info */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                <div className="space-y-4">
                  <div>
                    <p className="text-slate-400 text-sm">Title</p>
                    <p className="text-white font-medium">{selectedExpense.title}</p>
                  </div>
                  
                  <div>
                    <p className="text-slate-400 text-sm">Amount</p>
                    <p className="text-2xl font-bold text-white">
                      {formatCurrency(selectedExpense.amount, selectedExpense.currency)}
                    </p>
                    {selectedExpense.currency !== 'USD' && (
                      <p className="text-sm text-slate-400">
                        ≈ {formatCurrency(selectedExpense.amountInCompanyCurrency, 'USD')}
                      </p>
                    )}
                  </div>
                  
                  <div>
                    <p className="text-slate-400 text-sm">Category</p>
                    <p className="text-white">{selectedExpense.category}</p>
                  </div>
                  
                  <div>
                    <p className="text-slate-400 text-sm">Date</p>
                    <p className="text-white">{formatDate(selectedExpense.date)}</p>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <p className="text-slate-400 text-sm">Status</p>
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                      selectedExpense.status === 'APPROVED' ? 'bg-green-500/20 text-green-400' :
                      selectedExpense.status === 'REJECTED' ? 'bg-red-500/20 text-red-400' :
                      selectedExpense.status === 'IN_REVIEW' ? 'bg-blue-500/20 text-blue-400' :
                      'bg-yellow-500/20 text-yellow-400'
                    }`}>
                      {selectedExpense.status}
                    </span>
                  </div>
                  
                  <div>
                    <p className="text-slate-400 text-sm">Submitted</p>
                    <p className="text-white">{timeAgo(selectedExpense.createdAt)}</p>
                  </div>
                  
                  {selectedExpense.receiptUrl && (
                    <div>
                      <p className="text-slate-400 text-sm">Receipt</p>
                      <img
                        src={selectedExpense.receiptUrl}
                        alt="Receipt"
                        className="w-full h-32 object-cover rounded-lg mt-2"
                      />
                    </div>
                  )}
                </div>
              </div>
              
              <div className="mb-6">
                <p className="text-slate-400 text-sm mb-2">Description</p>
                <p className="text-white">{selectedExpense.description}</p>
              </div>
              
              {selectedExpense.status === 'REJECTED' && selectedExpense.rejectionReason && (
                <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
                  <p className="text-red-400 text-sm font-medium mb-2">Rejection Reason</p>
                  <p className="text-red-300 mb-4">{selectedExpense.rejectionReason}</p>
                  <button
                    onClick={() => handleResubmitExpense(selectedExpense)}
                    className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Resubmit Expense</span>
                  </button>
                </div>
              )}
              
              {/* Approval Timeline */}
              <ApprovalTimeline
                approvals={selectedExpense.approvals}
                ruleType="SEQUENTIAL"
                expenseStatus={selectedExpense.status}
              />
            </div>
          </div>
        </div>
      )}

      {/* Resubmit Modal */}
      {showResubmitModal && selectedExpense && (
        <ResubmitExpenseDialog
          expense={selectedExpense}
          isOpen={showResubmitModal}
          onClose={() => {
            setShowResubmitModal(false);
            setSelectedExpense(null);
          }}
          onSuccess={handleResubmitSuccess}
        />
      )}
    </div>
  );
};