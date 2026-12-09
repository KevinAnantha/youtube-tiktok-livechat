const bar = document.getElementById('bar');
const queues = document.querySelectorAll('.queue');

const socket = io();

const form = document.getElementById('form');
const input = document.getElementById('input');
const messages = document.getElementById('messages');

const conections = document.querySelectorAll('.queue');

const ytQueueWrap = document.getElementById('ytQueueWrap');

let tiktokError = false;
const ytStatus = document.getElementById('ytStatus');
const ytStatusText = document.getElementById('ytStatusText');

const ttQueueWrap = document.getElementById('ttQueueWrap');
const ttDiamondWrap = document.getElementById('ttDiamondWrap');
const ttViewersWrap = document.getElementById('ttViewersWrap');

const tiktokIdInput = document.getElementById('tiktokIdInput'); 
const tiktokToggle = document.getElementById('tiktokToggle');

const youtubeIdInput = document.getElementById('youtubeIdInput'); 
const youtubeToggle = document.getElementById('youtubeToggle'); 

let youtubeError = false;
const ttStatus = document.getElementById('ttStatus');
const ttStatusText = document.getElementById('ttStatusText');

const MAX_MESSAGES = 200; // batasi jumlah chat agar halaman tidak berat

// cocokkan format: [Platform] | User : isi pesan
const pattern = /^\[(.+?)\]\s*\|\s*(.+?)\s*:\s*([\s\S]*)$/;

let isYtConnected = false;
let isTtConnected = false;
let queueFadeTimeout = null;

function updateBar() {
    // True jika posisi masih di paling atas (scrollY <= 20), False jika sudah di-scroll ke bawah
    const isAtTop = window.scrollY <= 20;
    const isScrolled = !isAtTop;
    const isMobile = window.matchMedia('(max-width: 768px)').matches;

    bar.classList.toggle('scrolled', isScrolled);
    document.body.classList.toggle('has-scrolled', isScrolled);

    queues.forEach(queue => {
        queue.classList.toggle('scrolled', isScrolled && !isMobile);
    });

    if (isAtTop) {
        // Posisi di paling atas: batalkan timer dan langsung sembunyikan semua queue
        clearTimeout(queueFadeTimeout);
        queueFadeTimeout = null;

        [ytQueueWrap, ttQueueWrap, ttDiamondWrap, ttViewersWrap].forEach(el => {
            el.classList.add("hidden");
            el.classList.remove("fade-in");
        });
    } else {
        // Posisi tidak di paling atas (sudah di-scroll): jalankan timer jika belum berjalan
        if (!queueFadeTimeout) {
            queueFadeTimeout = setTimeout(function () {
                // Pastikan ulang saat timer selesai bahwa posisi memang masih tidak di atas
                if (window.scrollY > 20) {
                    if (isYtConnected) {
                        ytQueueWrap.classList.remove("hidden");
                        ytQueueWrap.classList.add("fade-in");
                    }
                    if (isTtConnected) {
                        [ttQueueWrap, ttDiamondWrap, ttViewersWrap].forEach(el => {
                            el.classList.remove("hidden");
                            el.classList.add("fade-in");
                        });
                    }
                }
                queueFadeTimeout = null;
            }, 1000);
        }
    }
}

window.addEventListener('scroll', updateBar, { passive: true });
window.addEventListener('resize', updateBar);
updateBar();

tiktokToggle.addEventListener('change', function () {
    // Jika toggle ON (checked = true), input disabled (tidak bisa diedit)
    // Jika toggle OFF (checked = false), input aktif (bisa diedit)
    tiktokIdInput.disabled = this.checked;
});

youtubeToggle.addEventListener('change', function () {
    // Jika toggle ON (checked = true), input disabled (tidak bisa diedit)
    // Jika toggle OFF (checked = false), input aktif (bisa diedit)
    youtubeIdInput.disabled = this.checked;
});

// ---------- kirim pesan ----------
form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (input.value) {
        socket.emit('chat message', input.value);
        input.value = '';
    }
});

// ---------- status koneksi ----------
socket.on('connect', function () {
    // status.classList.add('online');
    // statusText.textContent = 'Terhubung';
});

socket.on('disconnect', function () {
    // status.classList.remove('online');
    // statusText.textContent = 'Terputus';
});

// ---------- terima pesan ----------
socket.on('chat message', function (msg, extra) {
    addMessage(msg, extra);
});

