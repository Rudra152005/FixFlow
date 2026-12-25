import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { ROLES } from '../utils/constants.js';

let ioInstance = null;

export const setSocketServer = (io) => {
  ioInstance = io;
};

export const createNotification = async ({
  recipientId,
  issueId = null,
  type,
  title,
  message,
}) => {
  if (!recipientId) return null;

  const notification = await Notification.create({
    recipient: recipientId,
    issue: issueId,
    type,
    title,
    message,
  });

  if (ioInstance) {
    ioInstance.to(`user:${recipientId.toString()}`).emit('notification:new', notification);
  }

  return notification;
};

export const notifyAdmins = async ({ issueId = null, type, title, message, excludeUserId = null }) => {
  const admins = await User.find({ role: ROLES.ADMIN, isActive: true }).select('_id').lean();
  const targets = admins.filter(
    (admin) => !excludeUserId || admin._id.toString() !== excludeUserId.toString()
  );

  await Promise.all(
    targets.map((admin) =>
      createNotification({
        recipientId: admin._id,
        issueId,
        type,
        title,
        message,
      })
    )
  );
};
