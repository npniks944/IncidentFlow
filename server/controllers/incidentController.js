import * as incidentService from '../services/incidentService.js';

export const getIncidents = async (req, res, next) => {
  try {
    const result = await incidentService.listIncidents(req.query);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const getIncident = async (req, res, next) => {
  try {
    const incident = await incidentService.getIncidentById(req.params.id);
    res.status(200).json(incident);
  } catch (error) {
    next(error);
  }
};

export const createIncident = async (req, res, next) => {
  try {
    const incident = await incidentService.createIncident(req.body);
    res.status(201).json(incident);
  } catch (error) {
    next(error);
  }
};

export const updateIncident = async (req, res, next) => {
  try {
    const incident = await incidentService.updateIncident(req.params.id, req.body);
    res.status(200).json(incident);
  } catch (error) {
    next(error);
  }
};

export const updateIncidentStatus = async (req, res, next) => {
  try {
    const incident = await incidentService.updateIncidentStatus(req.params.id, req.body);
    res.status(200).json(incident);
  } catch (error) {
    next(error);
  }
};

export const assignIncidentEngineer = async (req, res, next) => {
  try {
    const incident = await incidentService.assignIncidentEngineer(req.params.id, req.body);
    res.status(200).json(incident);
  } catch (error) {
    next(error);
  }
};

export const addIncidentNote = async (req, res, next) => {
  try {
    const incident = await incidentService.addTimelineNote(req.params.id, req.body);
    res.status(200).json(incident);
  } catch (error) {
    next(error);
  }
};

export const deleteIncident = async (req, res, next) => {
  try {
    const result = await incidentService.deleteIncident(req.params.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const getAnalytics = async (_req, res, next) => {
  try {
    const analytics = await incidentService.getIncidentAnalytics();
    res.status(200).json(analytics);
  } catch (error) {
    next(error);
  }
};