// ---------- update youtube status ----------
socket.on('youtube connection', function (val) {
    if (val == 'connected') {
        youtubeError = false;
        isYtConnected = true;
        ytStatus.classList.remove("status");
        ytStatus.classList.remove("status_off");
        ytStatus.classList.remove("hidden");
        ytStatus.classList.add("status_on");
        ytStatus.classList.toggle('show', true);
        ytStatusText.innerHTML = "Online";
        ytStatus.classList.add("online");
        disableYoutubeInput(true);
    } else if (val == "error") {
        youtubeError = true;
        isYtConnected = false;
        ytStatus.classList.remove("status");
        ytStatus.classList.remove("status_on");
        setTimeout(function () {
            ytStatus.classList.remove("fade-in");
            ytStatus.classList.add("fade-out");
            setTimeout(function () {
                ytStatus.classList.add("hidden");
                ytStatus.classList.remove("fade-out");
            }, 300)
        }, 3000)
        ytStatus.classList.add("status_off");
        ytStatus.classList.toggle('show', true);
        ytStatusText.innerHTML = "Error";
        ytStatus.classList.remove("online");
        disableYoutubeInput(false);
    } else if (val == 'connecting') {
        youtubeError = false;
        isYtConnected = false;
        ytStatus.classList.remove("status_on");
        ytStatus.classList.remove("status_off");
        ytStatus.classList.remove("hidden");
        ytStatus.classList.add("status");
        ytStatus.classList.toggle('show', true);
        ytStatusText.innerHTML = "Connecting";
        ytStatus.classList.remove("online");
        disableYoutubeInput(true);
    }else{
        youtubeError = false;
        isYtConnected = false;
        ytStatus.classList.remove("status_on");
        ytStatus.classList.remove("status_off");
        ytStatus.classList.remove("hidden");
        ytStatus.classList.add("status");
        ytStatus.classList.toggle('show', true);
        ytStatusText.innerHTML = "Disabled";
        ytStatus.classList.remove("online");
        disableYoutubeInput(false);
    }
});

let tiktokConnected = false;
// ---------- update tiktok status ----------
socket.on('tiktok connection', function (val) {
    if (val == 'connected') {
        isTtConnected = true;
        tiktokError = false;
        ttStatus.classList.toggle('show', true);
        ttStatusText.innerHTML = "Online";
        ttStatus.classList.remove("hidden");
        ttStatus.classList.remove("status");
        ttStatus.classList.remove("status_off");
        ttStatus.classList.add("status_on");
        ttStatus.classList.add('online');
        disableTiktokInput(true);
    } else if (val == "error") {
        isTtConnected = false;
        tiktokError = true;
        ttStatus.classList.remove("status_on");
        ttStatus.classList.remove("status");

        setTimeout(function () {
            ttStatus.classList.remove("fade-in");
            ttStatus.classList.add("fade-out");
            setTimeout(function () {
                ttStatus.classList.add("hidden");
                ttStatus.classList.remove("fade-out");
            }, 300)
        }, 3000)
        ttStatus.classList.add("status_off");
        ttStatus.classList.toggle('show', true);
        ttStatusText.innerHTML = "Error";
        ttStatus.classList.remove('online');
        disableTiktokInput(false);
    } else if (val == 'connecting') {
        isTtConnected = false;
        tiktokError = false;
        ttStatus.classList.remove("status_on");
        ttStatus.classList.remove("status_off");
        ttStatus.classList.remove("hidden");
        ttStatus.classList.add("status");
        ttStatus.classList.toggle('show', true);
        ttStatusText.innerHTML = "Connecting";
        ttStatus.classList.remove('online');
        disableTiktokInput(true);
    }else{
        isTtConnected = false;
        tiktokError = false;
        ttStatus.classList.remove("status_on");
        ttStatus.classList.remove("status_off");
        ttStatus.classList.remove("hidden");
        ttStatus.classList.add("status");
        ttStatus.classList.toggle('show', true);
        ttStatusText.innerHTML = "Disabled";
        ttStatus.classList.remove('online');
        disableTiktokInput(false);
    }
});

// ---------- update youtube queue ----------
socket.on('youtube queue', function (val) {
    if (val > 0) {
        ytQueueWrap.classList.add("online");
    } else {
        ytQueueWrap.classList.remove("online");
    }
    updateYtQueue(val);
});

