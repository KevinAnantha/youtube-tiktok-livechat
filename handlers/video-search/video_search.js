const yts = require('yt-search');

async function searchVideoId(kataKunci, emitChat) {
    // 1. Lakukan pencarian
    const hasil = await yts(kataKunci);

    // 2. Ambil daftar video dari hasil pencarian
    const daftarVideo = hasil.videos;

    // 3. Cek apakah ada hasil yang ditemukan
    if (daftarVideo.length > 0) {
        const videoPertama = daftarVideo[0];

        // console.log('Judul    :', videoPertama.title);
        // console.log('Video ID :', videoPertama.videoId); // <--- INI ID VIDEONYA
        // console.log('Durasi   :', videoPertama.timestamp);
        // console.log('URL      :', videoPertama.url);
        emitChat('Browser', 'Music Player', `Added : ${videoPertama.title} - ${videoPertama.timestamp}`);
        // generate id playlist
        const songId = crypto.randomUUID();
        return {
            songId : songId,
            videoId: videoPertama.videoId,
            title: videoPertama.title,
            timestamp: videoPertama.timestamp
        };
    } else {
        emitChat('Browser', 'Music Player', 'Musik tidak ditemukan, Coba lagi :(')
        return null;
    }
}

module.exports = { searchVideoId };