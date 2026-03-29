import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  DollarSign,
  FileText,
  CheckCircle,
  Upload,
  X
} from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { api } from '../../lib/axios';
import { useExchangeRate } from '../../hooks/useExchangeRate';
import { formatCurrency, formatDate } from '../../lib/utils';
import { toast } from 'sonner';
import { ReceiptScanner } from '../../components/shared/ReceiptScanner';

interface OCRResult {
  amount?: string;
  date?: string;
  currency?: string;
  vendor?: string;
  rawText?: string;
}

interface FormData {
  title: string;
  amount: string;
  currency: string;
  category: string;
  description: string;
  date: string;
  receiptUrl?: string;
  receiptText?: string;
}

const CATEGORIES = [
  { value: 'Travel', label: 'Travel', icon: '✈️' },
  { value: 'Meals', label: 'Meals', icon: '🍽️' },
  { value: 'Accommodation', label: 'Accommodation', icon: '🏨' },
  { value: 'Office', label: 'Office Supplies', icon: '📁' },
  { value: 'Software', label: 'Software', icon: '💻' },
  { value: 'Other', label: 'Other', icon: '📋' }
];

const CURRENCIES = [
  { value: 'USD', label: 'USD - US Dollar', symbol: '$' },
  { value: 'EUR', label: 'EUR - Euro', symbol: '€' },
  { value: 'GBP', label: 'GBP - British Pound', symbol: '£' },
  { value: 'INR', label: 'INR - Indian Rupee', symbol: '₹' },
  { value: 'JPY', label: 'JPY - Japanese Yen', symbol: '¥' },
  { value: 'CAD', label: 'CAD - Canadian Dollar', symbol: 'C$' },
  { value: 'AUD', label: 'AUD - Australian Dollar', symbol: 'A$' }
];