// ---------- update tiktok queue ----------
socket.on('tiktok queue', function (val) {
    if (val > 0) {
        ttQueueWrap.classList.add("online");
    } else {
        ttQueueWrap.classList.remove("online");
    }
    updateTiktokQueue(val);
});

// ---------- update tiktok Diamond ----------
socket.on('tiktok diamond', function (val) {
    if (val > 0) {
        ttDiamondWrap.classList.add("online");
    } else {
        ttDiamondWrap.classList.remove("online");
    }
    updateTiktokDiamond(val);
});

// ---------- update tiktok Viewers ----------
socket.on('tiktok viewers', function (val) {
    if (val > 0) {
        ttViewersWrap.classList.add("online");
    } else {
        ttViewersWrap.classList.remove("online");
    }
    updateTiktokViewers(val);
});

// ---------- state chat overlay sound toggle  ----------
socket.on('enableOverlaySound', function (val) {
    if (val) {
        overlayChatSound.checked = true;
    } else {
        overlayChatSound.checked = false;
    }
});

// ---------- state chat sound toggle  ----------
let useSoundIndex = false;
socket.on('enableSound', function (val) {
    if (val) {
        useSoundIndex = true;
        chatSound.checked = true;
    } else {
        useSoundIndex = false;
        chatSound.checked = false;
    }
});

// ---------- state chat request music  ----------

socket.on('enableMusicRequest', function (val) {
    if (val) {
        musicRequest.checked = true;
    } else {
        musicRequest.checked = false;
    }
});

// ---------- tiktok id state  ----------
socket.on('useTiktok', function (val) {
    if (val) {
        disableTiktokInput(true);
    } else {
        disableTiktokInput(false);
    }
});

// ---------- tiktok id state  ----------
socket.on('tiktokId', function (val) {
    tiktokIdInput.value = val;
});

// ---------- youtube id state  ----------
socket.on('useYoutube', function (val) {
    if (val) {
        disableYoutubeInput(true);
    } else {
        disableYoutubeInput(false);
    }
});

// ---------- youtube id state  ----------
socket.on('youtubeId', function (val) {
    youtubeIdInput.value = val;
});

// ---------- delete song  ----------
socket.on('songDeleted', function (songId) {
    applyDeleteSong(songId);
});

// ---------- music  ----------
let player;
let playerSiap = false;
let playlist = [];
let lastNavAction = null; // melacak 'next' atau 'prev'

const playlistListEl = document.getElementById('playlistList');
const playlistCountEl = document.getElementById('playlistCount');

// Kunci unik untuk melacak posisi elemen saat animasi FLIP
function songKey(song) {
    return String(song.songId);
}

// Membuat elemen <li> untuk setiap lagu
function createSongElement(song, index) {
    const li = document.createElement('li');
    li.className = 'playlist-item' + (index === 0 ? ' is-playing' : '');
    li.dataset.key = songKey(song);

    const info = document.createElement('div');
    info.className = 'song-info';

    const titleEl = document.createElement('div');
    titleEl.className = 'song-title';
    // jika judul kosong, tampilkan videoId supaya tidak semua tertulis "Tanpa Judul"
    const displayTitle = song.title || song.videoId || 'Tanpa Judul';
    titleEl.textContent = displayTitle;
    titleEl.title = displayTitle;

    const timeEl = document.createElement('div');
    timeEl.className = 'song-time';
    timeEl.textContent = song.timestamp || '';

    info.appendChild(titleEl);
    info.appendChild(timeEl);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn-del-song';
    delBtn.title = 'Hapus lagu';
    delBtn.textContent = '×';
    delBtn.onclick = function () {
        handleDeleteSong(song.songId, li);
    };

    li.appendChild(info);
    li.appendChild(delBtn);
    return li;
}

