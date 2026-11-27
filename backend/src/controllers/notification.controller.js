const Notification = require('../models/Notification.model');
const V = require('../utils/validation');
const owner = req => ({ recipient: req.user._id, recipientModel: req.userRole === 'employer' ? 'Employer' : 'Employee' });
exports.getNotifications = async (req, res, next) => { try {
    const { page, limit } = V.pagination(req.query, 20), q = owner(req);
    const [notifications, unreadCount] = await Promise.all([Notification.find(q).sort('-createdAt').skip((page - 1) * limit).limit(limit), Notification.countDocuments({ ...q, isRead: false })]);
    res.json({ success: true, notifications, unreadCount });
}
catch (e) {
    next(e);
} };
exports.markAsRead = async (req, res, next) => { try {
    const n = await Notification.findOneAndUpdate({ ...owner(req), _id: V.id(req.params.id) }, { $set: { isRead: true } });
    if (!n)
        throw V.bad('Not found', 404);
    res.json({ success: true });
}
catch (e) {
    next(e);
} };
exports.markAllAsRead = async (req, res, next) => { try {
    await Notification.updateMany({ ...owner(req), isRead: false }, { $set: { isRead: true } });
    res.json({ success: true });
}
catch (e) {
    next(e);
} };
exports.deleteNotification = async (req, res, next) => { try {
    const n = await Notification.findOneAndDelete({ ...owner(req), _id: V.id(req.params.id) });
    if (!n)
        throw V.bad('Not found', 404);
    res.json({ success: true });
}
catch (e) {
    next(e);
} };
