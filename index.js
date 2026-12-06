const express = require('express');
const app = express();
const http = require('http');
const server = http.createServer(app);
const { Server } = require("socket.io");
const io = new Server(server);
const path = require('path');

const { startTikTok } = require('./handlers/tiktok');
const { startYouTube } = require('./handlers/youtube_v2/youtube');
const { searchVideoId } = require('./handlers/video_search/video_search');

let chatHistory = [];
let isStarted = false;
let tiktokHandler = null;
let youtubeHandler = null;

let usingYoutube = false;
let usingTiktok = false;
let youtubeStatus = null;
let tiktokStatus = null;
let ytId = null;
let ttId = null;

let tiktokDiamond = 0;
let tiktokViewers = 0;

let useChatOverlaySound = false;
let useChatSound = false;
let useMusicRequest = false;

// playlist music
let isPlayingSong = false;
let playlist = [];
let playedSongs = [];

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
    if(!isStarted){
        return res.redirect('/setup');
    }
    res.sendFile(__dirname + '/src/index.html');
});

app.get('/setup', (req, res) => {
    if(isStarted) {
        return res.redirect('/');
    }
    res.sendFile(__dirname + '/src/setup.html');
});

app.post('/setup', async (req, res) => {
    const { tiktokId, youtubeId, useTiktok, useYoutube } = req.body;

    if(useTiktok){
        if (!tiktokId) {
            return res.status(400).send('Semua field wajib diisi');
        }
        if (!isStarted) {
            tiktokStatus = 'connecting';
            tiktokHandler = startTikTok(tiktokId, emitChat, emitTiktokQueue, emitTiktokConn, emitTiktokDiamond, emitTiktokViewers);
            usingTiktok = true;
            ttId = tiktokId;
        }
    }
    
    if(useYoutube){
        if (!youtubeId) {
            return res.status(400).send('Semua field wajib diisi');
        }
        if (!isStarted) {
            youtubeStatus = 'connecting';
            youtubeHandler = await startYouTube(youtubeId, emitChat, emitYtQueue, emitYtConn);
            usingYoutube = true;
            ytId = youtubeId;
        }
    }
    isStarted = true;
    res.redirect('/');
})

app.get('/logout', (req, res) => {
    disableYoutube();
    disableTiktok();

    ttId = null;
    ytId = null;
    
    isStarted = false;
    chatHistory = [];

    tiktokDiamond = 0;

    playlist = [];
    playedSongs = [];
    isPlayingSong = false;

    return res.redirect('/');
})

// ============= overlay ============= 

app.get('/overlay/spek', (req, res) => {
    res.sendFile(__dirname + '/src/overlay/spek.html');
})

app.get('/overlay/chat', (req, res) => {
    res.sendFile(__dirname + '/src/overlay/chat.html');
})

app.get('/overlay/music', (req, res) => {
    res.sendFile(__dirname + '/src/overlay/musik.html');
})

app.get('/overlay/playlist', (req, res) => {
    res.sendFile(__dirname + '/src/overlay/playlist3.html');
})
// ============= end overlay ============= 

