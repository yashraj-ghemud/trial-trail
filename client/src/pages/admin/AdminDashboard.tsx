import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Users, 
  FileText, 
  CheckCircle, 
  XCircle, 
  Clock,
  Calendar,
  Download,
  RefreshCw,
  Eye,
  BarChart3,
  PieChart,
  Activity,
  CreditCard,
  Target,
  AlertCircle
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/axios';
import { formatCurrency, formatDate, timeAgo, getCategoryInfo } from '../../lib/utils';
import { toast } from 'sonner';

// Simple Bar Chart Component
const SimpleBarChart: React.FC<{
  data: Array<{ label: string; value: number; color?: string }>;
  height?: number;
}> = ({ data, height = 200 }) => {
  const maxValue = Math.max(...data.map(d => d.value));
  
  return (
    <div className="w-full" style={{ height }}>
      <div className="flex items-end justify-between h-full space-x-2">
        {data.map((item, index) => (
          <div key={index} className="flex-1 flex flex-col items-center">
            <div className="w-full flex flex-col justify-end" style={{ height: '100%' }}>
              <div
                className="w-full bg-indigo-500 rounded-t transition-all duration-500"
                style={{
                  height: `${(item.value / maxValue) * 100}%`,
                  backgroundColor: item.color || '#6366f1'
                }}
              />
            </div>
            <div className="text-xs text-slate-400 mt-2 text-center truncate w-full">
              {item.label}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// Simple Pie Chart Component
const SimplePieChart: React.FC<{
  data: Array<{ label: string; value: number; color?: string }>;
}> = ({ data }) => {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  let currentAngle = 0;
  
  const createPath = (startAngle, endAngle, radius) => {
    const start = polarToCartesian(0, 0, radius, endAngle);
    const end = polarToCartesian(0, 0, radius, startAngle);
    const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
    
    return [
      "M", 0, 0,
      "L", start.x, start.y,
      "A", radius, radius, 0, largeArcFlag, 0, end.x, end.y,
      "Z"
    ].join(" ");
  };
  
  const polarToCartesian = (centerX, centerY, radius, angleInDegrees) => {
    const angleInRadians = (angleInDegrees - 90) * Math.PI / 180.0;
    return {
      x: centerX + (radius * Math.cos(angleInRadians)),
      y: centerY + (radius * Math.sin(angleInRadians))
    };
  };

  const colors = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
  
  return (
    <div className="flex flex-col items-center">
      <svg width="200" height="200" viewBox="0 0 200 200">
        {data.map((item, index) => {
          const percentage = (item.value / total) * 100;
          const angle = (percentage / 100) * 360;
          const path = createPath(currentAngle, currentAngle + angle, 80);
          currentAngle += angle;
          
          return (
            <path
              key={index}
              d={path}
              fill={item.color || colors[index % colors.length]}
              className="hover:opacity-80 transition-opacity"
            />
          );
        })}
      </svg>
      <div className="mt-4 space-y-2 w-full">
        {data.map((item, index) => {
          const percentage = ((item.value / total) * 100).toFixed(1);
          return (
            <div key={index} className="flex items-center justify-between text-sm">
              <div className="flex items-center space-x-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: item.color || colors[index % colors.length] }}
                />
                <span className="text-slate-300">{item.label}</span>
              </div>
              <span className="text-slate-400">{percentage}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const MetricCard: React.FC<{
  title: string;
  value: string | number;
  icon: React.ReactNode;
  color: string;
  trend?: {
    value: number;
    isUp: boolean;
  };
  subtitle?: string;
}> = ({ title, value, icon, color, trend, subtitle }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.3 }}
    className="bg-slate-900 border border-slate-800 rounded-xl p-6"
  >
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
    <p className="text-2xl font-bold text-white mb-1">{value}</p>
    {subtitle && (
      <p className="text-xs text-slate-500">{subtitle}</p>
    )}
  </motion.div>
);

const UserActivityCard: React.FC<{
  user: {
    id: number;
    name: string;
    email: string;
    role: string;
    totalExpenses: number;
    totalAmount: number;
    approvedExpenses: number;
    rejectedExpenses: number;
    pendingExpenses: number;
  };
}> = ({ user }) => {
  const approvalRate = user.totalExpenses > 0 
    ? ((user.approvedExpenses / user.totalExpenses) * 100).toFixed(1)
    : '0';

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className="bg-slate-900 border border-slate-800 rounded-lg p-4"
    >
      <div className="flex items-center justify-between mb-3">
        <div>
          <h4 className="text-white font-medium">{user.name}</h4>
          <p className="text-slate-400 text-sm">{user.email}</p>
        </div>
        <span className={`px-2 py-1 rounded text-xs font-medium ${
          user.role === 'ADMIN' ? 'bg-purple-500/20 text-purple-400' :
          user.role === 'MANAGER' ? 'bg-blue-500/20 text-blue-400' :
          'bg-green-500/20 text-green-400'
        }`}>
          {user.role}
        </span>
      </div>
      
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <p className="text-slate-400">Total</p>
          <p className="text-white font-medium">{user.totalExpenses}</p>
        </div>
        <div>
          <p className="text-slate-400">Amount</p>
          <p className="text-white font-medium">{formatCurrency(user.totalAmount, 'USD')}</p>
        </div>
        <div>
          <p className="text-slate-400">Approved</p>
          <p className="text-green-400 font-medium">{user.approvedExpenses}</p>
        </div>
        <div>
          <p className="text-slate-400">Rate</p>
          <p className="text-indigo-400 font-medium">{approvalRate}%</p>
        </div>
      </div>
    </motion.div>
  );
};

const RecentExpenseCard: React.FC<{
  expense: {
    id: number;
    title: string;
    amount: number;
    currency: string;
    amountInCompanyCurrency: number;
    category: string;
    status: string;
    date: string;
    submittedBy: {
      id: number;
      name: string;
      email: string;
    };
  };
}> = ({ expense }) => {
  const categoryInfo = getCategoryInfo(expense.category);
  
  const statusColor = expense.status === 'APPROVED' ? 'text-green-400' :
                     expense.status === 'REJECTED' ? 'text-red-400' :
                     expense.status === 'IN_REVIEW' ? 'text-blue-400' :
                     'text-yellow-400';

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="bg-slate-900 border border-slate-800 rounded-lg p-4"
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-1">
            <span className="text-lg">{categoryInfo.icon}</span>
            <h4 className="text-white font-medium truncate">{expense.title}</h4>
          </div>
          <p className="text-slate-400 text-sm">{expense.submittedBy.name}</p>
        </div>
        <span className={`text-sm font-medium ${statusColor}`}>
          {expense.status}
        </span>
      </div>
      
      <div className="flex items-center justify-between">
        <div>
          <p className="text-white font-medium">
            {formatCurrency(expense.amount, expense.currency)}
          </p>
          <p className="text-slate-400 text-xs">{formatDate(expense.date)}</p>
        </div>
        <button className="text-indigo-400 hover:text-indigo-300 transition-colors">
          <Eye className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
};

export const AdminDashboard: React.FC = () => {
  const [selectedPeriod, setSelectedPeriod] = useState('thisMonth');
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Fetch dashboard analytics
  const {
    data: analyticsData,
    isLoading: isLoadingAnalytics,
    error: analyticsError,
    refetch: refetchAnalytics
  } = useQuery({
    queryKey: ['dashboard-analytics', selectedPeriod],
    queryFn: async () => {
      const response = await api.get('/analytics/dashboard');
      return response.data;
    },
    refetchInterval: autoRefresh ? 30000 : false, // Auto-refresh every 30 seconds
  });

  const analytics = analyticsData || {};

  // Prepare chart data
  const monthlyTrendData = useMemo(() => {
    if (!analytics.monthlyTrend) return [];
    
    return analytics.monthlyTrend.slice(-6).map(item => ({
      label: new Date(item.month + '-01').toLocaleDateString('en', { month: 'short' }),
      value: item.totalInCompanyCurrency
    }));
  }, [analytics.monthlyTrend]);

  const categoryData = useMemo(() => {
    if (!analytics.categoryAnalytics) return [];
    
    return analytics.categoryAnalytics.slice(0, 5).map(item => ({
      label: item.category,
      value: item.totalInCompanyCurrency,
      color: getCategoryInfo(item.category).color || '#6366f1'
    }));
  }, [analytics.categoryAnalytics]);

  const statusData = useMemo(() => {
    if (!analytics.statusBreakdown) return [];
    
    const status = analytics.statusBreakdown;
    return [
      { label: 'Approved', value: status.approved, color: '#10b981' },
      { label: 'Pending', value: status.pending, color: '#f59e0b' },
      { label: 'Rejected', value: status.rejected, color: '#ef4444' }
    ];
  }, [analytics.statusBreakdown]);

  if (isLoadingAnalytics) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  if (analyticsError) {
    return (
      <div className="text-center py-8">
        <p className="text-red-400">Failed to load dashboard analytics</p>
        <button
          onClick={() => refetchAnalytics()}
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
          <h1 className="text-2xl font-bold text-white">Admin Dashboard</h1>
          <p className="text-slate-400 mt-1">Company-wide analytics and insights</p>
        </div>
        
        <div className="flex items-center space-x-4">
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="thisMonth">This Month</option>
            <option value="lastMonth">Last Month</option>
            <option value="thisQuarter">This Quarter</option>
            <option value="lastQuarter">Last Quarter</option>
          </select>
          
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`px-4 py-2 rounded-lg transition-colors ${
              autoRefresh 
                ? 'bg-green-600 text-white hover:bg-green-700' 
                : 'bg-slate-700 text-white hover:bg-slate-600'
            }`}
          >
            <RefreshCw className={`w-4 h-4 ${autoRefresh ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total Expenses"
          value={analytics.overview?.totalExpenses || 0}
          icon={<FileText className="w-6 h-6 text-blue-500" />}
          color="bg-blue-500/20"
          trend={{
            value: analytics.overview?.monthlyGrowth || 0,
            isUp: (analytics.overview?.monthlyGrowth || 0) >= 0
          }}
          subtitle="All time"
        />
        
        <MetricCard
          title="Total Amount"
          value={formatCurrency(analytics.overview?.totalAmount || 0, 'USD')}
          icon={<DollarSign className="w-6 h-6 text-green-500" />}
          color="bg-green-500/20"
          trend={{
            value: analytics.overview?.monthlyGrowth || 0,
            isUp: (analytics.overview?.monthlyGrowth || 0) >= 0
          }}
          subtitle="Company currency"
        />
        
        <MetricCard
          title="Active Users"
          value={analytics.userAnalytics?.length || 0}
          icon={<Users className="w-6 h-6 text-purple-500" />}
          color="bg-purple-500/20"
          subtitle="All roles"
        />
        
        <MetricCard
          title="Pending Approvals"
          value={analytics.pendingApprovals?.length || 0}
          icon={<Clock className="w-6 h-6 text-yellow-500" />}
          color="bg-yellow-500/20"
          subtitle="Awaiting action"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Trend */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Monthly Trend</h3>
          <SimpleBarChart data={monthlyTrendData} height={200} />
        </div>

        {/* Category Breakdown */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Top Categories</h3>
          <SimplePieChart data={categoryData} />
        </div>

        {/* Status Breakdown */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Status Overview</h3>
          <div className="space-y-4">
            {statusData.map((item, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-slate-300">{item.label}</span>
                </div>
                <span className="text-white font-medium">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* User Activity and Recent Expenses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Users */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">Top Users by Activity</h3>
            <button className="text-indigo-400 hover:text-indigo-300 transition-colors">
              <Eye className="w-4 h-4" />
            </button>
          </div>
          
          <div className="space-y-3">
            {(analytics.userAnalytics || []).slice(0, 5).map((user) => (
              <UserActivityCard key={user.id} user={user} />
            ))}
          </div>
        </div>

        {/* Recent Expenses */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">Recent Expenses</h3>
            <button className="text-indigo-400 hover:text-indigo-300 transition-colors">
              <Eye className="w-4 h-4" />
            </button>
          </div>
          
          <div className="space-y-3">
            {(analytics.recentExpenses || []).slice(0, 5).map((expense) => (
              <RecentExpenseCard key={expense.id} expense={expense} />
            ))}
          </div>
        </div>
      </div>

      {/* Pending Approvals */}
      {analytics.pendingApprovals && analytics.pendingApprovals.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white flex items-center space-x-2">
              <AlertCircle className="w-5 h-5 text-yellow-500" />
              <span>Pending Approvals</span>
            </h3>
            <button className="text-indigo-400 hover:text-indigo-300 transition-colors">
              <Eye className="w-4 h-4" />
            </button>
          </div>
          
          <div className="space-y-3">
            {analytics.pendingApprovals.slice(0, 3).map((approval) => (
              <div key={approval.id} className="bg-slate-800 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white font-medium">{approval.expense.title}</p>
                    <p className="text-slate-400 text-sm">
                      {approval.expense.submittedBy.name} • {formatCurrency(approval.expense.amount, approval.expense.currency)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-slate-400 text-sm">Step {approval.stepOrder}</p>
                    <p className="text-slate-400 text-xs">{approval.approver.name}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};