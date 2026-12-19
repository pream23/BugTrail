const Counter = require('../models/Counter');

const nextBugKey = async (projectKey) => {
  const counterId = `bug_${projectKey.toUpperCase()}`;
  const updated = await Counter.findOneAndUpdate(
    { _id: counterId },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return `${projectKey.toUpperCase()}-${updated.seq}`;
};

module.exports = { nextBugKey };
