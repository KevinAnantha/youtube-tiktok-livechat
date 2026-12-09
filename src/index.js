const express = require('express');
const app = express();
const http = require('http');
const server = http.createServer(app);
const { Server } = require("socket.io");
const io = new Server(server);
const path = require('path');
const state = require("./state");
const paths = require('../paths');
const { version } = require('../package.json');

const { startTikTok } = require('../handlers/tiktok-live-connector/tiktok-live-connector');
const { startYouTube } = require('../handlers/youtube-chat/youtube-chat');
const { searchVideoId } = require('../handlers/video-search/video_search');

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(paths.public));

// embed function to state variable
state.disableYoutube = disableYoutube;
state.startYouTube = startYouTube;
state.disableTiktok = disableTiktok;
state.startTikTok = startTikTok;

state.emitChat = emitChat;
state.emitTiktokQueue = emitTiktokQueue;
state.emitTiktokConn = emitTiktokConn;
state.emitTiktokDiamond = emitTiktokDiamond;
state.emitTiktokViewers = emitTiktokViewers;
state.emitYtQueue = emitYtQueue;
state.emitYtConn = emitYtConn;
// index routes
app.use('/', require('./routes/pages'));
// overlay routers
app.use('/overlay', require('./routes/overlay'));

io.on('connection', (socket) => {
    state.chatHistory.forEach((item) => {
        socket.emit('chat message', item.message, item.extra);
    });

    socket.emit('useYoutube', state.usingYoutube);
    socket.emit('useTiktok', state.usingTiktok);

    if(state.usingYoutube){
        socket.emit('youtubeId', state.ytId);
        socket.emit('youtube connection', state.youtubeStatus);
    }
    if(state.usingTiktok){
        socket.emit('tiktokId', state.ttId);
        socket.emit('tiktok connection', state.tiktokStatus);
        socket.emit('tiktok viewers', state.tiktokViewers);
    }

    // kirim playlist untuk pertama
    if(state.playlist.length > 0){
        socket.emit('playlist', state.playlist);
    }

    socket.on('chat message', (msg) => {
        emitChat('Browser', 'Admin', msg);
    });

    socket.on('nextSong', (val) => {
        if(val && state.playlist.length > 0){
            // hapus lagu selesai dan pindahkan ke playedSongs
            const finished = state.playlist.shift();
            state.playedSongs.push(finished);
            io.emit('playNext', state.playlist);
            // trigger overlay playlist
            io.emit('nextSongTrigger', true);
        }
    });

    socket.on('prevSong', (val) => {
        if(val && state.playedSongs.length >= 1){
            // pindah lagu played ke playlist
            const lastPlayedSong = state.playedSongs.pop();
            state.playlist.unshift(lastPlayedSong);
            // state.isPlayingSong = true;
            io.emit('playNext', state.playlist);
            // trigger overlay playlist
            io.emit('prevSongTrigger', true);
        }
    });

    socket.on('playSong', (val) => {
        if(val){
            // trigger overlay playlist
            io.emit('playSongTrigger', true);
        }
    });

    socket.on('stopSong', (val) => {
        if(val){
            // trigger overlay playlist
            io.emit('stopSongTrigger', true);
        }
    });

    socket.on('deleteSong', (val) => {
        if(val){
            const newPlaylist = state.playlist.filter((item) => item.songId !== val);
            state.playlist = newPlaylist;
            io.emit('songDeleted', val);
        }
    });

    socket.on('noPlaylist', (val) => {
        if(val){
            // trigger overlay playlist
            io.emit('noSongTrigger', true);
        }
    });

    socket.on('resetPlaylist', (val) => {
        if(val){
            state.isPlayingSong = false;
            state.playlist = [];
            state.playedSongs = [];
            io.emit('noSongTrigger', true);
        }
    });

    socket.on('reconnectYoutube', (val) => {
        reconnectYoutube();
    });
    
    socket.on('reconnectTiktok', (val) => {
        reconnectTiktok();
    });

    socket.on('reconnectNewTiktok', (val) => {
        reconnectTiktok(val);
    });

    socket.on('disableTiktok', (val) => {
        state.tiktokStatus = 'offline';
        emitTiktokConn(state.tiktokStatus);
        disableTiktok();
    });

    socket.on('reconnectNewYoutube', (val) => {
        reconnectYoutube(val);
    });

    socket.on('disableYoutube', (val) => {
        state.youtubeStatus = 'offline';
        emitYtConn(state.youtubeStatus);
        disableYoutube();
    });

    io.emit('enableOverlaySound', state.useChatOverlaySound);
    socket.on('overlayChatSound', (val) => {
        state.useChatOverlaySound = val;
        io.emit('enableOverlaySound', state.useChatOverlaySound);
    });

    io.emit('enableSound', state.useChatSound);
    socket.on('chatSound', (val) => {
        state.useChatSound = val;
        io.emit('enableSound', state.useChatSound);
    });

    io.emit('enableMusicRequest', state.useMusicRequest);
    socket.on('musicRequest', (val) => {
        state.useMusicRequest = val;
        io.emit('enableMusicRequest', state.useMusicRequest);
    });

    socket.on('resetChat', (val) => {
        if(val){
            state.chatHistory = [];
            io.emit('resetChatTrigger', true);
        }
    });
});

