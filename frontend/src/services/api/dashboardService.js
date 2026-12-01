import { apiClient } from './client.js';
import { USE_MOCK, mockDelay } from '../config.js';
import { getDashboardStats } from '../../data/mockDashboard.js';
import { mapDashboardStats } from './mappers.js';

export async function fetchDashboardStats() {
  if (USE_MOCK) {
    return mockDelay(getDashboardStats());
  }
  const raw = await apiClient.get('/dashboard/stats');
  return mapDashboardStats(raw);
}
