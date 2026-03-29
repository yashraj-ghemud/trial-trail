import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { 
  Search, 
  Filter, 
  Download, 
  RefreshCw, 
  Eye,
  Edit,
  Trash2,
  Calendar,
  DollarSign,
  User,
  FileText,
  CheckCircle,
  XCircle,
  Clock,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Settings,
  AlertCircle,
  Select,
  Input
} from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/axios';
import { formatCurrency, formatDate, timeAgo, getCategoryInfo, getStatusColor } from '../../lib/utils';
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
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
  submittedBy: {
    id: number;
    name: string;
    email: string;
    role: string;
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
  }>;
}

interface FilterOptions {
  users: Array<{ id: number; name: string; email: string; role: string }>;
  categories: string[];
  currencies: string[];
}

const ExpenseCard: React.FC<{
  expense: Expense;
  isSelected: boolean;
  onSelect: (id: number) => void;
  onView: (expense: Expense) => void;
}> = ({ expense, isSelected, onSelect, onView }) => {
  const categoryInfo = getCategoryInfo(expense.category);
  const statusInfo = getStatusColor(expense.status);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`bg-slate-900 border rounded-xl p-6 hover:border-slate-700 transition-all duration-200 ${
        isSelected ? 'border-indigo-500 bg-indigo-500/5' : 'border-slate-800'
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-2">
            <input
              type="checkbox"
              checked={isSelected}
              onChange={() => onSelect(expense.id)}
              className="w-4 h-4 text-indigo-600 bg-slate-800 border-slate-600 rounded focus:ring-indigo-500"
            />
            <span className="text-2xl">{categoryInfo.icon}</span>
            <h3 className="text-lg font-semibold text-white">{expense.title}</h3>
          </div>
          <div className="flex items-center space-x-4 text-sm text-slate-400">
            <span className="flex items-center space-x-1">
              <User className="w-4 h-4" />
              <span>{expense.submittedBy.name}</span>
            </span>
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
          <span className={`px-2 py-1 rounded text-xs font-medium ${
            expense.submittedBy.role === 'ADMIN' ? 'bg-purple-500/20 text-purple-400' :
            expense.submittedBy.role === 'MANAGER' ? 'bg-blue-500/20 text-blue-400' :
            'bg-green-500/20 text-green-400'
          }`}>
            {expense.submittedBy.role}
          </span>
        </div>
        
        <button
          onClick={(e) => {
            e.stopPropagation();
            onView(expense);
          }}
          className="flex items-center space-x-2 px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors"
        >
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
  subtitle?: string;
}> = ({ title, value, icon, color, subtitle }) => (
  <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
    <div className="flex items-center justify-between mb-4">
      <div className={`w-12 h-12 ${color} rounded-lg flex items-center justify-center`}>
        {icon}
      </div>
    </div>
    <p className="text-slate-400 text-sm mb-1">{title}</p>
    <p className="text-2xl font-bold text-white mb-1">{value}</p>
    {subtitle && (
      <p className="text-xs text-slate-500">{subtitle}</p>
    )}
  </div>
);

export const CompanyExpenses: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    status: 'all',
    category: 'all',
    userId: 'all',
    currency: 'all',
    dateFrom: '',
    dateTo: '',
    amountMin: '',
    amountMax: ''
  });
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const [selectedExpenses, setSelectedExpenses] = useState<number[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  const queryClient = useQueryClient();

  // Fetch company expenses
  const {
    data: expensesData,
    isLoading: isLoadingExpenses,
    error: expensesError,
    refetch: refetchExpenses
  } = useQuery({
    queryKey: ['company-expenses', filters, sortBy, sortOrder, page, searchTerm],
    queryFn: async () => {
      const params = new URLSearchParams({
        status: filters.status,
        category: filters.category,
        userId: filters.userId,
        currency: filters.currency,
        dateFrom: filters.dateFrom,
        dateTo: filters.dateTo,
        amountMin: filters.amountMin,
        amountMax: filters.amountMax,
        search: searchTerm,
        page: page.toString(),
        limit: '10',
        sortBy,
        sortOrder
      });

      const response = await api.get(`/company-expenses?${params}`);
      return response.data;
    },
  });

  const expenses = expensesData?.expenses || [];
  const stats = expensesData?.stats || {
    total: 0,
    totalAmount: 0,
    approved: 0,
    approvedAmount: 0,
    rejected: 0,
    rejectedAmount: 0,
    pending: 0,
    pendingAmount: 0
  };
  const pagination = expensesData?.pagination || { page: 1, pages: 1 };
  const filterOptions = expensesData?.filters || {
    users: [],
    categories: [],
    currencies: []
  };

  // Export mutation
  const exportMutation = useMutation({
    mutationFn: async (format: string) => {
      const params = new URLSearchParams({
        format,
        status: filters.status,
        category: filters.category,
        userId: filters.userId,
        dateFrom: filters.dateFrom,
        dateTo: filters.dateTo,
        search: searchTerm
      });

      const response = await api.get(`/company-expenses/export?${params}`, {
        responseType: 'blob'
      });
      return response.data;
    },
    onSuccess: (data, format) => {
      const url = window.URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `company_expenses_${new Date().toISOString().split('T')[0]}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      toast.success(`Expenses exported as ${format.toUpperCase()}`);
    },
    onError: () => {
      toast.error('Failed to export expenses');
    }
  });

  const handleSelectExpense = (expenseId: number) => {
    setSelectedExpenses(prev => 
      prev.includes(expenseId) 
        ? prev.filter(id => id !== expenseId)
        : [...prev, expenseId]
    );
  };

  const handleSelectAll = () => {
    if (selectedExpenses.length === expenses.length) {
      setSelectedExpenses([]);
    } else {
      setSelectedExpenses(expenses.map(exp => exp.id));
    }
  };

  const handleViewExpense = (expense: Expense) => {
    setSelectedExpense(expense);
    setShowDetailModal(true);
  };

  const handleExport = (format: 'csv' | 'json') => {
    exportMutation.mutate(format);
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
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
        <p className="text-red-400">Failed to load company expenses</p>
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
          <h1 className="text-2xl font-bold text-white">Company Expenses</h1>
          <p className="text-slate-400 mt-1">Manage and track all company expenses</p>
        </div>
        
        <div className="flex items-center space-x-3">
          <button
            onClick={() => handleExport('csv')}
            className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          
          <button
            onClick={() => handleExport('json')}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Export JSON</span>
          </button>
          
          <button
            onClick={() => refetchExpenses()}
            className="flex items-center space-x-2 px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Expenses"
          value={stats.total}
          icon={<FileText className="w-6 h-6 text-blue-500" />}
          color="bg-blue-500/20"
          subtitle="All time"
        />
        
        <StatCard
          title="Total Amount"
          value={formatCurrency(stats.totalAmount, 'USD')}
          icon={<DollarSign className="w-6 h-6 text-green-500" />}
          color="bg-green-500/20"
          subtitle="Company currency"
        />
        
        <StatCard
          title="Approved"
          value={`${stats.approved} (${formatCurrency(stats.approvedAmount, 'USD')})`}
          icon={<CheckCircle className="w-6 h-6 text-green-500" />}
          color="bg-green-500/20"
        />
        
        <StatCard
          title="Pending"
          value={`${stats.pending} (${formatCurrency(stats.pendingAmount, 'USD')})`}
          icon={<Clock className="w-6 h-6 text-yellow-500" />}
          color="bg-yellow-500/20"
        />
      </div>

      {/* Search and Filters */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search expenses..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center space-x-2 px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white hover:bg-slate-700 transition-colors"
            >
              <Filter className="w-4 h-4" />
              <span>Filters</span>
              {showFilters ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>
          
          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              checked={selectedExpenses.length === expenses.length && expenses.length > 0}
              onChange={handleSelectAll}
              className="w-4 h-4 text-indigo-600 bg-slate-800 border-slate-600 rounded focus:ring-indigo-500"
            />
            <span className="text-sm text-slate-400">
              {selectedExpenses.length} of {expenses.length} selected
            </span>
          </div>
        </div>

        {/* Advanced Filters */}
        {showFilters && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-slate-700">
            <select
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">All Status</option>
              <option value="PENDING">Pending</option>
              <option value="IN_REVIEW">In Review</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
            </select>
            
            <select
              value={filters.category}
              onChange={(e) => handleFilterChange('category', e.target.value)}
              className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">All Categories</option>
              {filterOptions.categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            
            <select
              value={filters.userId}
              onChange={(e) => handleFilterChange('userId', e.target.value)}
              className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">All Users</option>
              {filterOptions.users.map(user => (
                <option key={user.id} value={user.id}>{user.name}</option>
              ))}
            </select>
            
            <select
              value={filters.currency}
              onChange={(e) => handleFilterChange('currency', e.target.value)}
              className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">All Currencies</option>
              {filterOptions.currencies.map(curr => (
                <option key={curr} value={curr}>{curr}</option>
              ))}
            </select>
            
            <input
              type="date"
              value={filters.dateFrom}
              onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
              className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="From date"
            />
            
            <input
              type="date"
              value={filters.dateTo}
              onChange={(e) => handleFilterChange('dateTo', e.target.value)}
              className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="To date"
            />
            
            <input
              type="number"
              value={filters.amountMin}
              onChange={(e) => handleFilterChange('amountMin', e.target.value)}
              className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Min amount"
            />
            
            <input
              type="number"
              value={filters.amountMax}
              onChange={(e) => handleFilterChange('amountMax', e.target.value)}
              className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Max amount"
            />
          </div>
        )}
      </div>

      {/* Sort Options */}
      <div className="flex items-center space-x-4">
        <span className="text-sm text-slate-400">Sort by:</span>
        <div className="flex space-x-2">
          {['createdAt', 'date', 'amount', 'title'].map(field => (
            <button
              key={field}
              onClick={() => handleSort(field)}
              className={`px-3 py-1 rounded text-sm transition-colors ${
                sortBy === field
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
              }`}
            >
              {field === 'createdAt' ? 'Created' : field.charAt(0).toUpperCase() + field.slice(1)}
              {sortBy === field && (
                sortOrder === 'asc' ? <ChevronUp className="w-3 h-3 inline ml-1" /> : <ChevronDown className="w-3 h-3 inline ml-1" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Expenses List */}
      <div className="space-y-4">
        {expenses.length === 0 ? (
          <div className="text-center py-12">
            <FileText className="w-16 h-16 text-slate-500 mx-auto mb-4" />
            <p className="text-slate-400">No expenses found</p>
            <p className="text-slate-500 text-sm mt-2">Try adjusting your filters or search terms</p>
          </div>
        ) : (
          expenses.map((expense) => (
            <ExpenseCard
              key={expense.id}
              expense={expense}
              isSelected={selectedExpenses.includes(expense.id)}
              onSelect={handleSelectExpense}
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
                    <p className="text-slate-400 text-sm">Submitted By</p>
                    <p className="text-white">{selectedExpense.submittedBy.name}</p>
                    <p className="text-slate-400 text-sm">{selectedExpense.submittedBy.email}</p>
                    <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium mt-1 ${
                      selectedExpense.submittedBy.role === 'ADMIN' ? 'bg-purple-500/20 text-purple-400' :
                      selectedExpense.submittedBy.role === 'MANAGER' ? 'bg-blue-500/20 text-blue-400' :
                      'bg-green-500/20 text-green-400'
                    }`}>
                      {selectedExpense.submittedBy.role}
                    </span>
                  </div>
                  
                  <div>
                    <p className="text-slate-400 text-sm">Submitted</p>
                    <p className="text-white">{timeAgo(selectedExpense.createdAt)}</p>
                  </div>
                  
                  <div>
                    <p className="text-slate-400 text-sm">Last Updated</p>
                    <p className="text-white">{timeAgo(selectedExpense.updatedAt)}</p>
                  </div>
                </div>
              </div>
              
              <div className="mb-6">
                <p className="text-slate-400 text-sm mb-2">Description</p>
                <p className="text-white">{selectedExpense.description}</p>
              </div>
              
              {selectedExpense.status === 'REJECTED' && selectedExpense.rejectionReason && (
                <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
                  <p className="text-red-400 text-sm font-medium mb-2">Rejection Reason</p>
                  <p className="text-red-300">{selectedExpense.rejectionReason}</p>
                </div>
              )}
              
              {/* Approval Timeline */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-white mb-4">Approval Timeline</h3>
                <div className="space-y-3">
                  {selectedExpense.approvals.map((approval) => (
                    <div key={approval.id} className="flex items-center space-x-4 p-3 bg-slate-800 rounded-lg">
                      <div className={`w-3 h-3 rounded-full ${
                        approval.status === 'APPROVED' ? 'bg-green-500' :
                        approval.status === 'REJECTED' ? 'bg-red-500' :
                        approval.status === 'PENDING' ? 'bg-yellow-500' :
                        'bg-blue-500'
                      }`} />
                      <div className="flex-1">
                        <p className="text-white font-medium">{approval.approver.name}</p>
                        <p className="text-slate-400 text-sm">{approval.approver.email}</p>
                        {approval.comment && (
                          <p className="text-slate-300 text-sm mt-1">{approval.comment}</p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="text-slate-400 text-sm">Step {approval.stepOrder}</p>
                        <p className={`text-sm font-medium ${
                          approval.status === 'APPROVED' ? 'text-green-400' :
                          approval.status === 'REJECTED' ? 'text-red-400' :
                          approval.status === 'PENDING' ? 'text-yellow-400' :
                          'text-blue-400'
                        }`}>
                          {approval.status}
                        </p>
                        {approval.actedAt && (
                          <p className="text-slate-500 text-xs">{timeAgo(approval.actedAt)}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};