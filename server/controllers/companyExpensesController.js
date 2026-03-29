import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Get all company expenses with advanced filtering
export const getCompanyExpenses = async (req, res) => {
  try {
    const {
      status,
      category,
      userId,
      dateFrom,
      dateTo,
      currency,
      amountMin,
      amountMax,
      search,
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const companyId = req.user.companyId;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Build where clause
    const where = { companyId };

    if (status && status !== 'all') {
      where.status = status;
    }

    if (category && category !== 'all') {
      where.category = category;
    }

    if (userId && userId !== 'all') {
      where.submittedById = parseInt(userId);
    }

    if (currency && currency !== 'all') {
      where.currency = currency;
    }

    if (dateFrom || dateTo) {
      where.date = {};
      if (dateFrom) {
        where.date.gte = new Date(dateFrom);
      }
      if (dateTo) {
        where.date.lte = new Date(dateTo);
      }
    }

    if (amountMin || amountMax) {
      where.amountInCompanyCurrency = {};
      if (amountMin) {
        where.amountInCompanyCurrency.gte = parseFloat(amountMin);
      }
      if (amountMax) {
        where.amountInCompanyCurrency.lte = parseFloat(amountMax);
      }
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { submittedBy: { name: { contains: search, mode: 'insensitive' } } },
        { submittedBy: { email: { contains: search, mode: 'insensitive' } } }
      ];
    }

    // Build order clause
    const orderBy = {};
    orderBy[sortBy] = sortOrder;

    // Execute queries in parallel
    const [expenses, totalCount, uniqueUsers, uniqueCategories, uniqueCurrencies] = await Promise.all([
      // Get expenses with pagination
      prisma.expense.findMany({
        where,
        include: {
          submittedBy: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true
            }
          },
          approvals: {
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
          }
        },
        orderBy,
        skip,
        take: parseInt(limit)
      }),

      // Get total count
      prisma.expense.count({ where }),

      // Get unique users for filter
      prisma.user.findMany({
        where: { companyId },
        select: {
          id: true,
          name: true,
          email: true,
          role: true
        },
        orderBy: { name: 'asc' }
      }),

      // Get unique categories
      prisma.expense.groupBy({
        by: ['category'],
        where: { companyId },
        _count: { category: true },
        orderBy: { _count: { category: 'desc' } }
      }),

      // Get unique currencies
      prisma.expense.groupBy({
        by: ['currency'],
        where: { companyId },
        _count: { currency: true },
        orderBy: { _count: { currency: 'desc' } }
      })
    ]);

    // Calculate summary statistics
    const allExpensesForStats = await prisma.expense.findMany({
      where,
      select: {
        status: true,
        amountInCompanyCurrency: true,
        currency: true,
        amount: true
      }
    });

    const stats = {
      total: allExpensesForStats.length,
      totalAmount: allExpensesForStats.reduce((sum, exp) => sum + exp.amountInCompanyCurrency, 0),
      approved: allExpensesForStats.filter(exp => exp.status === 'APPROVED').length,
      approvedAmount: allExpensesForStats
        .filter(exp => exp.status === 'APPROVED')
        .reduce((sum, exp) => sum + exp.amountInCompanyCurrency, 0),
      rejected: allExpensesForStats.filter(exp => exp.status === 'REJECTED').length,
      rejectedAmount: allExpensesForStats
        .filter(exp => exp.status === 'REJECTED')
        .reduce((sum, exp) => sum + exp.amountInCompanyCurrency, 0),
      pending: allExpensesForStats.filter(exp => exp.status === 'PENDING' || exp.status === 'IN_REVIEW').length,
      pendingAmount: allExpensesForStats
        .filter(exp => exp.status === 'PENDING' || exp.status === 'IN_REVIEW')
        .reduce((sum, exp) => sum + exp.amountInCompanyCurrency, 0)
    };

    res.json({
      expenses,
      stats,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount,
        pages: Math.ceil(totalCount / parseInt(limit))
      },
      filters: {
        users: uniqueUsers,
        categories: uniqueCategories.map(cat => cat.category),
        currencies: uniqueCategories.map(curr => curr.currency)
      }
    });

  } catch (error) {
    console.error('Get company expenses error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to fetch company expenses'
    });
  }
};

// Get expense details with full audit trail
export const getExpenseDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const companyId = req.user.companyId;

    const expense = await prisma.expense.findFirst({
      where: {
        id: parseInt(id),
        companyId
      },
      include: {
        submittedBy: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true
          }
        },
        approvals: {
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
        }
      }
    });

    if (!expense) {
      return res.status(404).json({
        error: 'Expense not found',
        message: 'Expense not found or access denied'
      });
    }

    // Get audit trail (notifications related to this expense)
    const auditTrail = await prisma.notification.findMany({
      where: {
        companyId,
        OR: [
          { title: { contains: expense.title, mode: 'insensitive' } },
          { message: { contains: expense.title, mode: 'insensitive' } }
        ]
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    res.json({
      expense,
      auditTrail
    });

  } catch (error) {
    console.error('Get expense details error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to fetch expense details'
    });
  }
};

