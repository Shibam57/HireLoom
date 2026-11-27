const mongoose = require('mongoose');
module.exports = async () => { if (!process.env.MONGO_URI)
    throw new Error('MONGO_URI is required'); const conn = await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 }); console.log('MongoDB connected'); return conn; };
