import * as incidentService from '../services/incidentService.js';

export const getAnalyticsOverview = async (_req, res, next) => {
  try {
    const overview = await incidentService.getIncidentAnalytics();
    res.status(200).json(overview);
  } catch (error) {
    next(error);
  }
};

export const getAnalyticsTrends = async (req, res, next) => {
  try {
    const trends = await incidentService.getIncidentTrends(req.query.days);
    res.status(200).json(trends);
  } catch (error) {
    next(error);
  }
};
