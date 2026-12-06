# ▶ YouTiL — YouTube & TikTok LiveChat Monitor & OBS Overlay

**YouTiL** (*YouTube TikTok LiveChat*) is a lightweight, self-hosted dashboard for real-time YouTube & TikTok live chat monitoring, seamless OBS stream overlays, and an interactive viewer music request queue.

Merge chats from both platforms into a single unified feed, display transparent overlays in OBS Studio, highlight TikTok gifts with custom sound alerts, and let your viewers queue YouTube music directly from live chat—all with zero complicated setup.

<img width="1920" height="962" alt="Screenshot 2026-12-07 at 00-01-21 Live Chat" src="https://github.com/user-attachments/assets/30e5c6dd-7d2b-433c-9944-49bade36b168" />

---

## ✨ Key Features

* **Unified Multi-Platform Chat:** Merges YouTube Live and TikTok Live chats into one clean, real-time feed with platform badges.
* **Adaptive Seamless Chat Queue:** Prevents sudden walls of text during chat floods. Messages appear smoothly one by one, automatically accelerating when the queue grows larger.
* **TikTok Gift Highlights & Alerts:** Incoming TikTok gifts stand out with a **gold-highlighted chat card**, gift icon, and a special celebratory chime—distinct from standard chat notification sounds.
* **Interactive Music Request Queue:** Viewers can request songs directly in chat using `music! <song title>`. YouTiL automatically searches YouTube, queues the track, and plays the video in the dashboard player.
* **Multi-Device Real-Time Sync:** Playback controls (`Prev`, `Play`, `Next`, `Reset Playlist`, `Stop`), song deletions, and chat clears stay instantly synchronized across all open dashboards and OBS overlays.
* **Live Stream Metrics:** Monitor connection statuses, YouTube & TikTok chat queue sizes, estimated TikTok Diamonds, and live TikTok viewer counts right from the top bar.
* **Admin Chat Broadcast:** Send messages directly from the main dashboard as an Admin—appearing simultaneously on your dashboard and OBS chat overlay.
* **Mobile-Friendly View:** Open the dashboard on your smartphone to monitor incoming chats, check platform connection statuses, and reply as Admin on the go.

---

## 🚀 Quick Start / Installation

You can run **YouTiL** in two simple ways—either via the standalone Windows executable (no coding tools required) or from the source code using Node.js.

