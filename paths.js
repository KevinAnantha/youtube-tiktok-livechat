const path = require('path');

module.exports = {
    root: __dirname,
    views: path.join(__dirname, 'views'),   // nama properti 'views', nama folder 'view'
    public: path.join(__dirname, 'public'),
};