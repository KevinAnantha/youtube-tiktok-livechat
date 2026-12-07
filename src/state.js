module.exports = {
    chatHistory: [],
    isStarted: false,
    tiktokHandler: null,
    youtubeHandler: null,

    usingYoutube: false,
    usingTiktok: false,
    youtubeStatus: null,
    tiktokStatus: null,
    ytId: null,
    ttId: null,

    tiktokDiamond: 0,
    tiktokViewers: 0,

    useChatOverlaySound: false,
    useChatSound: false,
    useMusicRequest: false,

    // playlist music
    isPlayingSong: false,
    playlist: [],
    playedSongs: [],

    // function
    disableYoutube: null,
    disableTiktok: null,
    startTikTok: null,
    startYouTube: null,
    emitChat: null,
    emitTiktokQueue: null,
    emitTiktokConn: null,
    emitTiktokDiamond: null,
    emitTiktokViewers: null,
    emitYtQueue: null,
    emitYtConn: null,

    lastSpek: 0,
}