### Option 1: Standalone Windows App (Easiest — No Installation Needed)
1. Go to the **[Releases Page](https://github.com/KevinAnantha/youtube-tiktok-livechat/releases)** and download the latest `.exe` file.
2. Double-click the downloaded `.exe` file to start the server.
3. A terminal window will appear displaying your **Local** and **Network** URLs.

### Option 2: Run from Source (Node.js)
1. Make sure you have **[Node.js](https://nodejs.org/)** (v18 or higher recommended) installed on your computer.
2. Clone this repository and enter the project folder:
   ```bash
   git clone https://github.com/KevinAnantha/youtube-tiktok-livechat.git
   cd youtube-tiktok-livechat
   ```
3. Install the dependencies:
   ```bash
   npm install
   ```
4. Start the application:
   ```bash
   npm run start
   ```

### 🌐 Accessing the Dashboard & Other Devices
Once the server is running, you will see a status box in your terminal:
* **On the same PC:** Open your browser and go to `http://localhost:3003`
* **On another device (Phone / Second Laptop):** Make sure both devices are connected to the **same Wi-Fi / LAN network**, then open the **Network URL** shown in your terminal (e.g., `http://192.168.18.x:3003`).

---

## 🖥️ Available Views & OBS Overlay URLs

YouTiL provides three dedicated views out of the box:

| View | URL | Purpose |
| :--- | :--- | :--- |
| **Main Dashboard** | `http://localhost:3003/` | Full control center for stream connections, chat monitoring, settings, and the music player. |
| **Chat Overlay** | `http://localhost:3003/overlay/chat` | Transparent browser source for OBS Studio displaying merged YouTube & TikTok live chat. |
| **Playlist Overlay** | `http://localhost:3003/overlay/playlist` | Transparent browser source for OBS Studio showing the currently playing track and upcoming queue. |

### 🎨 Playlist Overlay URL Parameters
Customize how `/overlay/playlist` looks inside your OBS Browser Source by adding query parameters:
* `?max=6` — Set the maximum number of visible songs in the overlay (default is `6`; remaining tracks are summarized as `+ N lagu lagi`).
* `?header=0` — Hide the `"Playlist"` header bar and total song counter for a more minimal look.

**Example:**
```text
http://localhost:3003/overlay/playlist?max=4&header=0
```

---

## 🎛️ Dashboard Guide

### Right Panel — Settings & Controls
1. **YT Live Id:** Enter your YouTube Livestream Video ID (the string after `v=` or `/live/`) and flip the toggle **ON** to connect.
2. **TT Live Id:** Enter the TikTok creator's `@username` (without `@`) and flip the toggle **ON** to connect.
3. **Enable Chat Notification:** Toggle soft audio chimes on/off for incoming messages on the **Main Dashboard**.
4. **Enable Chat Overlay Notification:** Toggle audio chimes on/off specifically for the **OBS Chat Overlay** (`/overlay/chat`).
5. **Music Request:** Enable or disable viewer song requests (`music!`) globally.
6. **Clear All Chat:** Instantly wipes all messages from both the Main Dashboard and the OBS Chat Overlay without disconnecting your active YouTube/TikTok streams.

> **Auto-Reconnect Behavior:** If a stream disconnects or encounters an error, its toggle switch will automatically turn **OFF**. Simply flip the toggle **ON** again whenever you are ready to reconnect.

### Left Panel — Music Player & Queue
* **How Viewers Request Songs:** Viewers type `music! <song name>` in either YouTube or TikTok live chat (e.g., `music! Bohemian Rhapsody`). YouTiL searches YouTube automatically and appends the matching video to the bottom of the playlist.
* **Playback Controls:** Use **<< Prev**, **Play**, **Next >>**, **Reset Playlist**, or **Stop** to control playback. Every action—including deleting individual tracks (`×`)—syncs immediately across all open dashboards and the OBS Playlist Overlay.

### 📱 Mobile View
When opened on a smartphone screen, the side panels automatically tuck away to give you a clean, distraction-free interface containing:
* Live merged chat feed
* Top navigation bar with platform connection status badges
* Admin message input bar at the bottom

---

## ⚠️ Important Notice (TikTok Connection Rate Limits)

Please avoid repeatedly toggling the **TikTok Live** connection ON and OFF within a short period. TikTok Live connections rely on **EulerStream**, which enforces rate limits on frequent connect/reconnect requests. Excessive reconnecting may temporarily block your IP from connecting to TikTok Live until the cooldown expires.

---

## 🛠️ Built With

* **[Node.js](https://nodejs.org/)** & **[Express.js](https://expressjs.com/)** — Backend server & routing
* **[Socket.IO](https://socket.io/)** — Real-time bidirectional sync between server, dashboard, and overlays
* **[tiktok-live-connector](https://github.com/zerodytrash/TikTok-Live-Connector)** — TikTok Live chat & gift event listener
* **[youtube-chat](https://www.npmjs.com/package/youtube-chat)** — YouTube Live chat listener without API quota limits
* **[yt-search](https://www.npmjs.com/package/yt-search)** — YouTube video search for viewer music requests

---

## 🔍 Keywords & Tags

`youtube-live-chat` `tiktok-live-chat` `merge-live-chat` `obs-overlay` `stream-overlay` `live-chat-monitor` `youtube-tiktok-chat` `music-request-queue` `song-request-bot` `tiktok-gift-alert` `nodejs` `expressjs` `socketio` `youtil`

`#YouTubeLive` `#TikTokLive` `#LiveChatOverlay` `#OBSOverlay` `#StreamTools` `#MusicRequest` `#ChatMonitor` `#YouTiL`
