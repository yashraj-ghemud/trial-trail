import React from 'react';
import { motion } from 'framer-motion';
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  User, 
  Calendar,
  MessageSquare,
  ArrowRight
} from 'lucide-react';
import { formatDate, timeAgo } from '../../lib/utils';

interface ApprovalStep {
  id: number;
  stepOrder: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'WAITING' | 'CANCELLED';
  approver: {
    id: number;
    name: string;
    email: string;
  };
  comment?: string;
  actedAt?: string;
  createdAt: string;
}

interface ApprovalTimelineProps {
  approvals: ApprovalStep[];
  ruleType: 'SEQUENTIAL' | 'CONDITIONAL' | 'HYBRID';
  expenseStatus: string;
}

const TimelineStep: React.FC<{
  step: ApprovalStep;
  isLast: boolean;
}> = ({ step, isLast }) => {
  const getStatusIcon = () => {
    switch (step.status) {
      case 'APPROVED':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'REJECTED':
        return <XCircle className="w-5 h-5 text-red-500" />;
      case 'PENDING':
        return <Clock className="w-5 h-5 text-yellow-500 animate-pulse" />;
      case 'WAITING':
        return <Clock className="w-5 h-5 text-blue-500" />;
      case 'CANCELLED':
        return <XCircle className="w-5 h-5 text-gray-500" />;
      default:
        return <Clock className="w-5 h-5 text-gray-500" />;
    }
  };

  const getStatusColor = () => {
    switch (step.status) {
      case 'APPROVED':
        return 'border-green-500 bg-green-500/10';
      case 'REJECTED':
        return 'border-red-500 bg-red-500/10';
      case 'PENDING':
        return 'border-yellow-500 bg-yellow-500/10';
      case 'WAITING':
        return 'border-blue-500 bg-blue-500/10';
      case 'CANCELLED':
        return 'border-gray-500 bg-gray-500/10';
      default:
        return 'border-gray-500 bg-gray-500/10';
    }
  };

  const getStatusText = () => {
    switch (step.status) {
      case 'APPROVED':
        return 'Approved';
      case 'REJECTED':
        return 'Rejected';
      case 'PENDING':
        return 'Pending Approval';
      case 'WAITING':
        return 'Waiting';
      case 'CANCELLED':
        return 'Cancelled';
      default:
        return 'Unknown';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3, delay: step.stepOrder * 0.1 }}
      className="relative"
    >
      {/* Timeline Line */}
      {!isLast && (
        <div className="absolute left-6 top-12 w-0.5 h-full bg-slate-700"></div>
      )}

      {/* Step Circle */}
      <div className="flex items-start space-x-4">
        <div className={`relative z-10 w-12 h-12 rounded-full border-2 ${getStatusColor()} flex items-center justify-center`}>
          {getStatusIcon()}
        </div>

        {/* Step Content */}
        <div className="flex-1 pb-8">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-4">
            {/* Header */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-2">
                <span className="text-sm font-medium text-slate-400">Step {step.stepOrder}</span>
                <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                  step.status === 'APPROVED' ? 'bg-green-500/20 text-green-400' :
                  step.status === 'REJECTED' ? 'bg-red-500/20 text-red-400' :
                  step.status === 'PENDING' ? 'bg-yellow-500/20 text-yellow-400' :
                  step.status === 'WAITING' ? 'bg-blue-500/20 text-blue-400' :
                  'bg-gray-500/20 text-gray-400'
                }`}>
                  {getStatusText()}
                </span>
              </div>
              
              <div className="text-right">
                <p className="text-xs text-slate-500">
                  {step.actedAt ? timeAgo(step.actedAt) : timeAgo(step.createdAt)}
                </p>
              </div>
            </div>

            {/* Approver Info */}
            <div className="flex items-center space-x-3 mb-3">
              <div className="w-8 h-8 bg-indigo-500 rounded-full flex items-center justify-center">
                <User className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-sm font-medium text-white">{step.approver.name}</p>
                <p className="text-xs text-slate-400">{step.approver.email}</p>
              </div>
            </div>

            {/* Comment */}
            {step.comment && (
              <div className="flex items-start space-x-2 p-3 bg-slate-800 rounded-lg">
                <MessageSquare className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-slate-300">{step.comment}</p>
              </div>
            )}

            {/* Action Date */}
            {step.actedAt && (
              <div className="flex items-center space-x-2 text-xs text-slate-400">
                <Calendar className="w-3 h-3" />
                <span>Acted on {formatDate(step.actedAt)}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export const ApprovalTimeline: React.FC<ApprovalTimelineProps> = ({ 
  approvals, 
  ruleType, 
  expenseStatus 
}) => {
  const getRuleTypeDescription = () => {
    switch (ruleType) {
      case 'SEQUENTIAL':
        return 'Sequential - All steps must be approved in order';
      case 'CONDITIONAL':
        return 'Conditional - Approval based on percentage threshold or specific approver';
      case 'HYBRID':
        return 'Hybrid - Combination of sequential and conditional logic';
      default:
        return 'Unknown rule type';
    }
  };

  const getExpenseStatusColor = () => {
    switch (expenseStatus) {
      case 'APPROVED':
        return 'text-green-400 bg-green-500/10 border-green-500/30';
      case 'REJECTED':
        return 'text-red-400 bg-red-500/10 border-red-500/30';
      case 'IN_REVIEW':
        return 'text-blue-400 bg-blue-500/10 border-blue-500/30';
      case 'PENDING':
        return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30';
      default:
        return 'text-slate-400 bg-slate-500/10 border-slate-500/30';
    }
  };

  if (!approvals || approvals.length === 0) {
    return (
      <div className="text-center py-8">
        <Clock className="w-12 h-12 text-slate-500 mx-auto mb-4" />
        <p className="text-slate-400">No approval steps found</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-white mb-2">Approval Timeline</h2>
        <div className="flex items-center justify-between">
          <p className="text-slate-400">Track the approval progress</p>
          <div className={`px-3 py-1 rounded-full text-sm font-medium border ${getExpenseStatusColor()}`}>
            Status: {expenseStatus}
          </div>
        </div>
      </div>

      {/* Rule Type Info */}
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-4">
        <h3 className="text-sm font-semibold text-white mb-2">Approval Rule Type</h3>
        <p className="text-sm text-slate-300">{getRuleTypeDescription()}</p>
      </div>

      {/* Timeline */}
      <div className="relative">
        {approvals.map((step, index) => (
          <TimelineStep
            key={step.id}
            step={step}
            isLast={index === approvals.length - 1}
          />
        ))}
      </div>

      {/* Final Status */}
      {expenseStatus && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: approvals.length * 0.1 }}
          className="mt-8"
        >
          <div className={`text-center p-6 rounded-xl border-2 ${getExpenseStatusColor()}`}>
            {expenseStatus === 'APPROVED' && (
              <>
                <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
                <h3 className="text-xl font-bold text-green-400 mb-2">Expense Fully Approved</h3>
                <p className="text-green-300">All approval steps have been completed successfully</p>
              </>
            )}
            
            {expenseStatus === 'REJECTED' && (
              <>
                <XCircle className="w-12 h-12 text-red-500 mx-auto mb-3" />
                <h3 className="text-xl font-bold text-red-400 mb-2">Expense Rejected</h3>
                <p className="text-red-300">The expense was rejected during the approval process</p>
              </>
            )}
            
            {expenseStatus === 'IN_REVIEW' && (
              <>
                <Clock className="w-12 h-12 text-blue-500 mx-auto mb-3 animate-pulse" />
                <h3 className="text-xl font-bold text-blue-400 mb-2">Under Review</h3>
                <p className="text-blue-300">Expense is currently being reviewed</p>
              </>
            )}
            
            {expenseStatus === 'PENDING' && (
              <>
                <Clock className="w-12 h-12 text-yellow-500 mx-auto mb-3 animate-pulse" />
                <h3 className="text-xl font-bold text-yellow-400 mb-2">Pending Approval</h3>
                <p className="text-yellow-300">Waiting for approval process to begin</p>
              </>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
};