import { PrismaClient } from '@prisma/client';
import { Parser } from 'json2csv';
import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';

const prisma = new PrismaClient();

// Get report templates
export const getReportTemplates = async (req, res) => {
  try {
    const templates = [
      {
        id: 'expense_summary',
        name: 'Expense Summary',
        description: 'Overview of all expenses with filtering options',
        fields: ['title', 'amount', 'category', 'status', 'date', 'submittedBy']
      },
      {
        id: 'user_expenses',
        name: 'User Expenses',
        description: 'Expenses submitted by specific users',
        fields: ['title', 'amount', 'category', 'status', 'date']
      },
      {
        id: 'tax_report',
        name: 'Tax Report',
        description: 'Categorized expenses for tax purposes',
        fields: ['title', 'amount', 'category', 'date', 'taxCategory']
      },
      {
        id: 'approval_efficiency',
        name: 'Approval Efficiency',
        description: 'Analysis of approval times and patterns',
        fields: ['expenseTitle', 'submittedDate', 'approvedDate', 'approvalTime', 'approver']
      },
      {
        id: 'financial_statement',
        name: 'Financial Statement',
        description: 'Company financial overview',
        fields: ['totalExpenses', 'byCategory', 'byUser', 'monthlyTrends']
      }
    ];

    res.json({ templates });

  } catch (error) {
    console.error('Get report templates error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to fetch report templates'
    });
  }
};

