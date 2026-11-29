const { LiveChat } = require('youtube-chat-next');

function startYouTube(liveId, emitChat, emitYtQueue) {
    const chat = new LiveChat({ liveId }, 5000, 'live');

    const messageQueue = [];
    let isProcessing = false;
    let stopped = false;   // penanda: handler ini sudah dihentikan
    let timer = null;      // simpan id setTimeout supaya bisa dibatalkan

    function processQueue() {
        if (stopped || isProcessing || messageQueue.length === 0) {
            return;
        }

        isProcessing = true;

        const { username, comment } = messageQueue.shift();

        emitChat('YouTube', username, comment);
        emitYtQueue(messageQueue.length);

        timer = setTimeout(() => {
            isProcessing = false;
            processQueue();
        }, 500);
    }

    chat.on('chat', (data) => {
        if (stopped) return; // abaikan chat yang masih "nyangkut" setelah stop

        const username = data.author.name;

        const comment = data.message
            .map(item => 'text' in item ? item.text : item.emojiText)
            .join('');

        messageQueue.push({ username, comment });
        processQueue();
    });

    chat.on('error', (error) => {
        console.error('YouTube error:', error);
    });

    chat.on('end', (reason) => {
        console.log('YouTube chat ended:', reason);
    });

    chat.start();

    function stop() {
        stopped = true;
        clearTimeout(timer);     // batalkan timer yang sedang menunggu
        messageQueue.length = 0; // kosongkan antrean (referensi array tetap sama)
        isProcessing = false;
        emitYtQueue(0);          // reset angka antrean di tampilan
        chat.stop();             // hentikan polling ke YouTube
    }

    return { chat, stop };
}

module.exports = { startYouTube };