// Render playlist dengan deteksi arah animasi (init | next | prev | append | delete)
function renderPlaylist(mode = 'init') {
    playlistCountEl.textContent = `${playlist.length} lagu`;

    if (playlist.length === 0) {
        playlistListEl.innerHTML = '<li class="playlist-empty">Belum ada lagu di playlist</li>';
        return;
    }

    // Mode tambah lagu baru di paling bawah
    if (mode === 'append') {
        const emptyEl = playlistListEl.querySelector('.playlist-empty');
        if (emptyEl) emptyEl.remove();

        const newIndex = playlist.length - 1;
        const newEl = createSongElement(playlist[newIndex], newIndex);
        newEl.classList.add('anim-enter-bottom');
        playlistListEl.appendChild(newEl);
        return;
    }

    // 1. FIRST: Rekam posisi awal semua item yang sedang tampil
    const listRect = playlistListEl.getBoundingClientRect();
    const oldElements = Array.from(playlistListEl.querySelectorAll('.playlist-item'));
    const firstPositions = new Map();

    oldElements.forEach(el => {
        firstPositions.set(el.dataset.key, el.getBoundingClientRect());
    });

    // Jika mode 'next', buat kloningan item teratas untuk animasi fade-out di tempat
    let exitGhost = null;
    if (mode === 'next' && oldElements.length > 0) {
        const topEl = oldElements[0];
        const topRect = topEl.getBoundingClientRect();
        exitGhost = topEl.cloneNode(true);
        exitGhost.style.position = 'absolute';
        exitGhost.style.top = `${topRect.top - listRect.top + playlistListEl.scrollTop}px`;
        exitGhost.style.left = '0';
        exitGhost.style.right = '4px';
        exitGhost.style.margin = '0';
    }

    // 2. LAST: Render ulang DOM sesuai array playlist terbaru
    playlistListEl.innerHTML = '';
    const newElements = [];

    playlist.forEach((song, idx) => {
        const el = createSongElement(song, idx);
        playlistListEl.appendChild(el);
        newElements.push(el);
    });

    if (exitGhost) {
        playlistListEl.appendChild(exitGhost);
        requestAnimationFrame(() => {
            exitGhost.classList.add('playlist-ghost-exit');
            setTimeout(() => exitGhost.remove(), 330);
        });
    }

    // 3. INVERT & PLAY: Geser mulus item lama ke posisi barunya, fade-in item baru
    newElements.forEach((el, idx) => {
        const oldRect = firstPositions.get(el.dataset.key);
        if (oldRect) {
            const newRect = el.getBoundingClientRect();
            const deltaY = oldRect.top - newRect.top;
            if (deltaY !== 0) {
                el.style.transform = `translateY(${deltaY}px)`;
                el.style.transition = 'none';
                requestAnimationFrame(() => {
                    el.style.transition = 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)';
                    el.style.transform = '';
                });
            }
        } else if (mode === 'prev' && idx === 0) {
            // Lagu baru muncul di posisi paling atas saat Prev
            el.classList.add('anim-enter-top');
        }
    });
}

// Eksekusi penghapusan di UI & kontrol player untuk semua device
function applyDeleteSong(songId) {
    const index = playlist.findIndex(item => item.songId === songId);
    if (index === -1) return; // Sudah terhapus atau tidak ditemukan

    const isCurrentPlaying = index === 0;
    const hasNextSong = playlist.length > 1;
    const liElement = playlistListEl.querySelector(`.playlist-item[data-key="${songKey({ songId })}"]`);

    if (liElement) {
        const listRect = playlistListEl.getBoundingClientRect();
        const itemRect = liElement.getBoundingClientRect();

        // Buat ghost untuk animasi fade menghilang
        const ghost = liElement.cloneNode(true);
        ghost.style.position = 'absolute';
        ghost.style.top = `${itemRect.top - listRect.top + playlistListEl.scrollTop}px`;
        ghost.style.left = '0';
        ghost.style.right = '4px';
        ghost.style.margin = '0';

        // Filter array lokal berdasarkan songId & re-render agar item bawah naik mulus via FLIP
        playlist = playlist.filter(item => item.songId !== songId);
        renderPlaylist('delete');

        playlistListEl.appendChild(ghost);
        requestAnimationFrame(() => {
            ghost.classList.add('playlist-ghost-exit');
            setTimeout(() => ghost.remove(), 330);
        });
    } else {
        playlist = playlist.filter(item => item.songId !== songId);
        renderPlaylist('delete');
    }

    if (isCurrentPlaying) {
        if (hasNextSong) {
            // Putar lagu berikutnya yang sekarang naik ke indeks 0
            putarLagu(playlist[0].videoId);
        } else {
            player.destroy(); // Menghapus iframe lama beserta sisa thumbnail-nya
            onYouTubeIframeAPIReady(); // Membuat ulang iframe kosong (hitam + logo YouTube)
        }
    }
}

// Hapus lagu dari UI dengan fade-out & item bawah naik ke atas berdasarkan songId
function handleDeleteSong(songId, liElement) {
    socket.emit('deleteSong', songId);
}

