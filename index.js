const express = require('express');
const app = express();
const http = require('http');
const server = http.createServer(app);
const { Server } = require("socket.io");
const io = new Server(server);

const { startTikTok } = require('./handlers/tiktok');
const { startYouTube } = require('./handlers/youtube');

let chatHistory = [];
let isStarted = false;
let tiktokHandler = null;
let youtubeHandler = null;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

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

app.post('/setup', (req, res) => {
    const { tiktokId, youtubeId, useTiktok, useYoutube } = req.body;

    if(useTiktok){
        if (!tiktokId) {
            return res.status(400).send('Semua field wajib diisi');
        }
        if (!isStarted) {
            tiktokHandler = startTikTok(tiktokId, emitChat);
        }
    }
    
    if(useYoutube){
        if (!youtubeId) {
            return res.status(400).send('Semua field wajib diisi');
        }
        if (!isStarted) {
            youtubeHandler = startYouTube(youtubeId, emitChat, emitYtQueue);
        }
    }
    isStarted = true;
    res.redirect('/');
})

app.get('/logout', (req, res) => {
    if(youtubeHandler){
        youtubeHandler.stop();
        youtubeHandler = null;
    }
    if (tiktokHandler) {
        tiktokHandler.stop();
        tiktokHandler = null;
    }
    isStarted = false;
    chatHistory = [];
    return res.redirect('/');
})

app.get('/spek', (req, res) => {
    res.sendFile(__dirname + '/src/overlay/spek.html');
})
// ... route /follow, /chat, /chat_tok tetap sama ...

io.on('connection', (socket) => {
    chatHistory.forEach((item) => {
        socket.emit('chat message', item);
    });

    socket.on('chat message', (msg) => {
        emitChat('Browser', 'Admin', msg);
    });
});

let lastSpek = 0;

function emitChat(platform, user, msg) {
    const message = `[${platform}] | ${user} : ${msg}`;
    io.emit('chat message', message);

    chatHistory.push(message);

    if (msg.toLowerCase().includes("spek!")) {
        const now = Date.now();
        // cooldown 15 detik supaya tidak di-spam
        if (now - lastSpek > 15000) {
            lastSpek = now;
            io.emit('show spek');
        }
    }
}

function emitYtQueue(queue){
    io.emit('youtube queue', queue);
}
server.listen(3000, () => {
    console.log('listening on *:3000');
});