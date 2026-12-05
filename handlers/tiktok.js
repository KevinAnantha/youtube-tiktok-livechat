const { TikTokLiveConnection, WebcastEvent } = require('tiktok-live-connector');

function startTikTok(username, emitChat, emitTiktokQueue, emitTiktokConn, emitTiktokDiamond, emitTiktokViewers) {
    const connection = new TikTokLiveConnection(username, {});
    console.log(username);
    let stopped = false; // penanda: handler ini sudah dihentikan
    let isProcessing = false;
    let messageQueue = [];
    let timer = null;

    let totalDiamond = 0;

    function processQueue(){
        if (stopped || isProcessing || messageQueue.length === 0) {
            return;
        }

        isProcessing = true;

        const { username, comment, icon, diamond } = messageQueue.shift();

        emitChat('TikTok', "@"+username, comment, icon);
        emitTiktokQueue(messageQueue.length);
        if(diamond){
            emitTiktokDiamond(diamond);
        }

        const interval = getDynamicInterval(messageQueue.length);

        timer = setTimeout(() => {
            isProcessing = false;
            processQueue();
        }, interval);
        
    }

    connection.connect()
        .then(state => {
            if (stopped) {
                // logout ditekan saat koneksi masih proses -> tutup sekarang
                connection.disconnect().catch(() => {});
                return;
            }
            console.info(`TikTok connected to roomId ${state.roomId}`);
            emitTiktokConn('connected')
        })
        .catch(err => {
            // if (!stopped) console.error('TikTok failed to connect', err);
            emitTiktokConn('error')
        });

    connection.on(WebcastEvent.CHAT, data => {
        if (stopped) return;
        const username = data.user?.displayId;
        const comment = data.content;
        messageQueue.push({ username, comment, icon: false, diamond : false });
        processQueue();
    });

    connection.on(WebcastEvent.GIFT, data => {
        if (stopped) return;
        const comment = data.common.describe;
        const icon = data.gift.icon.urlList[0];
        const username = data.user?.displayId;
        const diamond = data.gift.diamondCount;
        messageQueue.push({ username, comment, icon, diamond});
        processQueue();
    });

    connection.on(WebcastEvent.ROOM_USER, (event) => {
        emitTiktokViewers(event.total);
        // const topContributor = event.ranks[0];
        // if (topContributor) {
        //     console.log('Top contributor:', topContributor.user?.displayId, topContributor.score);
        // }
    });

    function stop() {
        stopped = true;
        if(timer){
            timer = null;
        }
        messageQueue.length = 0;
        isProcessing = false;
        connection
            .disconnect()
            .catch(err => console.error('TikTok disconnect error:', err));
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

    return { connection, stop };
}

module.exports = { startTikTok };