// Play lagu pertama saat load awal
socket.on('playlist', function (data) {
    playlist = Array.isArray(data) ? data : [];
    renderPlaylist('init');
    if (playlist.length > 0) {
        putarLagu(playlist[0].videoId);
    }
});

// Lagu baru masuk -> push & tampil di paling bawah
socket.on('newSong', function (data) {
    playlist.push(data);
    renderPlaylist('append');
    if(noSong){
        putarLagu(playlist[0].videoId);
        noSong = false;
    }
});

// trigger play current song
socket.on('playSongTrigger', function (val) {
    if(val){
        putarLagu(playlist[0].videoId);
    }
});

// trigger stop current song
socket.on('stopSongTrigger', function (val) {
    if(val){
        if (playerSiap) player.stopVideo();
    }
});

    // trigger reset chat
socket.on('resetChatTrigger', function (val) {
    window.location.reload();
});

// Tidak ada lagu lagi -> kosongkan daftar playlist
let noSong = false;
socket.on('noSongTrigger', function () {
    lastNavAction = null;
    playlist = [];
    renderPlaylist('init');
    noSong = true;
});

// Update keseluruhan playlist saat Next atau Prev
socket.on('playNext', function (data) {
    noSong = false;
    
    const val = Array.isArray(data) ? data : [];

    // Deteksi otomatis apakah ini perpindahan 'prev' atau 'next'
    let direction = lastNavAction || 'next';
    if (!lastNavAction && playlist.length > 0 && val.length > 1) {
        if (songKey(playlist[0]) === songKey(val[1])) {
            direction = 'prev';
        }
    }
    lastNavAction = null;

    if (playerSiap) player.stopVideo();
    playlist = val;
    renderPlaylist(direction);

    if (playlist.length > 0) {
        putarLagu(playlist[0].videoId);
    }else{
        socket.emit('noPlaylist', true);
    }
});

function playNext() {
    lastNavAction = 'next';
    socket.emit('nextSong', true);
}

function playPrev() {
    lastNavAction = 'prev';
    socket.emit('prevSong', true);
}

function playNow(){
    socket.emit('playSong', true);
}

// 2. Fungsi ini otomatis dipanggil oleh YouTube saat script API selesai dimuat
function onYouTubeIframeAPIReady() {
    player = new YT.Player('yt-player', {
        height: '100%', // bisa diubah jadi '0' jika ingin disembunyikan
        width: '100%',  // bisa diubah jadi '0' jika ingin disembunyikan
        videoId: '',   // kosongkan di awal agar tidak langsung memutar apa pun
        playerVars: {
            autoplay: 1,
            controls: 1
        },
        events: {
            onReady: () => {
                playerSiap = true;
                console.log('Player YouTube siap!');
                if(playlist.length > 0){
                    putarLagu(playlist[0].videoId);
                }
            },
            onStateChange: (event) => {
                // YT.PlayerState.ENDED bernilai 0 (artinya lagu sudah selesai)
                if (event.data === YT.PlayerState.ENDED) {
                    // console.log('Lagu selesai! Lanjut putar antrean berikutnya...');
                    playNext();
                }
            }
        }
    });
}

// 3. Fungsi untuk memutar lagu berdasarkan videoId dari server
function putarLagu(videoId) {
    if (!playerSiap) {
        console.log('Player belum siap, tunggu sebentar...');
        return;
    }
    player.loadVideoById(videoId);
}

// 4. Fungsi kontrol tambahan (opsional)
function stopLagu() {
    if (playerSiap) player.stopVideo();
    socket.emit('stopSong', true);
}

function resetPlaylist(){
    stopLagu();
    
    // 2. Hancurkan player lama dan inisialisasi ulang ke keadaan kosong awal
    if (player && playerSiap) {
        playerSiap = false;
        player.destroy(); // Menghapus iframe lama beserta sisa thumbnail-nya
        onYouTubeIframeAPIReady(); // Membuat ulang iframe kosong (hitam + logo YouTube)
    }
    socket.emit('resetPlaylist', true);
}

// Hanya host di daftar ini yang boleh dimuat
const ALLOWED_IMAGE_HOSTS = ['tiktokcdn.com', 'tiktokcdn-us.com'];

function safeImageUrl(raw) {
    try {
        const u = new URL(raw);
        if (u.protocol !== 'https:') return null;
        const ok = ALLOWED_IMAGE_HOSTS.some(h => u.hostname === h || u.hostname.endsWith('.' + h));
        return ok ? u.href : null;
    } catch (e) {
        return null;
    }
}