async function emitChat(platform, user, msg, extra = null) {
    const message = `[${platform}] | ${user} : ${msg}`;
    io.emit('chat message', message, extra);

    state.chatHistory.push({message, extra});

    // hapus chat diatas 200
    if(state.chatHistory.length >= 200){
        state.chatHistory.shift();
    }

    if (msg.toLowerCase().includes("spek!")) {
        const now = Date.now();
        // cooldown 15 detik supaya tidak di-spam
        if (now - state.lastSpek > 15000) {
            state.lastSpek = now;
            io.emit('show spek');
        }
    }

    if (msg.toLowerCase().includes("music!")) {
        if(state.useMusicRequest){
            const rawTittle = msg;
            const judulLagu = rawTittle.replace(/^music!\s*/i, '');
            let videoData = await searchVideoId(judulLagu, emitChat);
            if(videoData){
                state.playlist.push(videoData);
                if(!state.isPlayingSong){
                    io.emit('playlist', state.playlist);
                    state.isPlayingSong = true;
                }else{
                    io.emit('newSong', videoData);
                }
            }
        }else{
            io.emit('chat message', '[Website] | Admin : Sorry, the song request feature is currently disabled.');
        }
    }
}

async function reconnectYoutube(id = null){
    if(id){
        state.ytId = id;
    }
    disableYoutube();
    state.youtubeStatus = 'connecting';
    emitYtConn(state.youtubeStatus);
    state.youtubeHandler = await startYouTube(state.ytId, emitChat, emitYtQueue, emitYtConn);
    state.usingYoutube = true;
}

function reconnectTiktok(id = null){
    if(id){
        state.ttId = id;
    }
    disableTiktok();
    state.tiktokStatus = 'connecting';
    emitTiktokConn(state.tiktokStatus);
    state.tiktokHandler = startTikTok(state.ttId, emitChat, emitTiktokQueue, emitTiktokConn, emitTiktokDiamond, emitTiktokViewers);
    state.usingTiktok = true;
}

function disableYoutube(){
    if(state.youtubeHandler){
        state.youtubeHandler.stop();
        state.youtubeHandler = null;
        state.usingYoutube = false;
        state.youtubeStatus = null;
    }
}

function disableTiktok(){
    if (state.tiktokHandler) {
        state.tiktokHandler.stop();
        state.tiktokHandler = null;
        state.usingTiktok = false;
        state.tiktokStatus = null;
    }
}

function emitYtQueue(queue){
    io.emit('youtube queue', queue);
}
function emitTiktokQueue(queue){
    io.emit('tiktok queue', queue);
}
function emitYtConn(status){
    state.youtubeStatus = status;
    io.emit('youtube connection', state.youtubeStatus);
}
function emitTiktokConn(status){
    state.tiktokStatus = status;
    io.emit('tiktok connection', state.tiktokStatus);
}
function emitTiktokDiamond(val){
    state.tiktokDiamond += val;
    io.emit('tiktok diamond', state.tiktokDiamond);
}
function emitTiktokViewers(val){
    state.tiktokViewers = val;
    io.emit('tiktok viewers', val);
}

