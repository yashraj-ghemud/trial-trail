import { PrismaClient } from '@prisma/client';
import axios from 'axios';
import { initializeApprovalChain } from '../services/approvalEngine.js';

const prisma = new PrismaClient();

// Exchange rate cache (in production, use Redis)
const exchangeRateCache = new Map();
const CACHE_DURATION = 60 * 60 * 1000; // 1 hour

// Get exchange rate with caching
const getExchangeRate = async (fromCurrency, toCurrency) => {
  if (fromCurrency === toCurrency) {
    return { rate: 1, cached: false };
  }

  const cacheKey = `${fromCurrency}-${toCurrency}`;
  const cached = exchangeRateCache.get(cacheKey);

  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return { rate: cached.rate, cached: true };
  }

  try {
    const response = await axios.get(`https://api.exchangerate-api.com/v4/latest/${fromCurrency}`);
    const rate = response.data.rates[toCurrency];

    if (rate) {
      exchangeRateCache.set(cacheKey, {
        rate,
        timestamp: Date.now()
      });
      return { rate, cached: false };
    }

    throw new Error('Exchange rate not found');
  } catch (error) {
    console.error('Exchange rate API error:', error);
    // Fallback rate (in production, you might want to use a different API or default rates)
    return { rate: 1, cached: false, error: true };
  }
};

// Get company's default currency
const getCompanyCurrency = async (companyId) => {
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { currency: true }
  });
  return company?.currency || 'USD';
};

// Create expense
export const createExpense = async (req, res) => {
  try {
    const {
      title,
      amount,
      currency,
      category,
      description,
      date,
      receiptUrl,
      receiptText
    } = req.body;

    // Validate required fields
    if (!title || !amount || !currency || !category || !date) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'Please provide title, amount, currency, category, and date'
      });
    }

    // Get company currency
    const companyCurrency = await getCompanyCurrency(req.user.companyId);

    // Get exchange rate
    const { rate: exchangeRate, error: rateError } = await getExchangeRate(currency, companyCurrency);

    if (rateError) {
      return res.status(400).json({
        error: 'Exchange rate error',
        message: 'Unable to get exchange rate. Please try again.'
      });
    }

    // Calculate converted amount
    const amountInCompanyCurrency = amount * exchangeRate;

    // Create expense
    const expense = await prisma.expense.create({
      data: {
        companyId: req.user.companyId,
        submittedById: req.user.userId,
        title,
        amount: parseFloat(amount),
        currency,
        amountInCompanyCurrency,
        exchangeRateUsed: exchangeRate,
        category,
        description,
        date: new Date(date),
        receiptUrl,
        receiptText,
        status: 'PENDING'
      }
    });

    // Create notification for submitter
    await prisma.notification.create({
      data: {
        userId: req.user.userId,
        title: 'Expense Submitted',
        message: `Your expense "${title}" of ${amount} ${currency} has been submitted for review.`,
        type: 'INFO',
        link: '/employee/expenses'
      }
    });

    // Initialize approval chain
    const approvalResult = await initializeApprovalChain(expense.id);

    // Create notification based on approval result
    if (approvalResult.autoApproved) {
      await prisma.notification.create({
        data: {
          userId: req.user.userId,
          title: 'Expense Auto-Approved',
          message: `Your expense "${title}" has been automatically approved.`,
          type: 'SUCCESS',
          link: '/employee/expenses'
        }
      });
    } else {
      await prisma.notification.create({
        data: {
          userId: req.user.userId,
          title: 'Expense Under Review',
          message: `Your expense "${title}" is now pending approval.`,
          type: 'INFO',
          link: '/employee/expenses'
        }
      });
    }

    res.status(201).json({
      expense,
      approvalResult,
      message: 'Expense submitted successfully'
    });

  } catch (error) {
    console.error('Create expense error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to create expense'
    });
  }
};

// Get exchange rate API endpoint
export const getExchangeRateEndpoint = async (req, res) => {
  try {
    const { from, to } = req.query;

    if (!from || !to) {
      return res.status(400).json({
        error: 'Missing parameters',
        message: 'Please provide from and to currency codes'
      });
    }

    const { rate, cached } = await getExchangeRate(from, to);

    res.json({
      from,
      to,
      rate,
      cached
    });

  } catch (error) {
    console.error('Get exchange rate error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to get exchange rate'
    });
  }
};

// Get user's expenses
export const getMyExpenses = async (req, res) => {
  try {
    const {
      status,
      category,
      dateFrom,
      dateTo,
      page = 1,
      limit = 20
    } = req.query;

    // Build where clause
    const where = {
      companyId: req.user.companyId,
      submittedById: req.user.userId
    };

    if (status && status !== 'all') {
      where.status = status;
    }

    if (category && category !== 'all') {
      where.category = category;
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

    // Get expenses with pagination
    const [expenses, totalCount] = await Promise.all([
      prisma.expense.findMany({
        where,
        include: {
          submittedBy: {
            select: {
              id: true,
              name: true,
              email: true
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
        orderBy: {
          createdAt: 'desc'
        },
        skip: (parseInt(page) - 1) * parseInt(limit),
        take: parseInt(limit)
      }),
      prisma.expense.count({ where })
    ]);

    // Calculate stats
    const allExpenses = await prisma.expense.findMany({
      where: {
        companyId: req.user.companyId,
        submittedById: req.user.userId
      }
    });

    const stats = {
      total: allExpenses.length,
      totalAmount: allExpenses.reduce((sum, exp) => sum + exp.amountInCompanyCurrency, 0),
      approved: allExpenses.filter(exp => exp.status === 'APPROVED').length,
      approvedAmount: allExpenses
        .filter(exp => exp.status === 'APPROVED')
        .reduce((sum, exp) => sum + exp.amountInCompanyCurrency, 0),
      pending: allExpenses.filter(exp => exp.status === 'PENDING' || exp.status === 'IN_REVIEW').length,
      rejected: allExpenses.filter(exp => exp.status === 'REJECTED').length
    };

    res.json({
      expenses,
      stats,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount,
        pages: Math.ceil(totalCount / parseInt(limit))
      }
    });

  } catch (error) {
    console.error('Get my expenses error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to fetch expenses'
    });
  }
};

// Get single expense
export const getExpense = async (req, res) => {
  try {
    const { id } = req.params;

    const expense = await prisma.expense.findFirst({
      where: {
        id: parseInt(id),
        companyId: req.user.companyId
      },
      include: {
        submittedBy: {
          select: {
            id: true,
            name: true,
            email: true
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

    res.json({ expense });

  } catch (error) {
    console.error('Get expense error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to fetch expense'
    });
  }
};