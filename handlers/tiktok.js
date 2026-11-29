const { TikTokLiveConnection, WebcastEvent } = require('tiktok-live-connector');

function startTikTok(username, emitChat) {
    const connection = new TikTokLiveConnection(username, {});
    let stopped = false; // penanda: handler ini sudah dihentikan

    connection.connect()
        .then(state => {
            if (stopped) {
                // logout ditekan saat koneksi masih proses -> tutup sekarang
                connection.disconnect().catch(() => {});
                return;
            }
            console.info(`TikTok connected to roomId ${state.roomId}`);
        })
        .catch(err => {
            if (!stopped) console.error('TikTok failed to connect', err);
        });

    connection.on(WebcastEvent.CHAT, data => {
        if (stopped) return;
        emitChat('TikTok', data.user?.displayId, data.content);
    });

    connection.on(WebcastEvent.GIFT, data => {
        if (stopped) return;
        emitChat('TikTok', data.user?.displayId, 'Sending Gift');
    });

    function stop() {
        stopped = true;
        connection
            .disconnect()
            .catch(err => console.error('TikTok disconnect error:', err));
    }

    return { connection, stop };
}

module.exports = { startTikTok };