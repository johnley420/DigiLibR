import type { RequestHandler } from 'express';
import { dashboardAnalyticsModel } from '../models/dashboardAnalyticsModel.js';

export const adminDashboard: RequestHandler = async (request, response) => {
  response.json({ success: true, data: await dashboardAnalyticsModel.adminDashboard(request.auth!.id) });
};

export const superadminDashboard: RequestHandler = async (_request, response) => {
  response.json({ success: true, data: await dashboardAnalyticsModel.superadminDashboard() });
};