// Bulk update expenses
export const bulkUpdateExpenses = async (req, res) => {
  try {
    const { expenseIds, updates } = req.body;
    const companyId = req.user.companyId;

    if (!expenseIds || !Array.isArray(expenseIds) || expenseIds.length === 0) {
      return res.status(400).json({
        error: 'Invalid expense IDs',
        message: 'Please provide valid expense IDs'
      });
    }

    // Verify all expenses belong to the company
    const expenses = await prisma.expense.findMany({
      where: {
        id: { in: expenseIds },
        companyId
      }
    });

    if (expenses.length !== expenseIds.length) {
      return res.status(404).json({
        error: 'Expenses not found',
        message: 'Some expenses not found or access denied'
      });
    }

    // Perform bulk update
    const result = await prisma.expense.updateMany({
      where: {
        id: { in: expenseIds },
        companyId
      },
      data: {
        ...updates,
        updatedAt: new Date()
      }
    });

    // Create notifications for affected users
    const affectedUsers = [...new Set(expenses.map(exp => exp.submittedById))];
    
    for (const userId of affectedUsers) {
      await prisma.notification.create({
        data: {
          userId,
          title: 'Expense Updated',
          message: `${expenseIds.length} of your expenses have been updated by an administrator.`,
          type: 'INFO',
          link: '/employee/expenses'
        }
      });
    }

    res.json({
      updated: result.count,
      message: `Successfully updated ${result.count} expenses`
    });

  } catch (error) {
    console.error('Bulk update expenses error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to bulk update expenses'
    });
  }
};

// Export expenses data
export const exportExpenses = async (req, res) => {
  try {
    const {
      format = 'csv',
      status,
      category,
      userId,
      dateFrom,
      dateTo,
      search
    } = req.query;

    const companyId = req.user.companyId;

    // Build where clause (similar to getCompanyExpenses)
    const where = { companyId };

    if (status && status !== 'all') {
      where.status = status;
    }

    if (category && category !== 'all') {
      where.category = category;
    }

    if (userId && userId !== 'all') {
      where.submittedById = parseInt(userId);
    }

    if (dateFrom || dateTo) {
      where.date = {};
      if (dateFrom) {
        where.date.gte = new Date(dateFrom);
      }
      if (dateTo) {
        where.date.lte = new Date(dateTo);
      }
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { submittedBy: { name: { contains: search, mode: 'insensitive' } } },
        { submittedBy: { email: { contains: search, mode: 'insensitive' } } }
      ];
    }

    // Fetch expenses for export
    const expenses = await prisma.expense.findMany({
      where,
      include: {
        submittedBy: {
          select: {
            name: true,
            email: true
          }
        },
        approvals: {
          include: {
            approver: {
              select: {
                name: true,
                email: true
              }
            }
          },
          orderBy: {
            stepOrder: 'asc'
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    if (format === 'csv') {
      // Generate CSV
      const headers = [
        'ID',
        'Title',
        'Amount',
        'Currency',
        'Amount in Company Currency',
        'Category',
        'Status',
        'Date',
        'Submitted By',
        'Submitter Email',
        'Description',
        'Created At',
        'Updated At',
        'Approval Steps',
        'Rejection Reason'
      ];

      const csvData = [
        headers.join(','),
        ...expenses.map(expense => {
          const approvalSteps = expense.approvals
            .map(app => `Step ${app.stepOrder}: ${app.approver.name} (${app.status})`)
            .join('; ');

          return [
            expense.id,
            `"${expense.title.replace(/"/g, '""')}"`,
            expense.amount,
            expense.currency,
            expense.amountInCompanyCurrency,
            expense.category,
            expense.status,
            expense.date,
            `"${expense.submittedBy.name.replace(/"/g, '""')}"`,
            `"${expense.submittedBy.email.replace(/"/g, '""')}"`,
            `"${(expense.description || '').replace(/"/g, '""')}"`,
            expense.createdAt,
            expense.updatedAt,
            `"${approvalSteps.replace(/"/g, '""')}"`,
            `"${(expense.rejectionReason || '').replace(/"/g, '""')}"`
          ].join(',');
        })
      ].join('\n');

      // Set headers for CSV download
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="company_expenses_${new Date().toISOString().split('T')[0]}.csv"`);
      res.send(csvData);

    } else if (format === 'json') {
      // Generate JSON
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="company_expenses_${new Date().toISOString().split('T')[0]}.json"`);
      res.json({
        exportDate: new Date().toISOString(),
        totalExpenses: expenses.length,
        expenses: expenses.map(expense => ({
          id: expense.id,
          title: expense.title,
          amount: expense.amount,
          currency: expense.currency,
          amountInCompanyCurrency: expense.amountInCompanyCurrency,
          category: expense.category,
          status: expense.status,
          date: expense.date,
          submittedBy: expense.submittedBy,
          description: expense.description,
          rejectionReason: expense.rejectionReason,
          createdAt: expense.createdAt,
          updatedAt: expense.updatedAt,
          approvals: expense.approvals
        }))
      });

    } else {
      res.status(400).json({
        error: 'Invalid format',
        message: 'Supported formats: csv, json'
      });
    }

  } catch (error) {
    console.error('Export expenses error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to export expenses'
    });
  }
};