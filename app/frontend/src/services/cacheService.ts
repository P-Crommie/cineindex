import api from './api';
import type { ApiResponse } from '@/types';

export interface CacheStats {
  connected: boolean;
  total_keys?: number;
  memory_used?: string;
  uptime_seconds?: number;
  hit_rate?: string;
  [key: string]: unknown;
}

export const cacheService = {
  getStats: async (): Promise<CacheStats> => {
    const { data } = await api.get<ApiResponse<CacheStats>>(
      '/api/v1/cache/stats'
    );
    return data.data;
  },
};
