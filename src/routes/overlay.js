const express = require('express');
const path = require('path');
const paths = require('../../paths');

const router = express.Router();

router.get('/spek', (req, res) => {
    res.sendFile(path.join(paths.views, 'overlay', 'spek.html'));
});

router.get('/chat', (req, res) => {
    res.sendFile(path.join(paths.views, 'overlay', 'chat.html'));
});

router.get('/musik', (req, res) => {
    res.sendFile(path.join(paths.views, 'overlay', 'musik.html'));
});

router.get('/playlist', (req, res) => {
    res.sendFile(path.join(paths.views, 'overlay', 'playlist3.html'));
});

module.exports = router;