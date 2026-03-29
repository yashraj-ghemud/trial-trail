import { PrismaClient } from '@prisma/client';
import { initializeApprovalChain, processApprovalAction } from '../services/approvalEngine.js';

const prisma = new PrismaClient();

// Get approval queue for current user (manager)
export const getApprovalQueue = async (req, res) => {
  try {
    const { status = 'PENDING', page = 1, limit = 20 } = req.query;

    // Build where clause
    const where = {
      approverId: req.user.userId,
      status: status === 'all' ? undefined : status
    };

    // Get approvals with pagination
    const [approvals, totalCount] = await Promise.all([
      prisma.expenseApproval.findMany({
        where,
        include: {
          expense: {
            include: {
              submittedBy: {
                select: {
                  id: true,
                  name: true,
                  email: true
                }
              }
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        },
        skip: (parseInt(page) - 1) * parseInt(limit),
        take: parseInt(limit)
      }),
      prisma.expenseApproval.count({ where })
    ]);

    // Calculate stats
    const allApprovals = await prisma.expenseApproval.findMany({
      where: { approverId: req.user.userId }
    });

    const stats = {
      total: allApprovals.length,
      pending: allApprovals.filter(a => a.status === 'PENDING').length,
      approved: allApprovals.filter(a => a.status === 'APPROVED').length,
      rejected: allApprovals.filter(a => a.status === 'REJECTED').length,
      waiting: allApprovals.filter(a => a.status === 'WAITING').length
    };

    res.json({
      approvals,
      stats,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount,
        pages: Math.ceil(totalCount / parseInt(limit))
      }
    });

  } catch (error) {
    console.error('Get approval queue error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to fetch approval queue'
    });
  }
};

// Process approval action (approve/reject)
export const processApproval = async (req, res) => {
  try {
    const { id } = req.params;
    const { action, comment } = req.body;

    // Validate action
    if (!['APPROVED', 'REJECTED'].includes(action)) {
      return res.status(400).json({
        error: 'Invalid action',
        message: 'Action must be APPROVED or REJECTED'
      });
    }

    // Validate comment for rejection
    if (action === 'REJECTED' && !comment?.trim()) {
      return res.status(400).json({
        error: 'Comment required',
        message: 'Please provide a reason for rejection'
      });
    }

    // Process the approval action
    const result = await processApprovalAction(parseInt(id), action, comment, req.user.userId);

    res.json({
      ...result,
      message: `Expense ${action.toLowerCase()} successfully`
    });

  } catch (error) {
    console.error('Process approval error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message || 'Failed to process approval'
    });
  }
};

// Get approval timeline for an expense
export const getApprovalTimeline = async (req, res) => {
  try {
    const { expenseId } = req.params;

    // Verify user has access to this expense
    const expense = await prisma.expense.findFirst({
      where: {
        id: parseInt(expenseId),
        companyId: req.user.companyId
      }
    });

    if (!expense) {
      return res.status(404).json({
        error: 'Expense not found',
        message: 'Expense not found or access denied'
      });
    }

    // Get all approval steps for this expense
    const approvals = await prisma.expenseApproval.findMany({
      where: { expenseId: parseInt(expenseId) },
      include: {
        approver: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        stepOrder: 'asc'
      }
    });

    // Get approval rule for context
    const approvalRule = await prisma.approvalRule.findFirst({
      where: {
        companyId: req.user.companyId,
        isActive: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    res.json({
      approvals,
      ruleType: approvalRule?.ruleType || 'SEQUENTIAL',
      expenseStatus: expense.status
    });

  } catch (error) {
    console.error('Get approval timeline error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to fetch approval timeline'
    });
  }
};

// Initialize approval chain for an expense (internal use)
export const triggerApprovalChain = async (req, res) => {
  try {
    const { expenseId } = req.body;

    const result = await initializeApprovalChain(expenseId);

    res.json({
      ...result,
      message: 'Approval chain initialized successfully'
    });

  } catch (error) {
    console.error('Trigger approval chain error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message || 'Failed to initialize approval chain'
    });
  }
};