function createGiftIcon(url) {
    const src = safeImageUrl(url);
    if (!src) return null;

    const img = document.createElement('img');
    img.className = 'gift-icon';
    img.alt = 'gift';
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    img.onerror = () => img.remove(); // gagal dimuat -> dibuang
    img.src = src;
    return img;
}

function createMessage(raw, extra) {
    const item = document.createElement('li');
    const match = raw.match(pattern);

    if (!match) {
        item.className = 'msg system';
        item.textContent = raw;
        return item;
    }

    const platform = match[1];
    const user = match[2];
    const text = match[3];

    item.className = 'msg';
    if(extra){
        item.className = 'msg ' + 'tiktokGift';
    }else{
        item.className = 'msg';
    }

    const head = document.createElement('div');
    head.className = 'msg-head';

    const tag = document.createElement('span');
    tag.className = 'tag ' + platform.toLowerCase().replace(/[^a-z0-9]/g, '');
    tag.textContent = platform;

    const userEl = document.createElement('span');
    userEl.className = 'user';
    userEl.textContent = user;

    head.appendChild(tag);
    head.appendChild(userEl);

    const body = document.createElement('div');
    body.className = 'text';
    body.textContent = text;
    if (extra) {
        const icon = createGiftIcon(extra);
        if (icon) body.appendChild(icon);
    }

    item.appendChild(head);
    item.appendChild(body);
    return item;
}

function addMessage(raw, extra) {
    const nearBottom =
        window.innerHeight + window.scrollY >= document.body.scrollHeight - 120;

    const empty = document.getElementById('empty');
    if (empty) empty.remove();

    if(useSoundIndex){
        if(extra){
            playGiftSound();
        }else{
            playNotifSound();
        }
    }

    messages.appendChild(createMessage(raw, extra));

    while (messages.children.length > MAX_MESSAGES) {
        messages.removeChild(messages.firstChild);
    }

    if (nearBottom) {
        window.scrollTo(0, document.body.scrollHeight);
    }

    updateBar();
}

function updateYtQueue(val) {
    const queue = document.getElementById('ytQueue');
    queue.textContent = val;
}

function updateTiktokQueue(val) {
    const queue = document.getElementById('ttQueue');
    queue.textContent = val;
}

function updateTiktokDiamond(val) {
    const diamonds = document.getElementById('ttDiamond');
    diamonds.textContent = val;
}

function updateTiktokViewers(val) {
    const viewers = document.getElementById('ttViewers');
    const bersih = Number(val.replace(/\D/g, ''));
    const hasil = bersih.toLocaleString('id-ID');
    viewers.textContent = hasil;
}

function reconnectYoutube(){
    if(youtubeError){
        socket.emit('reconnectYoutube', true);
    }
}
function reconnectTiktok(){
    if(tiktokError){
        socket.emit('reconnectTiktok', true);
    }
}

function logout() {
    window.location.replace("/logout");
}

function resetChat() {
    socket.emit('resetChat', true);
}

function togglePanel(side, forceState) {
    const panel = document.getElementById(side === 'left' ? 'leftPanel' : 'rightPanel');
    const btn = document.getElementById(side === 'left' ? 'btnToggleLeft' : 'btnToggleRight');

    const shouldOpen = typeof forceState === 'boolean'
        ? forceState
        : panel.classList.contains('closed');

    panel.classList.toggle('closed', !shouldOpen);
    btn.classList.toggle('active', shouldOpen);
}

function scrollToBottom() {
    window.scrollTo({
        top: document.documentElement.scrollHeight,
        behavior: 'smooth'
    });
}

let overlayChatSound = document.getElementById('overlayChatSound');
let chatSound = document.getElementById('chatSound');

overlayChatSound.addEventListener('change', function () {
    const isActive = this.checked; // true (On) atau false (Off)

    if (isActive) {
        // Contoh kirim status ke server via socket.io:
        socket.emit('overlayChatSound', true);
    } else {
        socket.emit('overlayChatSound', false);
    }
});

chatSound.addEventListener('change', function () {
    const isActive = this.checked; // true (On) atau false (Off)

    if (isActive) {
        // Contoh kirim status ke server via socket.io:
        socket.emit('chatSound', true);
    } else {
        socket.emit('chatSound', false);
    }
});

