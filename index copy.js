const express = require('express');
const app = express();
const http = require('http');
const server = http.createServer(app);
const { Server } = require("socket.io");
const io = new Server(server);

const { TikTokLiveConnection, WebcastEvent } = require('tiktok-live-connector');
const { LiveChat } = require('youtube-chat-next');

const chatHistory = [];

app.use(express.json());

app.get('/', (req, res) => {
    res.sendFile(__dirname + '/src/index.html');
});

app.get('/follow', (req, res) => {
    var msg = '+1 follower';
    // save chat
    chatHistory.push(msg);
    // send follow notif to chat
    io.emit('chat message', msg);
    res.send('200');
});

app.post('/chat', (req, res) => {
    const { id, msg } = req.body;
    const message = id + " : " + msg;
    // save chat
    chatHistory.push(message);
    // send follow notif to chat
    io.emit('chat message', message);
    res.send(message);
});

app.get('/chat_tok', (req, res) => {
    const message = 'chat masuk';
    // save chat
    chatHistory.push(message);
    // send follow notif to chat
    io.emit('chat message', message);
    res.send(message);
});

io.on('connection', (socket) => {
    // loop data chat
    chatHistory.forEach((item) => {
        socket.emit('chat message', item);
    });
    
    // listen data from client
    socket.on('chat message', (msg) => {
        // simpan chat ke variable
        chatHistory.push(msg);
        // tampilkan pesan ke client
        emit_chat('Browser', 'Admin', msg);
    });
});

function emit_chat(platform, user, msg){
    // trigger event
    const detect = msg.toLowerCase().includes("!spek"); 
    if(detect){

    }
    const message = `[${platform}] | ${user} : ${msg}`;
    io.emit('chat message', message);
}

// ================= tiktok handler ==============

const tiktokUsername = 'tribunnews';

// Create a new wrapper object and pass the username
const connection = new TikTokLiveConnection(tiktokUsername, {});

// Connect to the chat (await can be used as well)
connection.connect().then(state => {
    console.info(`Connected to roomId ${state.roomId}`);
}).catch(err => {
    console.error('Failed to connect', err);
});

// Define the events that you want to handle
// In this case we listen to chat messages (comments)
connection.on(WebcastEvent.CHAT, data => {
    // console.log(`${data.user?.displayId} (userId:${data.user?.id}) writes: ${data.content}`);
    emit_chat('TikTok', data.user?.displayId, data.content);
});

// And here we receive gifts sent to the streamer
connection.on(WebcastEvent.GIFT, data => {
    // console.log(`${data.user?.displayId} sends ${data.giftId}`);
    const message = `Sending Gift`;
    emit_chat('TikTok', data.user?.displayId, message);
});

// ======== youtube chat handler ========
const chat = new LiveChat(
    { liveId: 'Qr9YLkJ5S7cs' },
    5000,
    'live'
);

chat.on('chat', (data) => {
    const username = data.author.name;

    const comment = data.message
        .map(item =>
            'text' in item ? item.text : item.emojiText
        )
        .join('');

    // console.log(`${username}: ${comment}`);
    emit_chat('YouTube', username, comment);
});

chat.on('error', (error) => {
    console.error(error);
});

chat.on('end', (reason) => {
    console.log('Chat ended:', reason);
});

chat.start();

server.listen(3000, () => {
    console.log('listening on *:3000');
});