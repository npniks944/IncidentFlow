export const validateCreateEngineer = (req, res, next) => {
  const { name, email, department, role } = req.body;
  const errors = [];

  if (!name || typeof name !== 'string' || !name.trim()) {
    errors.push('Name is required');
  }

  if (!email || typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email.trim())) {
    errors.push('A valid email is required');
  }

  if (!department || typeof department !== 'string' || !department.trim()) {
    errors.push('Department is required');
  }

  if (!role || typeof role !== 'string' || !role.trim()) {
    errors.push('Role is required');
  }

  if (errors.length > 0) {
    return res.status(400).json({ message: 'Validation failed', errors });
  }

  return next();
};
