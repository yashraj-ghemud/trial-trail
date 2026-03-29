import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/axios';
import { debounce } from '../lib/utils';

interface ExchangeRateResult {
  from: string;
  to: string;
  rate: number;
  cached: boolean;
}

export const useExchangeRate = (amount: number, fromCurrency: string, toCurrency: string) => {
  const [debouncedAmount, setDebouncedAmount] = useState(amount);

  // Debounce amount changes to avoid excessive API calls
  useEffect(() => {
    const debouncedSetAmount = debounce((value: number) => {
      setDebouncedAmount(value);
    }, 500);

    debouncedSetAmount(amount);
  }, [amount]);

  const {
    data: exchangeData,
    isLoading: isLoadingRate,
    error: rateError,
    refetch: refetchRate
  } = useQuery({
    queryKey: ['exchange-rate', fromCurrency, toCurrency],
    queryFn: async () => {
      if (!fromCurrency || !toCurrency || fromCurrency === toCurrency) {
        return { from: fromCurrency, to: toCurrency, rate: 1, cached: false };
      }

      const response = await api.get('/currency/exchange-rate', {
        params: { from: fromCurrency, to: toCurrency }
      });
      return response.data as ExchangeRateResult;
    },
    enabled: !!fromCurrency && !!toCurrency && fromCurrency !== toCurrency,
    staleTime: 60 * 60 * 1000, // 1 hour
    gcTime: 2 * 60 * 60 * 1000, // 2 hours
  });

  const convertedAmount = debouncedAmount * (exchangeData?.rate || 1);
  const rate = exchangeData?.rate || 1;
  const isCached = exchangeData?.cached || false;

  return {
    convertedAmount,
    rate,
    isCached,
    isLoading: isLoadingRate,
    error: rateError,
    refetchRate
  };
};