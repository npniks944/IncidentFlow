import * as engineerService from '../services/engineerService.js';

export const getEngineers = async (req, res, next) => {
  try {
    const engineers = await engineerService.listEngineers(req.query);
    res.status(200).json(engineers);
  } catch (error) {
    next(error);
  }
};

export const getEngineer = async (req, res, next) => {
  try {
    const engineer = await engineerService.getEngineerById(req.params.id);
    res.status(200).json(engineer);
  } catch (error) {
    next(error);
  }
};

export const createEngineer = async (req, res, next) => {
  try {
    const engineer = await engineerService.createEngineer(req.body);
    res.status(201).json(engineer);
  } catch (error) {
    next(error);
  }
};

export const updateEngineer = async (req, res, next) => {
  try {
    const engineer = await engineerService.updateEngineer(req.params.id, req.body);
    res.status(200).json(engineer);
  } catch (error) {
    next(error);
  }
};
