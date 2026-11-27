const { list } = require('./validation');
module.exports = value => list(value, {lower:true});
