const Activity = require('../models/Activity');

const logActivity = async ({
  bug = null,
  project = null,
  actor,
  action,
  field = null,
  oldValue = null,
  newValue = null,
  summary,
}) => {
  try {
    return await Activity.create({
      bug,
      project,
      actor,
      action,
      field,
      oldValue: oldValue !== null && oldValue !== undefined ? String(oldValue) : null,
      newValue: newValue !== null && newValue !== undefined ? String(newValue) : null,
      summary,
    });
  } catch (err) {
    if (process.env.NODE_ENV !== 'test') {
      console.error('Failed to record activity:', err.message);
    }
    return null;
  }
};

module.exports = { logActivity };
