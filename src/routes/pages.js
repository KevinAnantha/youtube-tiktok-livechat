const express = require('express');
const path = require('path');
const paths = require('../../paths');
const state = require('../state');

const router = express.Router();

router.get('/', (req, res) => {
    if(!state.isStarted){
        return res.redirect('/setup');
    }
    res.sendFile(path.join(paths.views, 'index.html'));
});

router.get('/setup', (req, res) => {
    if(state.isStarted) {
        return res.redirect('/');
    }
    res.sendFile(path.join(paths.views, 'setup.html'));
});

router.post('/setup', async(req, res) => {
    const { tiktokId, youtubeId, useTiktok, useYoutube } = req.body;

    if(useTiktok){
        if (!tiktokId) {
            return res.status(400).send('Semua field wajib diisi');
        }
        if (!state.isStarted) {
            state.tiktokStatus = 'connecting';
            state.tiktokHandler = state.startTikTok(tiktokId, state.emitChat, state.emitTiktokQueue, state.emitTiktokConn, state.emitTiktokDiamond, state.emitTiktokViewers);
            state.usingTiktok = true;
            state.ttId = tiktokId;
        }
    }
    
    if(useYoutube){
        if (!youtubeId) {
            return res.status(400).send('Semua field wajib diisi');
        }
        if (!state.isStarted) {
            state.youtubeStatus = 'connecting';
            state.youtubeHandler = await state.startYouTube(youtubeId, state.emitChat, state.emitYtQueue, state.emitYtConn);
            state.usingYoutube = true;
            state.ytId = youtubeId;
        }
    }
    state.isStarted = true;
    res.redirect('/');
});

router.get('/logout', (req, res) => {
    state.disableYoutube();
    state.disableTiktok();

    state.ttId = null;
    state.ytId = null;
    
    state.isStarted = false;
    state.chatHistory = [];

    state.tiktokDiamond = 0;

    state.playlist = [];
    state.playedSongs = [];
    state.isPlayingSong = false;

    return res.redirect('/');
});

module.exports = router;