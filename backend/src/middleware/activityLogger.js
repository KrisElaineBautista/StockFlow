const prisma = require('../lib/prisma');

// Call this from inside route handlers after a successful action.
// Fire-and-forget: logging failures shouldn't break the main request.
async function logActivity({ userId, action, entityType, entityId, details }) {
  try {
    await prisma.activityLog.create({
      data: { userId, action, entityType, entityId, details },
    });
  } catch (err) {
    console.error('Activity log failed:', err.message);
  }
}

module.exports = { logActivity };
