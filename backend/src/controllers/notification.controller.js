const Notification = require('../models/Notification.model');

exports.getNotifications = async (req, res, next) => {
  try {
    const { page=1, limit=20 } = req.query;

    const notifications = await Notification.find({ 
      recipient: req.user._id 
    })
    .sort('-createdAt')
    .skip((page-1)*limit)
    .limit(Number(limit));

    const unreadCount = await Notification.countDocuments({ 
      recipient: req.user._id, 
      isRead: false 
    });

    res.json({ success: true, notifications, unreadCount });
  } catch(err) { next(err); }
};

exports.markAsRead = async (req, res, next) => {
  try {
    await Notification.findOneAndUpdate({ 
      _id: req.params.id, 
      recipient: req.user._id 
    }, { isRead: true });

    res.json({ success: true });
  } catch(err) { 
    next(err); 
  }
};

exports.markAllAsRead = async (req, res, next) => {
  try {
    await Notification.updateMany({ 
      recipient: req.user._id, 
      isRead: false 
    }, { isRead: true });

    res.json({ success: true });
  } catch(err) { 
    next(err); 
  }
};

exports.deleteNotification = async (req, res, next) => {
  try {
    await Notification.findOneAndDelete({ 
      _id: req.params.id, 
      recipient: req.user._id });

    res.json({ success: true });
  } catch(err) { 
    next(err); 
  }
};