function showBanner(port, isError = false) {
    const reset  = '\x1b[0m';
    const bold   = '\x1b[1m';
    const dim    = '\x1b[2m';
    const cyan   = '\x1b[36m';
    const green  = '\x1b[32m';
    const red    = '\x1b[31m';
    const yellow = '\x1b[33m';
    const white  = '\x1b[37m';

    const borderColor = isError ? red : cyan;
    const localIP = getLocalIP();

    const statusLine = isError
        ? `${bold}Status${reset}   : ${red}✖ Port ${port} Already In Use${reset}`
        : `${bold}Status${reset}   : ${green}● Online${reset}`;

    const infoLines = isError
        ? [
            `${bold}Info${reset}     : ${yellow}Close the other application on port ${port} or change the PORT${reset}`
          ]
        : [
            `${bold}Local${reset}    : ${cyan}\x1b[4mhttp://localhost:${port}${reset}`,
            `${bold}Network${reset}  : ${cyan}\x1b[4mhttp://${localIP}:${port}${reset}`
          ];

    const lines = [
        `${bold}${yellow}▶ youtube-tiktok-livechat v${version}${reset}`,
        `${dim}Real-time YouTube & TikTok live chat monitor,${reset}`,
        `${dim}OBS overlay, and music request queue${reset}`,
        '---DIVIDER---',
        statusLine,
        ...infoLines,
        `${bold}GitHub${reset}   : ${white}https://github.com/KevinAnantha/youtube-tiktok-livechat${reset}`
    ];

    const stripAnsi = (str) => str.replace(/\x1b\[[0-9;]*m/g, '');
    const maxLen = Math.max(...lines.filter(l => l !== '---DIVIDER---').map(l => stripAnsi(l).length));
    const innerWidth = maxLen + 6;

    const topBorder    = `${borderColor}╭${'─'.repeat(innerWidth)}╮${reset}`;
    const midDivider   = `${borderColor}├${'─'.repeat(innerWidth)}┤${reset}`;
    const bottomBorder = `${borderColor}╰${'─'.repeat(innerWidth)}╯${reset}`;
    const emptyLine    = `${borderColor}│${' '.repeat(innerWidth)}│${reset}`;

    console.clear();
    console.log('');
    console.log(topBorder);
    console.log(emptyLine);

    lines.forEach((line) => {
        if (line === '---DIVIDER---') {
            console.log(emptyLine);
            console.log(midDivider);
            console.log(emptyLine);
        } else {
            const visibleLen = stripAnsi(line).length;
            const rightPad = ' '.repeat(innerWidth - visibleLen - 3);
            console.log(`${borderColor}│${reset}   ${line}${rightPad}${borderColor}│${reset}`);
        }
    });

    console.log(emptyLine);
    console.log(bottomBorder);
    console.log('');
}

// Tangani error jika port sudah dipakai proses lain
server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        showBanner(port, true);
        process.exit(1);
    } else {
        console.error(err);
    }
});

const os = require('os');

function getLocalIP() {
    const interfaces = os.networkInterfaces();
    const candidates = [];

    // Kata kunci nama adapter virtual yang perlu dilewati
    const ignoredKeywords = ['cloudflare', 'warp', 'vethernet', 'docker', 'wsl', 'vmware', 'virtualbox', 'tailscale', 'zerotier', 'tun', 'tap'];

    for (const [name, list] of Object.entries(interfaces)) {
        const lowerName = name.toLowerCase();
        if (ignoredKeywords.some(keyword => lowerName.includes(keyword))) {
            continue;
        }

        for (const iface of list) {
            // Hanya ambil IPv4 yang bukan loopback (127.0.0.1) dan bukan link-local (169.254.x.x)
            if (iface.family === 'IPv4' && !iface.internal && !iface.address.startsWith('169.254.')) {
                candidates.push(iface.address);
            }
        }
    }

    // Prioritaskan IP khas router rumah (192.168.x.x), lalu 10.x.x.x, lalu sisa kandidat
    return candidates.find(ip => ip.startsWith('192.168.'))
        || candidates.find(ip => ip.startsWith('10.'))
        || candidates[0]
        || 'localhost';
}

const port = 3003;
server.listen(port, '0.0.0.0', () => {
    showBanner(port, false);
});