export const SubmitExpense: React.FC = () => {
  const [formData, setFormData] = useState<FormData>({
    title: '',
    amount: '',
    currency: 'USD',
    category: 'Other',
    description: '',
    date: formatDate(new Date()),
    receiptUrl: '',
    receiptText: ''
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [autoFilledFields, setAutoFilledFields] = useState<Set<string>>(new Set());

  // Get exchange rate
  const { convertedAmount, rate, isLoading: isLoadingRate } = useExchangeRate(
    parseFloat(formData.amount) || 0,
    formData.currency,
    'USD' // Default to USD for display, will use company currency in production
  );

  // Create expense mutation
  const createExpenseMutation = useMutation({
    mutationFn: async (data: FormData) => {
      const response = await api.post('/expenses', {
        ...data,
        amount: parseFloat(data.amount),
        date: new Date(data.date).toISOString()
      });
      return response.data;
    },
    onSuccess: () => {
      toast.success('Expense submitted successfully!');
      resetForm();
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || 'Failed to submit expense';
      toast.error(errorMessage);
    },
  });

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    }

    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      newErrors.amount = 'Amount must be greater than 0';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
    }

    if (!formData.date) {
      newErrors.date = 'Date is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (validateForm()) {
      createExpenseMutation.mutate(formData);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleCategorySelect = (category: string) => {
    setFormData(prev => ({ ...prev, category }));
    if (errors.category) {
      setErrors(prev => ({ ...prev, category: '' }));
    }
  };

  const normalizeOCRDate = (value?: string): string | undefined => {
    if (!value) return undefined;

    const trimmed = value.trim().replace(/,/g, '');

    // Already in yyyy-mm-dd
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return trimmed;
    }

    // yyyy/mm/dd
    let match = trimmed.match(/^(\d{4})[.\/-](\d{1,2})[.\/-](\d{1,2})$/);
    if (match) {
      const [, y, m, d] = match;
      return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    }

    // dd/mm/yyyy or dd-mm-yyyy
    match = trimmed.match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{2,4})$/);
    if (match) {
      let [, d, m, y] = match;
      if (y.length === 2) y = `20${y}`;
      return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    }

    // 12 Jan 2026 or Jan 12 2026
    const monthMap: Record<string, string> = {
      jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
      jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12'
    };

    match = trimmed.match(/^(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})$/);
    if (match) {
      const [, d, monthText, y] = match;
      const month = monthMap[monthText.toLowerCase().slice(0, 3)];
      if (month) {
        return `${y}-${month}-${d.padStart(2, '0')}`;
      }
    }

    match = trimmed.match(/^([A-Za-z]{3,9})\s+(\d{1,2})\s+(\d{4})$/);
    if (match) {
      const [, monthText, d, y] = match;
      const month = monthMap[monthText.toLowerCase().slice(0, 3)];
      if (month) {
        return `${y}-${month}-${d.padStart(2, '0')}`;
      }
    }

    return undefined;
  };

  const handleOCRComplete = (result: OCRResult, imageUrl: string) => {
    const newFormData = { ...formData };
    const newAutoFilled = new Set<string>();
    const today = formatDate(new Date());

    // Auto-fill detected fields
    if (result.amount && !formData.amount) {
      newFormData.amount = result.amount.replace(/[^0-9.]/g, '');
      newAutoFilled.add('amount');
    }

    if (result.vendor && !formData.title) {
      newFormData.title = result.vendor;
      newAutoFilled.add('title');
    }

    const parsedDate = normalizeOCRDate(result.date);
    if (parsedDate && (formData.date === today || !formData.date || autoFilledFields.has('date'))) {
      newFormData.date = parsedDate;
      newAutoFilled.add('date');
    }

    if (result.currency && (formData.currency === 'USD' || autoFilledFields.has('currency'))) {
      const validCurrency = CURRENCIES.some((currency) => currency.value === result.currency);
      if (validCurrency) {
        newFormData.currency = result.currency;
        newAutoFilled.add('currency');
      }
    }

    if (result.rawText) {
      newFormData.receiptText = result.rawText;
    }

    newFormData.receiptUrl = imageUrl;

    setFormData(newFormData);
    setAutoFilledFields(newAutoFilled);
  };

  const resetForm = () => {
    setFormData({
      title: '',
      amount: '',
      currency: 'USD',
      category: 'Other',
      description: '',
      date: formatDate(new Date()),
      receiptUrl: '',
      receiptText: ''
    });
    setErrors({});
    setAutoFilledFields(new Set());
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Submit Expense</h1>
        <p className="text-slate-400 mt-1">Add a new expense for approval</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Column - Expense Form */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3 }}
        >
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Title */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Title *
                </label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  className={`w-full px-3 py-2 bg-slate-800 border rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${errors.title ? 'border-red-500' : 'border-slate-700'
                    } ${autoFilledFields.has('title') ? 'ring-2 ring-yellow-500/50 border-yellow-500/30' : ''}`}
                  placeholder="What was this expense for?"
                />
                {errors.title && (
                  <p className="mt-1 text-sm text-red-400">{errors.title}</p>
                )}
                {autoFilledFields.has('title') && (
                  <p className="mt-1 text-xs text-yellow-400">Auto-filled from receipt</p>
                )}
              </div>

              {/* Amount and Currency */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Amount *
                  </label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <input
                      type="number"
                      name="amount"
                      value={formData.amount}
                      onChange={handleInputChange}
                      step="0.01"
                      min="0"
                      className={`w-full pl-10 pr-3 py-2 bg-slate-800 border rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${errors.amount ? 'border-red-500' : 'border-slate-700'
                        } ${autoFilledFields.has('amount') ? 'ring-2 ring-yellow-500/50 border-yellow-500/30' : ''}`}
                      placeholder="0.00"
                    />
                  </div>
                  {errors.amount && (
                    <p className="mt-1 text-sm text-red-400">{errors.amount}</p>
                  )}
                  {autoFilledFields.has('amount') && (
                    <p className="mt-1 text-xs text-yellow-400">Auto-filled from receipt</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Currency
                  </label>
                  <select
                    name="currency"
                    value={formData.currency}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {CURRENCIES.map(currency => (
                      <option key={currency.value} value={currency.value}>
                        {currency.label}
                      </option>
                    ))}
                  </select>
                  {autoFilledFields.has('currency') && (
                    <p className="mt-1 text-xs text-yellow-400">Auto-filled from receipt</p>
                  )}
                </div>
              </div>

              {/* Converted Amount Preview */}
              {formData.amount && parseFloat(formData.amount) > 0 && (
                <div className="p-4 bg-indigo-500/10 border border-indigo-500/30 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-indigo-300">Converted Amount (USD):</span>
                    <span className="text-lg font-semibold text-indigo-400">
                      {isLoadingRate ? 'Calculating...' : formatCurrency(convertedAmount, 'USD')}
                    </span>
                  </div>
                  {!isLoadingRate && (
                    <p className="text-xs text-indigo-400 mt-1">
                      Rate: 1 {formData.currency} = {rate.toFixed(4)} USD
                    </p>
                  )}
                </div>
              )}

              {/* Category */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-3">
                  Category *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {CATEGORIES.map(category => (
                    <button
                      key={category.value}
                      type="button"
                      onClick={() => handleCategorySelect(category.value)}
                      className={`p-3 rounded-lg border transition-all duration-200 text-sm font-medium ${formData.category === category.value
                          ? 'border-indigo-500 bg-indigo-500/20 text-indigo-400'
                          : 'border-slate-700 text-slate-400 hover:border-slate-600 hover:text-slate-300'
                        }`}
                    >
                      <span className="mr-2">{category.icon}</span>
                      {category.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Date */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Date *
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                  <input
                    type="date"
                    name="date"
                    value={formData.date}
                    onChange={handleInputChange}
                    className={`w-full pl-10 pr-3 py-2 bg-slate-800 border rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 ${errors.date ? 'border-red-500' : 'border-slate-700'
                      } ${autoFilledFields.has('date') ? 'ring-2 ring-yellow-500/50 border-yellow-500/30' : ''}`}
                  />
                </div>
                {errors.date && (
                  <p className="mt-1 text-sm text-red-400">{errors.date}</p>
                )}
                {autoFilledFields.has('date') && (
                  <p className="mt-1 text-xs text-yellow-400">Auto-filled from receipt</p>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  Description *
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows={4}
                  className={`w-full px-3 py-2 bg-slate-800 border rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none ${errors.description ? 'border-red-500' : 'border-slate-700'
                    }`}
                  placeholder="Add details, receipts reference, vendor name..."
                />
                {errors.description && (
                  <p className="mt-1 text-sm text-red-400">{errors.description}</p>
                )}
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={createExpenseMutation.isPending}
                className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white rounded-lg hover:from-indigo-700 hover:to-indigo-800 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {createExpenseMutation.isPending ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Submitting...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-5 h-5" />
                    <span>Submit for Approval</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </motion.div>

        {/* Right Column - Receipt Scanner */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
        >
          <ReceiptScanner onOCRComplete={handleOCRComplete} />
        </motion.div>
      </div>
    </div>
  );
};