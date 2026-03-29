import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Get comprehensive dashboard analytics
export const getDashboardAnalytics = async (req, res) => {
  try {
    const companyId = req.user.companyId;

    // Get date ranges for comparison
    const now = new Date();
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
    const thisQuarterStart = new Date(
      now.getFullYear(),
      Math.floor(now.getMonth() / 3) * 3,
      1
    );
    const lastQuarterStart = new Date(
      now.getFullYear(),
      Math.floor(now.getMonth() / 3) * 3 - 3,
      1
    );
    const lastQuarterEnd = new Date(
      now.getFullYear(),
      Math.floor(now.getMonth() / 3) * 3,
      0
    );

    // Parallel data fetching for better performance
    const [
      totalExpenses,
      thisMonthExpenses,
      lastMonthExpenses,
      thisQuarterExpenses,
      lastQuarterExpenses,
      userStats,
      approvalStats,
      categoryStats,
      currencyStats,
      recentExpenses,
      pendingApprovals,
      monthlyTrend
    ] = await Promise.all([
      // Total expenses for company
      prisma.expense.findMany({
        where: { companyId },
        include: {
          submittedBy: {
            select: { id: true, name: true, email: true, role: true }
          }
        }
      }),

      // This month expenses
      prisma.expense.findMany({
        where: {
          companyId,
          date: { gte: thisMonthStart }
        }
      }),

      // Last month expenses
      prisma.expense.findMany({
        where: {
          companyId,
          date: { gte: lastMonthStart, lte: lastMonthEnd }
        }
      }),

      // This quarter expenses
      prisma.expense.findMany({
        where: {
          companyId,
          date: { gte: thisQuarterStart }
        }
      }),

      // Last quarter expenses
      prisma.expense.findMany({
        where: {
          companyId,
          date: { gte: lastQuarterStart, lte: lastQuarterEnd }
        }
      }),

      // User statistics
      prisma.user.findMany({
        where: { companyId },
        include: {
          submittedExpenses: {
            select: {
              id: true,
              amount: true,
              status: true,
              currency: true,
              amountInCompanyCurrency: true
            }
          }
        }
      }),

      // Approval statistics
      prisma.expenseApproval.findMany({
        where: {
          expense: { companyId }
        },
        include: {
          expense: {
            select: {
              id: true,
              amount: true,
              status: true,
              amountInCompanyCurrency: true,
              category: true
            }
          },
          approver: {
            select: { id: true, name: true, email: true }
          }
        }
      }),

      // Category breakdown
      prisma.expense.groupBy({
        by: ['category'],
        where: { companyId },
        _count: { id: true },
        _sum: { amount: true, amountInCompanyCurrency: true }
      }),

      // Currency breakdown
      prisma.expense.groupBy({
        by: ['currency'],
        where: { companyId },
        _count: { id: true },
        _sum: { amount: true, amountInCompanyCurrency: true }
      }),

      // Recent expenses
      prisma.expense.findMany({
        where: { companyId },
        include: {
          submittedBy: {
            select: { id: true, name: true, email: true }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: 10
      }),

      // Pending approvals
      prisma.expenseApproval.findMany({
        where: {
          status: 'PENDING',
          expense: { companyId }
        },
        include: {
          expense: {
            include: {
              submittedBy: {
                select: { id: true, name: true, email: true }
              }
            }
          },
          approver: {
            select: { id: true, name: true, email: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),

      // Monthly trend for last 12 months
      prisma.$queryRaw`
        SELECT 
          strftime('%Y-%m', date) as month,
          COUNT(*) as count,
          SUM(amount) as totalAmount,
          SUM(amountInCompanyCurrency) as totalInCompany,
          COUNT(CASE WHEN status = 'APPROVED' THEN 1 END) as approved,
          COUNT(CASE WHEN status = 'REJECTED' THEN 1 END) as rejected,
          COUNT(CASE WHEN status = 'PENDING' OR status = 'IN_REVIEW' THEN 1 END) as pending
        FROM Expense 
        WHERE companyId = ${companyId}
          AND date >= date('now', '-12 months')
        GROUP BY strftime('%Y-%m', date)
        ORDER BY month ASC
      `
    ]);

    // Calculate key metrics
    const totalAmount = totalExpenses.reduce((sum, exp) => sum + exp.amountInCompanyCurrency, 0);
    const thisMonthAmount = thisMonthExpenses.reduce((sum, exp) => sum + exp.amountInCompanyCurrency, 0);
    const lastMonthAmount = lastMonthExpenses.reduce((sum, exp) => sum + exp.amountInCompanyCurrency, 0);
    const thisQuarterAmount = thisQuarterExpenses.reduce((sum, exp) => sum + exp.amountInCompanyCurrency, 0);
    const lastQuarterAmount = lastQuarterExpenses.reduce((sum, exp) => sum + exp.amountInCompanyCurrency, 0);

    // Calculate growth rates
    const monthlyGrowth = lastMonthAmount > 0
      ? ((thisMonthAmount - lastMonthAmount) / lastMonthAmount) * 100
      : 0;
    const quarterlyGrowth = lastQuarterAmount > 0
      ? ((thisQuarterAmount - lastQuarterAmount) / lastQuarterAmount) * 100
      : 0;

    // Status breakdown
    const statusBreakdown = {
      total: totalExpenses.length,
      approved: totalExpenses.filter(exp => exp.status === 'APPROVED').length,
      rejected: totalExpenses.filter(exp => exp.status === 'REJECTED').length,
      pending: totalExpenses.filter(exp => exp.status === 'PENDING' || exp.status === 'IN_REVIEW').length,
      inReview: totalExpenses.filter(exp => exp.status === 'IN_REVIEW').length
    };

    // Financial breakdown
    const financialBreakdown = {
      totalAmount,
      approvedAmount: totalExpenses.filter(exp => exp.status === 'APPROVED')
        .reduce((sum, exp) => sum + exp.amountInCompanyCurrency, 0),
      rejectedAmount: totalExpenses.filter(exp => exp.status === 'REJECTED')
        .reduce((sum, exp) => sum + exp.amountInCompanyCurrency, 0),
      pendingAmount: totalExpenses.filter(exp => exp.status === 'PENDING' || exp.status === 'IN_REVIEW')
        .reduce((sum, exp) => sum + exp.amountInCompanyCurrency, 0)
    };

    // User analytics
    const userAnalytics = userStats.map(user => ({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      totalExpenses: user.submittedExpenses.length,
      totalAmount: user.submittedExpenses.reduce((sum, exp) => sum + exp.amountInCompanyCurrency, 0),
      approvedExpenses: user.submittedExpenses.filter(exp => exp.status === 'APPROVED').length,
      rejectedExpenses: user.submittedExpenses.filter(exp => exp.status === 'REJECTED').length,
      pendingExpenses: user.submittedExpenses.filter(exp => exp.status === 'PENDING' || exp.status === 'IN_REVIEW').length
    })).sort((a, b) => b.totalAmount - a.totalAmount);

    // Approver analytics
    const approverAnalytics = approvalStats.reduce((acc, approval) => {
      const approverId = approval.approver.id;
      if (!acc[approverId]) {
        acc[approverId] = {
          id: approval.approver.id,
          name: approval.approver.name,
          email: approval.approver.email,
          totalApprovals: 0,
          approved: 0,
          rejected: 0,
          pending: 0,
          totalAmount: 0
        };
      }

      acc[approverId].totalApprovals++;
      acc[approverId].totalAmount += approval.expense.amountInCompanyCurrency;

      if (approval.status === 'APPROVED') acc[approverId].approved++;
      else if (approval.status === 'REJECTED') acc[approverId].rejected++;
      else if (approval.status === 'PENDING') acc[approverId].pending++;

      return acc;
    }, {});

    // Format category stats
    const categoryAnalytics = categoryStats.map(cat => ({
      category: cat.category,
      count: cat._count.id,
      totalAmount: cat._sum.amount || 0,
      totalInCompanyCurrency: cat._sum.amountInCompanyCurrency || 0
    })).sort((a, b) => b.totalInCompanyCurrency - a.totalInCompanyCurrency);

    // Format currency stats
    const currencyAnalytics = currencyStats.map(curr => ({
      currency: curr.currency,
      count: curr._count.id,
      totalAmount: curr._sum.amount || 0,
      totalInCompanyCurrency: curr._sum.amountInCompanyCurrency || 0
    }));

    // Format monthly trend
    const formattedMonthlyTrend = monthlyTrend.map(row => ({
      month: row.month,
      count: parseInt(row.count),
      totalAmount: parseFloat(row.totalAmount || 0),
      totalInCompanyCurrency: parseFloat(row.totalInCompany || 0),
      approved: parseInt(row.approved),
      rejected: parseInt(row.rejected),
      pending: parseInt(row.pending)
    }));

    res.json({
      overview: {
        totalExpenses: statusBreakdown.total,
        totalAmount,
        monthlyGrowth: Math.round(monthlyGrowth * 10) / 10,
        quarterlyGrowth: Math.round(quarterlyGrowth * 10) / 10,
        thisMonthAmount,
        lastMonthAmount
      },
      statusBreakdown,
      financialBreakdown,
      userAnalytics,
      approverAnalytics: Object.values(approverAnalytics),
      categoryAnalytics,
      currencyAnalytics,
      monthlyTrend: formattedMonthlyTrend,
      recentExpenses: recentExpenses.map(exp => ({
        id: exp.id,
        title: exp.title,
        amount: exp.amount,
        currency: exp.currency,
        amountInCompanyCurrency: exp.amountInCompanyCurrency,
        category: exp.category,
        status: exp.status,
        date: exp.date,
        submittedBy: exp.submittedBy
      })),
      pendingApprovals: pendingApprovals.map(approval => ({
        id: approval.id,
        expense: {
          id: approval.expense.id,
          title: approval.expense.title,
          amount: approval.expense.amount,
          currency: approval.expense.currency,
          category: approval.expense.category,
          submittedBy: approval.expense.submittedBy
        },
        approver: approval.approver,
        stepOrder: approval.stepOrder,
        createdAt: approval.createdAt
      }))
    });

  } catch (error) {
    console.error('Get dashboard analytics error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to fetch dashboard analytics'
    });
  }
};

// Get detailed expense analytics
export const getExpenseAnalytics = async (req, res) => {
  try {
    const { startDate, endDate, category, userId, status } = req.query;
    const companyId = req.user.companyId;

    // Build where clause
    const where = { companyId };

    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate);
      if (endDate) where.date.lte = new Date(endDate);
    }

    if (category && category !== 'all') {
      where.category = category;
    }

    if (userId && userId !== 'all') {
      where.submittedById = parseInt(userId);
    }

    if (status && status !== 'all') {
      where.status = status;
    }

    // Fetch filtered expenses
    const expenses = await prisma.expense.findMany({
      where,
      include: {
        submittedBy: {
          select: { id: true, name: true, email: true, role: true }
        },
        approvals: {
          include: {
            approver: {
              select: { id: true, name: true, email: true }
            }
          }
        }
      },
      orderBy: { date: 'desc' }
    });

    // Calculate analytics
    const analytics = {
      summary: {
        total: expenses.length,
        totalAmount: expenses.reduce((sum, exp) => sum + exp.amountInCompanyCurrency, 0),
        approved: expenses.filter(exp => exp.status === 'APPROVED').length,
        rejected: expenses.filter(exp => exp.status === 'REJECTED').length,
        pending: expenses.filter(exp => exp.status === 'PENDING' || exp.status === 'IN_REVIEW').length
      },
      expenses: expenses.map(exp => ({
        id: exp.id,
        title: exp.title,
        amount: exp.amount,
        currency: exp.currency,
        amountInCompanyCurrency: exp.amountInCompanyCurrency,
        category: exp.category,
        status: exp.status,
        date: exp.date,
        description: exp.description,
        submittedBy: exp.submittedBy,
        approvals: exp.approvals,
        createdAt: exp.createdAt,
        updatedAt: exp.updatedAt
      }))
    };

    res.json(analytics);

  } catch (error) {
    console.error('Get expense analytics error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to fetch expense analytics'
    });
  }
};