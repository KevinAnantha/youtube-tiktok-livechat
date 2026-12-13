const { LiveChat } = require('youtube-chat');

async function startYouTube(liveId, emitChat, emitYtQueue, emitYtConn){
    let messageQueue = [];
    let isProcessing = false;
    let stopped = false;   // penanda: handler ini sudah dihentikan
    let timer = null;      // simpan id setTimeout supaya bisa dibatalkan

    let interval = 0;

    const liveChat = new LiveChat({liveId: liveId});

    // Emit at start of observation chat.
    // liveId: string
    liveChat.on("start", (liveId) => {
        emitYtConn('connected');
    })

    // Emit at end of observation chat.
    // reason: string?
    liveChat.on("end", (reason) => {
        emitYtConn('offline');
    })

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

    // Emit at receive chat.
    // chat: ChatItem
    liveChat.on("chat", (chatItem) => {
        let comment = null;
        let username = chatItem.author.name;
        const fullText = chatItem.message
            .map((m) => m.text || m.emojiText || "")
            .join(" ")
            .trim();

        if (chatItem.superchat?.sticker) {
            comment = `[SUPER STICKER ${chatItem.superchat.amount}] : ${fullText}`;
        } else if (chatItem.superchat) {
            comment = `[SUPER CHAT ${chatItem.superchat.amount}] : ${fullText}`;
        } else if (chatItem.isMembership) {
            username = chatItem.author.name + ' 💎';
            comment = fullText;
        } else {
            comment = fullText;
        }
        // masukin ke queue
        messageQueue.push({ username, comment });
        processQueue();
    })

    // Emit when an error occurs
    // err: Error or any
    liveChat.on("error", (err) => {
        console.log(err);
        emitYtConn('error');
    })

    // Start fetch loop
    const ok = await liveChat.start()
    if (!ok) {
        // console.log("Failed to start, check emitted error")
    }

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

    function stop(){
        liveChat.stop();
        messageQueue = [];
        isProcessing = false;
        stopped = false;
    }

    return { stop };
}

module.exports = { startYouTube };
