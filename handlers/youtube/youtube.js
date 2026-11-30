const { LiveChat } = require('youtube-chat-next');

function startYouTube(liveId, emitChat, emitYtQueue, emitYtConn) {
    const chat = new LiveChat({ liveId }, 5000, 'live');

    const messageQueue = [];
    let isProcessing = false;
    let stopped = false;   // penanda: handler ini sudah dihentikan
    let timer = null;      // simpan id setTimeout supaya bisa dibatalkan
    let connected = false;

    let interval = 0;

    function processQueue() {
        if (stopped || isProcessing || messageQueue.length === 0) {
            return;
        }

        isProcessing = true;

        const { username, comment } = messageQueue.shift();

        emitChat('YouTube', username, comment);
        emitYtQueue(messageQueue.length);

        const interval = getDynamicInterval(messageQueue.length);

        timer = setTimeout(() => {
            isProcessing = false;
            processQueue();
        }, interval);
    }

    chat.on('chat', (data) => {
        if (stopped) return; // abaikan chat yang masih "nyangkut" setelah stop

        const username = data.author.name;

        const comment = data.message
            .map(item => 'text' in item ? item.text : item.emojiText)
            .join('');

        messageQueue.push({ username, comment });
        connected = true;
        if(connected){
            
        }
        processQueue();
    });

    chat.on('error', (error) => {
        console.error('YouTube error:', error);
    });

    chat.on('end', (reason) => {
        console.log('YouTube chat ended:', reason);
    });

    chat.start();

    let smoothedQueue = 0;
    let currentInterval = 150;

    function getDynamicInterval(queueLength) {
        const minInterval = 30;
        const maxInterval = 250;

        // Smoothing factor
        const alpha = 0.15;

        // Smooth queue fluctuation
        smoothedQueue =
            alpha * queueLength +
            (1 - alpha) * smoothedQueue;

        // Normalize queue
        const ratio = Math.min(smoothedQueue / 100, 1);

        // Calculate target interval
        const targetInterval =
            maxInterval -
            ratio * (maxInterval - minInterval);

        // Smooth interval transition
        currentInterval +=
            (targetInterval - currentInterval) * 0.2;

        return Math.round(currentInterval);
    }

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