import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Initialize approval chain for a new expense
 * This function creates the approval workflow based on company rules
 */
export const initializeApprovalChain = async (expenseId) => {
  try {
    // Fetch expense with submitter details
    const expense = await prisma.expense.findUnique({
      where: { id: expenseId },
      include: {
        submittedBy: {
          include: {
            manager: true
          }
        },
        company: true
      }
    });

    if (!expense) {
      throw new Error('Expense not found');
    }

    // Find the active approval rule for the company
    const approvalRule = await prisma.approvalRule.findFirst({
      where: {
        companyId: expense.companyId,
        isActive: true
      },
      include: {
        steps: {
          orderBy: {
            stepOrder: 'asc'
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // If no active rule exists, auto-approve the expense
    if (!approvalRule) {
      await prisma.expense.update({
        where: { id: expenseId },
        data: { 
          status: 'APPROVED',
          updatedAt: new Date()
        }
      });

      // Notify submitter about auto-approval
      await prisma.notification.create({
        data: {
          userId: expense.submittedById,
          title: 'Expense Auto-Approved',
          message: `Your expense "${expense.title}" of ${expense.amount} ${expense.currency} has been automatically approved.`,
          type: 'SUCCESS',
          link: '/employee/expenses'
        }
      });

      return { autoApproved: true };
    }

    // Fetch all approval steps for this rule
    const approvalSteps = approvalRule.steps;

    if (approvalSteps.length === 0) {
      throw new Error('No approval steps found in the rule');
    }

    // Create approval records for each step
    const approvalRecords = [];
    for (const step of approvalSteps) {
      let approverId = step.approverId;

      // If this is a manager step, use the submitter's manager
      if (step.isManagerStep) {
        if (expense.submittedBy.managerId) {
          approverId = expense.submittedBy.managerId;
        } else {
          // Skip this step if no manager is assigned
          console.warn(`Skipping manager step for expense ${expenseId} - no manager assigned`);
          continue;
        }
      }

      const approvalRecord = {
        expenseId,
        approverId,
        stepOrder: step.stepOrder,
        status: step.stepOrder === 1 ? 'PENDING' : 'WAITING'
      };

      approvalRecords.push(approvalRecord);
    }

    // Create all approval records
    await prisma.expenseApproval.createMany({
      data: approvalRecords
    });

    // Get the first approver
    const firstApproval = approvalRecords.find(record => record.status === 'PENDING');
    
    if (firstApproval) {
      // Create notification for the first approver
      await prisma.notification.create({
        data: {
          userId: firstApproval.approverId,
          title: 'New Expense Awaiting Your Approval',
          message: `${expense.submittedBy.name} submitted a ${expense.category} expense of ${expense.amount} ${expense.currency} — "${expense.title}"`,
          type: 'INFO',
          link: '/manager/queue'
        }
      });
    }

    // Update expense status to IN_REVIEW
    await prisma.expense.update({
      where: { id: expenseId },
      data: { 
        status: 'IN_REVIEW',
        updatedAt: new Date()
      }
    });

    // Create notification for submitter
    await prisma.notification.create({
      data: {
        userId: expense.submittedById,
        title: 'Expense Under Review',
        message: `Your expense "${expense.title}" is now pending approval.`,
        type: 'INFO',
        link: '/employee/expenses'
      }
    });

    return { 
      approvalStarted: true,
      totalSteps: approvalRecords.length,
      firstApproverId: firstApproval?.approverId
    };

  } catch (error) {
    console.error('Error initializing approval chain:', error);
    throw error;
  }
};

/**
 * Process an approval action (approve/reject)
 * This handles the core approval workflow logic
 */
export const processApprovalAction = async (expenseApprovalId, action, comment, actingUserId) => {
  try {
    // Fetch the expense approval with full details
    const expenseApproval = await prisma.expenseApproval.findUnique({
      where: { id: expenseApprovalId },
      include: {
        expense: {
          include: {
            submittedBy: true,
            company: true
          }
        },
        approver: true
      }
    });

    if (!expenseApproval) {
      throw new Error('Expense approval not found');
    }

    // Verify the acting user is the assigned approver
    if (expenseApproval.approverId !== actingUserId) {
      throw new Error('You are not authorized to approve this expense');
    }

    // Verify the approval is still pending
    if (expenseApproval.status !== 'PENDING') {
      throw new Error('This approval has already been processed');
    }

    // Update this approval record
    await prisma.expenseApproval.update({
      where: { id: expenseApprovalId },
      data: {
        status: action,
        comment,
        actedAt: new Date()
      }
    });

    const expense = expenseApproval.expense;

    // Handle REJECTION
    if (action === 'REJECTED') {
      // Update expense status to REJECTED
      await prisma.expense.update({
        where: { id: expense.id },
        data: {
          status: 'REJECTED',
          rejectionReason: comment,
          updatedAt: new Date()
        }
      });

      // Cancel all remaining approvals
      await prisma.expenseApproval.updateMany({
        where: {
          expenseId: expense.id,
          status: { in: ['PENDING', 'WAITING'] }
        },
        data: {
          status: 'CANCELLED'
        }
      });

      // Notify submitter about rejection
      await prisma.notification.create({
        data: {
          userId: expense.submittedById,
          title: 'Expense Rejected',
          message: `Your expense "${expense.title}" was rejected at step ${expenseApproval.stepOrder}. Reason: ${comment}`,
          type: 'WARNING',
          link: '/employee/expenses'
        }
      });

      return { 
        action: 'REJECTED',
        expenseId: expense.id,
        stepOrder: expenseApproval.stepOrder
      };
    }

    // Handle APPROVAL
    if (action === 'APPROVED') {
      // Fetch the approval rule to understand the logic
      const approvalRule = await prisma.approvalRule.findFirst({
        where: {
          companyId: expense.companyId,
          isActive: true
        },
        include: {
          steps: {
            orderBy: {
              stepOrder: 'asc'
            }
          }
        }
      });

      if (!approvalRule) {
        throw new Error('No active approval rule found');
      }

      const ruleType = approvalRule.ruleType;

      // Get all approvals for this expense
      const allApprovals = await prisma.expenseApproval.findMany({
        where: { expenseId: expense.id },
        orderBy: { stepOrder: 'asc' }
      });

      const approvedCount = allApprovals.filter(a => a.status === 'APPROVED').length;
      const totalCount = allApprovals.length;

      let shouldApproveExpense = false;

      if (ruleType === 'SEQUENTIAL') {
        // Sequential: approve only if all steps are approved
        shouldApproveExpense = approvedCount === totalCount;

        // If not fully approved, notify next approver
        if (!shouldApproveExpense) {
          const nextStep = expenseApproval.stepOrder + 1;
          const nextApproval = allApprovals.find(a => a.stepOrder === nextStep);

          if (nextApproval) {
            await prisma.expenseApproval.update({
              where: { id: nextApproval.id },
              data: { status: 'PENDING' }
            });

            // Notify next approver
            await prisma.notification.create({
              data: {
                userId: nextApproval.approverId,
                title: 'Expense Awaiting Your Approval',
                message: `${expense.submittedBy.name} submitted a ${expense.category} expense of ${expense.amount} ${expense.currency} — "${expense.title}"`,
                type: 'INFO',
                link: '/manager/queue'
              }
            });
          }
        }
      } else if (ruleType === 'CONDITIONAL') {
        // Conditional: approve based on percentage threshold or specific approver
        const percentageThreshold = approvalRule.percentageThreshold;
        const specificApproverId = approvalRule.specificApproverId;

        // Check if specific approver approved
        if (specificApproverId && actingUserId === specificApproverId) {
          shouldApproveExpense = true;
        } else if (percentageThreshold) {
          // Check if percentage threshold is met
          const approvalPercentage = (approvedCount / totalCount) * 100;
          shouldApproveExpense = approvalPercentage >= percentageThreshold;
        } else {
          // Default: require all approvals
          shouldApproveExpense = approvedCount === totalCount;
        }

        // If not approved yet, notify next waiting approver
        if (!shouldApproveExpense) {
          const nextApproval = allApprovals.find(a => a.status === 'WAITING');
          
          if (nextApproval) {
            await prisma.expenseApproval.update({
              where: { id: nextApproval.id },
              data: { status: 'PENDING' }
            });

            // Notify next approver
            await prisma.notification.create({
              data: {
                userId: nextApproval.approverId,
                title: 'Expense Awaiting Your Approval',
                message: `${expense.submittedBy.name} submitted a ${expense.category} expense of ${expense.amount} ${expense.currency} — "${expense.title}"`,
                type: 'INFO',
                link: '/manager/queue'
              }
            });
          }
        }
      } else if (ruleType === 'HYBRID') {
        // Hybrid: apply both conditions with OR logic
        const percentageThreshold = approvalRule.percentageThreshold;
        const specificApproverId = approvalRule.specificApproverId;

        // Check if specific approver approved
        const specificApproverApproved = specificApproverId && actingUserId === specificApproverId;
        
        // Check if percentage threshold is met
        let percentageMet = false;
        if (percentageThreshold) {
          const approvalPercentage = (approvedCount / totalCount) * 100;
          percentageMet = approvalPercentage >= percentageThreshold;
        }

        // Hybrid: approve if either condition is met
        shouldApproveExpense = specificApproverApproved || percentageMet;

        // If not approved yet, notify next waiting approver
        if (!shouldApproveExpense) {
          const nextApproval = allApprovals.find(a => a.status === 'WAITING');
          
          if (nextApproval) {
            await prisma.expenseApproval.update({
              where: { id: nextApproval.id },
              data: { status: 'PENDING' }
            });

            // Notify next approver
            await prisma.notification.create({
              data: {
                userId: nextApproval.approverId,
                title: 'Expense Awaiting Your Approval',
                message: `${expense.submittedBy.name} submitted a ${expense.category} expense of ${expense.amount} ${expense.currency} — "${expense.title}"`,
                type: 'INFO',
                link: '/manager/queue'
              }
            });
          }
        }
      }

      // Final approval
      if (shouldApproveExpense) {
        // Update expense status to APPROVED
        await prisma.expense.update({
          where: { id: expense.id },
          data: {
            status: 'APPROVED',
            updatedAt: new Date()
          }
        });

        // Cancel any remaining waiting approvals
        await prisma.expenseApproval.updateMany({
          where: {
            expenseId: expense.id,
            status: { in: ['WAITING', 'PENDING'] }
          },
          data: {
            status: 'CANCELLED'
          }
        });

        // Notify submitter about approval
        await prisma.notification.create({
          data: {
            userId: expense.submittedById,
            title: '🎉 Expense Approved!',
            message: `Your ${expense.category} expense of ${expense.amount} ${expense.currency} has been fully approved.`,
            type: 'SUCCESS',
            link: '/employee/expenses'
          }
        });

        return { 
          action: 'APPROVED',
          expenseId: expense.id,
          fullyApproved: true,
          stepOrder: expenseApproval.stepOrder
        };
      } else {
        return { 
          action: 'APPROVED',
          expenseId: expense.id,
          fullyApproved: false,
          stepOrder: expenseApproval.stepOrder,
          nextApproverNotified: true
        };
      }
    }

  } catch (error) {
    console.error('Error processing approval action:', error);
    throw error;
  }
};