let musicRequest = document.getElementById('musicRequest');
musicRequest.addEventListener('change', function () {
    const isActive = this.checked; // true (On) atau false (Off)

    if (isActive) {
        // Contoh kirim status ke server via socket.io:
        socket.emit('musicRequest', true);
    } else {
        socket.emit('musicRequest', false);
    }
});

// --- TAMBAHAN: Fungsi Suara Notifikasi (Web Audio API) ---
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playNotifSound() {
    // Mengaktifkan kembali AudioContext jika diblokir oleh kebijakan autoplay browser
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    // Tipe gelombang 'sine' menghasilkan suara yang lembut
    osc.type = 'sine';
    // Nada naik cepat dari C6 (1046 Hz) ke E6 (1318 Hz) seperti efek "ding-tong" lembut
    osc.frequency.setValueAtTime(1046.5, now);
    osc.frequency.exponentialRampToValueAtTime(1318.5, now + 0.08);

    // Atur volume (0.25 agar tidak terlalu keras/mengagetkan)
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.25, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    osc.stop(now + 0.25);
}

function playGiftSound() {
    // Mengaktifkan kembali AudioContext jika diblokir oleh kebijakan autoplay browser
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }

    const now = audioCtx.currentTime;

    // Pola arpeggio C Mayor (C6 - E6 - G6 - C7) untuk kesan meriah & spesial
    const notes = [
        { freq: 1046.50, start: 0.00, duration: 0.22, gain: 0.20 }, // C6
        { freq: 1318.51, start: 0.07, duration: 0.22, gain: 0.22 }, // E6
        { freq: 1567.98, start: 0.14, duration: 0.25, gain: 0.25 }, // G6
        { freq: 2093.00, start: 0.21, duration: 0.45, gain: 0.28 }  // C7 (nada puncak dengan ekor lebih panjang)
    ];

    notes.forEach((note) => {
        const startTime = now + note.start;
        const endTime = startTime + note.duration;

        // 1. Oscillator utama (sine) untuk nada dasar yang lembut dan jernih
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(note.freq, startTime);

        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.linearRampToValueAtTime(note.gain, startTime + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.001, endTime);

        osc.connect(gain);
        gain.connect(audioCtx.destination);

        osc.start(startTime);
        osc.stop(endTime + 0.02);

        // 2. Layer harmonik (triangle) 1 oktaf di atasnya untuk efek kilauan (sparkle)
        const shimmerOsc = audioCtx.createOscillator();
        const shimmerGain = audioCtx.createGain();
        const shimmerEndTime = startTime + (note.duration * 0.85);

        shimmerOsc.type = 'triangle';
        shimmerOsc.frequency.setValueAtTime(note.freq * 2, startTime);

        shimmerGain.gain.setValueAtTime(0.001, startTime);
        shimmerGain.gain.linearRampToValueAtTime(note.gain * 0.18, startTime + 0.01);
        shimmerGain.gain.exponentialRampToValueAtTime(0.001, shimmerEndTime);

        shimmerOsc.connect(shimmerGain);
        shimmerGain.connect(audioCtx.destination);

        shimmerOsc.start(startTime);
        shimmerOsc.stop(shimmerEndTime + 0.02);
    });
}

function tiktokToggleAction(el){
    const isChecked = el.checked;
    if(isChecked){
        disableTiktokInput(true);
        const tiktokNewId = tiktokIdInput.value;
        socket.emit('reconnectNewTiktok', tiktokNewId);
    }else{
        disableTiktokInput(false);
        socket.emit('disableTiktok', true);
    }
}

function disableTiktokInput(val){
    if(val){
        tiktokToggle.checked = true;
        tiktokIdInput.disabled = true;
    }else{
        tiktokToggle.checked = false;
        tiktokIdInput.disabled = false;
    }
}

function youtubeToggleAction(el){
    const isChecked = el.checked;
    if(isChecked){
        disableYoutubeInput(true);
        const youtubeNewId = youtubeIdInput.value;
        socket.emit('reconnectNewYoutube', youtubeNewId);
    }else{
        disableYoutubeInput(false);
        socket.emit('disableYoutube', true);
    }
}

function disableYoutubeInput(val){
    if(val){
        youtubeToggle.checked = true;
        youtubeIdInput.disabled = true;
    }else{
        youtubeToggle.checked = false;
        youtubeIdInput.disabled = false;
    }
}