// Generate custom report
export const generateCustomReport = async (req, res) => {
  try {
    const { templateId, filters = {}, fields = [], format = 'json' } = req.body;
    const companyId = req.user.companyId;

    let reportData = [];

    // Generate report based on template
    switch (templateId) {
      case 'expense_summary':
        reportData = await generateExpenseSummary(companyId, filters, fields);
        break;
      case 'user_expenses':
        reportData = await generateUserExpenses(companyId, filters, fields);
        break;
      case 'tax_report':
        reportData = await generateTaxReport(companyId, filters, fields);
        break;
      case 'approval_efficiency':
        reportData = await generateApprovalEfficiency(companyId, filters, fields);
        break;
      case 'financial_statement':
        reportData = await generateFinancialStatement(companyId, filters, fields);
        break;
      default:
        return res.status(400).json({
          error: 'Invalid template',
          message: 'Please provide a valid report template'
        });
    }

    // Export in requested format
    switch (format) {
      case 'csv':
        const csvParser = new Parser({ fields });
        const csv = csvParser.parse(reportData);
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="report-${Date.now()}.csv"`);
        return res.send(csv);

      case 'excel':
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Report');
        worksheet.columns = fields.map(field => ({ header: field, key: field }));
        worksheet.addRows(reportData);
        
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename="report-${Date.now()}.xlsx"`);
        
        return workbook.xlsx.write(res).then(() => res.end());

      case 'pdf':
        const doc = new PDFDocument();
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="report-${Date.now()}.pdf"`);
        
        doc.pipe(res);
        doc.fontSize(16).text('Rembish Report', { align: 'center' });
        doc.moveDown();
        doc.fontSize(12);
        
        reportData.forEach((row, index) => {
          Object.entries(row).forEach(([key, value]) => {
            doc.text(`${key}: ${value}`);
          });
          if (index < reportData.length - 1) {
            doc.moveDown();
          }
        });
        
        doc.end();
        return;

      default: // JSON
        return res.json({
          report: {
            templateId,
            filters,
            fields,
            data: reportData,
            generatedAt: new Date(),
            totalRecords: reportData.length
          }
        });
    }

  } catch (error) {
    console.error('Generate report error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to generate report'
    });
  }
};

// Get scheduled reports
export const getScheduledReports = async (req, res) => {
  try {
    const companyId = req.user.companyId;

    const scheduledReports = await prisma.scheduledReport.findMany({
      where: { companyId },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // Parse JSON fields
    const parsedReports = scheduledReports.map(report => ({
      ...report,
      filters: JSON.parse(report.filters),
      fields: JSON.parse(report.fields),
      schedule: JSON.parse(report.schedule),
      recipients: JSON.parse(report.recipients)
    }));

    res.json({ scheduledReports: parsedReports });

  } catch (error) {
    console.error('Get scheduled reports error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to fetch scheduled reports'
    });
  }
};

// Create scheduled report
export const createScheduledReport = async (req, res) => {
  try {
    const {
      name,
      templateId,
      filters = {},
      fields = [],
      schedule = {},
      recipients = [],
      format = 'pdf'
    } = req.body;

    // Save scheduled report
    const scheduledReport = await prisma.scheduledReport.create({
      data: {
        companyId: req.user.companyId,
        createdById: req.user.id,
        name,
        templateId,
        filters: JSON.stringify(filters),
        fields: JSON.stringify(fields),
        schedule: JSON.stringify(schedule),
        recipients: JSON.stringify(recipients),
        format,
        isActive: true
      }
    });

    // Create notification
    await prisma.notification.create({
      data: {
        userId: req.user.id,
        title: 'Scheduled Report Created',
        message: `Scheduled report "${name}" has been created.`,
        type: 'INFO',
        link: '/admin/reports'
      }
    });

    res.status(201).json({
      scheduledReport: {
        id: scheduledReport.id,
        name: scheduledReport.name,
        templateId: scheduledReport.templateId,
        filters: JSON.parse(scheduledReport.filters),
        fields: JSON.parse(scheduledReport.fields),
        schedule: JSON.parse(scheduledReport.schedule),
        recipients: JSON.parse(scheduledReport.recipients),
        format: scheduledReport.format,
        isActive: scheduledReport.isActive,
        createdAt: scheduledReport.createdAt
      },
      message: 'Scheduled report created successfully'
    });

  } catch (error) {
    console.error('Create scheduled report error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to create scheduled report'
    });
  }
};

// Helper functions for different report types
async function generateExpenseSummary(companyId, filters, fields) {
  const where = {
    companyId,
    ...filters
  };

  const expenses = await prisma.expense.findMany({
    where,
    include: {
      submittedBy: {
        select: {
          name: true,
          email: true
        }
      }
    },
    orderBy: {
      createdAt: 'desc'
    }
  });

  return expenses.map(expense => {
    const row = {};
    fields.forEach(field => {
      switch (field) {
        case 'submittedBy':
          row[field] = expense.submittedBy.name;
          break;
        case 'amount':
          row[field] = expense.amount;
          break;
        default:
          row[field] = expense[field];
      }
    });
    return row;
  });
}

async function generateUserExpenses(companyId, filters, fields) {
  const where = {
    companyId,
    ...filters
  };

  const expenses = await prisma.expense.findMany({
    where,
    orderBy: {
      createdAt: 'desc'
    }
  });

  return expenses.map(expense => {
    const row = {};
    fields.forEach(field => {
      row[field] = expense[field];
    });
    return row;
  });
}

async function generateTaxReport(companyId, filters, fields) {
  const where = {
    companyId,
    ...filters
  };

  const expenses = await prisma.expense.findMany({
    where,
    orderBy: {
      createdAt: 'desc'
    }
  });

  return expenses.map(expense => {
    const row = {};
    fields.forEach(field => {
      if (field === 'taxCategory') {
        row[field] = getTaxCategory(expense.category);
      } else {
        row[field] = expense[field];
      }
    });
    return row;
  });
}

async function generateApprovalEfficiency(companyId, filters, fields) {
  const where = {
    companyId,
    ...filters
  };

  const expenses = await prisma.expense.findMany({
    where,
    include: {
      approvals: {
        include: {
          approver: {
            select: {
              name: true,
              email: true
            }
          }
        }
      }
    },
    orderBy: {
      createdAt: 'desc'
    }
  });

  return expenses.map(expense => {
    const row = {};
    fields.forEach(field => {
      switch (field) {
        case 'expenseTitle':
          row[field] = expense.title;
          break;
        case 'submittedDate':
          row[field] = expense.createdAt;
          break;
        case 'approvedDate':
          const lastApproval = expense.approvals.find(a => a.status === 'APPROVED');
          row[field] = lastApproval ? lastApproval.actedAt : null;
          break;
        case 'approvalTime':
          const approval = expense.approvals.find(a => a.status === 'APPROVED');
          if (approval && approval.actedAt) {
            const hours = (new Date(approval.actedAt) - new Date(expense.createdAt)) / (1000 * 60 * 60);
            row[field] = `${hours.toFixed(2)} hours`;
          } else {
            row[field] = 'Pending';
          }
          break;
        case 'approver':
          const approver = expense.approvals.find(a => a.status === 'APPROVED');
          row[field] = approver ? approver.approver.name : 'Pending';
          break;
        default:
          row[field] = expense[field];
      }
    });
    return row;
  });
}

async function generateFinancialStatement(companyId, filters, fields) {
  const where = {
    companyId,
    ...filters
  };

  const expenses = await prisma.expense.findMany({
    where,
    orderBy: {
      createdAt: 'desc'
    }
  });

  const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const byCategory = expenses.reduce((acc, expense) => {
    acc[expense.category] = (acc[expense.category] || 0) + expense.amount;
    return acc;
  }, {});

  return [{
    totalExpenses,
    byCategory,
    totalRecords: expenses.length,
    generatedAt: new Date()
  }];
}

function getTaxCategory(category) {
  const taxMappings = {
    'Travel': 'Business Travel',
    'Meals': 'Meals & Entertainment',
    'Accommodation': 'Business Travel',
    'Office': 'Office Supplies',
    'Software': 'Software & Subscriptions',
    'Other': 'Miscellaneous'
  };
  
  return taxMappings[category] || 'Miscellaneous';
}