io.on('connection', (socket) => {
    chatHistory.forEach((item) => {
        socket.emit('chat message', item.message, item.extra);
    });

    socket.emit('useYoutube', usingYoutube);
    socket.emit('useTiktok', usingTiktok);

    if(usingYoutube){
        socket.emit('youtubeId', ytId);
        socket.emit('youtube connection', youtubeStatus);
    }
    if(usingTiktok){
        socket.emit('tiktokId', ttId);
        socket.emit('tiktok connection', tiktokStatus);
        socket.emit('tiktok viewers', tiktokViewers);
    }

    // kirim playlist untuk pertama
    if(playlist.length > 0){
        socket.emit('playlist', playlist);
    }

    socket.on('chat message', (msg) => {
        emitChat('Browser', 'Admin', msg);
    });

    socket.on('nextSong', (val) => {
        if(val && playlist.length > 0){
            // hapus lagu selesai dan pindahkan ke playedSongs
            const finished = playlist.shift();
            playedSongs.push(finished);
            io.emit('playNext', playlist);
            // trigger overlay playlist
            io.emit('nextSongTrigger', true);
        }
    });

    socket.on('prevSong', (val) => {
        if(val && playedSongs.length >= 1){
            // pindah lagu played ke playlist
            const lastPlayedSong = playedSongs.pop();
            playlist.unshift(lastPlayedSong);
            // isPlayingSong = true;
            io.emit('playNext', playlist);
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
            const newPlaylist = playlist.filter((item) => item.songId !== val);
            playlist = newPlaylist;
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
            isPlayingSong = false;
            playlist = [];
            playedSongs = [];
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
        tiktokStatus = 'offline';
        emitTiktokConn(tiktokStatus);
        disableTiktok();
    });

    socket.on('reconnectNewYoutube', (val) => {
        reconnectYoutube(val);
    });

    socket.on('disableYoutube', (val) => {
        youtubeStatus = 'offline';
        emitYtConn(youtubeStatus);
        disableYoutube();
    });

    io.emit('enableOverlaySound', useChatOverlaySound);
    socket.on('overlayChatSound', (val) => {
        useChatOverlaySound = val;
        io.emit('enableOverlaySound', useChatOverlaySound);
    });

    io.emit('enableSound', useChatSound);
    socket.on('chatSound', (val) => {
        useChatSound = val;
        io.emit('enableSound', useChatSound);
    });

    io.emit('enableMusicRequest', useMusicRequest);
    socket.on('musicRequest', (val) => {
        useMusicRequest = val;
        io.emit('enableMusicRequest', useMusicRequest);
    });

    socket.on('resetChat', (val) => {
        if(val){
            chatHistory = [];
            io.emit('resetChatTrigger', true);
        }
    });
});

let lastSpek = 0;

async function emitChat(platform, user, msg, extra = null) {
    const message = `[${platform}] | ${user} : ${msg}`;
    io.emit('chat message', message, extra);

    chatHistory.push({message, extra});

    // hapus chat diatas 200
    if(chatHistory.length >= 200){
        chatHistory.shift();
    }

    if (msg.toLowerCase().includes("spek!")) {
        const now = Date.now();
        // cooldown 15 detik supaya tidak di-spam
        if (now - lastSpek > 15000) {
            lastSpek = now;
            io.emit('show spek');
        }
    }

    if (msg.toLowerCase().includes("music!")) {
        if(useMusicRequest){
            const rawTittle = msg;
            const judulLagu = rawTittle.replace(/^music!\s*/i, '');
            let videoData = await searchVideoId(judulLagu, emitChat);
            if(videoData){
                playlist.push(videoData);
                if(!isPlayingSong){
                    io.emit('playlist', playlist);
                    isPlayingSong = true;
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
        ytId = id;
    }
    disableYoutube();
    youtubeStatus = 'connecting';
    emitYtConn(youtubeStatus);
    youtubeHandler = await startYouTube(ytId, emitChat, emitYtQueue, emitYtConn);
    usingYoutube = true;
}

function reconnectTiktok(id = null){
    if(id){
        ttId = id;
    }
    disableTiktok();
    tiktokStatus = 'connecting';
    emitTiktokConn(tiktokStatus);
    tiktokHandler = startTikTok(ttId, emitChat, emitTiktokQueue, emitTiktokConn, emitTiktokDiamond, emitTiktokViewers);
    usingTiktok = true;
}

function disableYoutube(){
    if(youtubeHandler){
        youtubeHandler.stop();
        youtubeHandler = null;
        usingYoutube = false;
        youtubeStatus = null;
    }
}

function disableTiktok(){
    if (tiktokHandler) {
        tiktokHandler.stop();
        tiktokHandler = null;
        usingTiktok = false;
        tiktokStatus = null;
    }
}

function emitYtQueue(queue){
    io.emit('youtube queue', queue);
}
function emitTiktokQueue(queue){
    io.emit('tiktok queue', queue);
}
function emitYtConn(status){
    youtubeStatus = status;
    io.emit('youtube connection', youtubeStatus);
}
function emitTiktokConn(status){
    tiktokStatus = status;
    io.emit('tiktok connection', tiktokStatus);
}
function emitTiktokDiamond(val){
    tiktokDiamond += val;
    io.emit('tiktok diamond', tiktokDiamond);
}
function emitTiktokViewers(val){
    tiktokViewers = val;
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
        `${bold}${yellow}▶ youtube-tiktok-livechat${reset}`,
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