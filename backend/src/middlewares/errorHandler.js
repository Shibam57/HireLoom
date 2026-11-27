module.exports = (err, req, res, next) => { if (res.headersSent)
    return next(err); let status = err.statusCode || err.status || 500; let message = err.message || 'Internal Server Error'; if (err.code === 11000) {
    status = 409;
    message = `${Object.keys(err.keyPattern || err.keyValue || {})[0] || 'Value'} already exists`;
}
else if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors || {}).map(e => e.message).join(', ');
}
else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid ${err.path}`;
}
else if (err.name === 'MulterError') {
    status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'File too large' : 'Invalid upload';
} if (!Number.isInteger(status) || status < 400 || status > 599)
    status = 500; if (status >= 500) {
    console.error('Request failed:', err.name, err.code || '');
    message = 'Internal Server Error';
} res.status(status).json({ success: false, message }); };
