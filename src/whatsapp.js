const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode = require('qrcode');
const fs = require('fs');
const path = require('path');

let client = null;
let isReady = false;
let qrCodeData = '';

let chatsCache = null;
let chatsCacheTime = 0;
async function getChatsCached() {
  const now = Date.now();
  if (chatsCache && (now - chatsCacheTime) < 30000) return chatsCache;
  chatsCache = await client.getChats();
  chatsCacheTime = now;
  return chatsCache;
}

function initClient() {
  client = new Client({
    authStrategy: new LocalAuth({
      clientId: 'user-1',
      dataPath: './.wwebjs_auth'
    }),
    takeoverOnConflict: false,
    takeoverTimeoutMs: 10000,
    restartOnAuthFail: true,
    authTimeoutMs: 60000,
    qrMaxRetries: 5,
    webVersionCache: {
      type: 'remote',
      remotePath: 'https://raw.githubusercontent.com/wppconnect-team/wa-version/main/html/2.3000.1027934046-alpha.json',
    },
    puppeteer: {
      headless: true,
      timeout: 60000,
       executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--disable-blink-features=AutomationControlled',
        '--disable-features=IsolateOrigins,site-per-process',
        '--window-size=1280,720'
      ]
    }
  });

  client.on('qr', async (qr) => {
    qrCodeData = await qrcode.toDataURL(qr);
    console.log('QR received, open http://localhost:3000/qr');
  });

  client.on('ready', () => {
    isReady = true;
    console.log('✅ WhatsApp Web Ready');
  });

  client.on('auth_failure', (msg) => console.log('Auth failure:', msg));
  client.on('disconnected', () => { isReady = false; console.log('WhatsApp disconnected'); });

  client.initialize();
}

function getQR() { return qrCodeData; }
function getIsReady() { return isReady; }

async function listChats(limit = 20) {
  if (!isReady) throw new Error('WhatsApp not ready, scan QR at /qr');
  const chats = await getChatsCached();
  return chats.slice(0, limit).map(c => ({
    id: c.id._serialized,
    name: c.name || c.id.user,
    phone: c.id.user,
    isGroup: c.isGroup,
    unreadCount: c.unreadCount,
    lastMessage: c.lastMessage ? c.lastMessage.body?.slice(0, 100) : ''
  }));
}

async function sendMessage(phone, message) {
  if (!isReady) throw new Error('WhatsApp not ready, scan QR at /qr');
  const chatId = phone.includes('@') ? phone : phone.replace(/[^0-9]/g, '') + '@c.us';
  client.sendMessage(chatId, message).catch(e => console.log('Send error:', e.message));
  return { success: true, to: phone, message, note: 'Queued for sending' };
}

async function getChatHistory(phone, limit = 10) {
  if (!isReady) throw new Error('WhatsApp not ready');
  const chatId = phone.includes('@') ? phone : phone.replace(/[^0-9]/g, '') + '@c.us';
  const chat = await client.getChatById(chatId);
  const messages = await chat.fetchMessages({ limit });
  return messages.map(m => ({
    from: m.from,
    to: m.to,
    body: m.body,
    timestamp: new Date(m.timestamp * 1000).toISOString(),
    hasMedia: m.hasMedia,
    type: m.type
  }));
}

async function getUnread() {
  if (!isReady) throw new Error('WhatsApp not ready');
  const chats = await getChatsCached();
  const unreadChats = chats.filter(c => c.unreadCount > 0).slice(0, 10);
  const results = await Promise.all(unreadChats.map(async (chat) => {
    try {
      const msgs = await chat.fetchMessages({ limit: 5 });
      return msgs.filter(m => !m.fromMe).map(m => ({
        chat: chat.name || chat.id.user,
        phone: chat.id.user,
        body: m.body?.slice(0, 200) || '[media]',
        time: new Date(m.timestamp * 1000).toISOString()
      }));
    } catch (e) { return []; }
  }));
  return results.flat();
}

async function searchChats(query) {
  if (!isReady) throw new Error('WhatsApp not ready');
  const chats = await getChatsCached();
  const q = query.toLowerCase();
  return chats.filter(c => (c.name || '').toLowerCase().includes(q) || c.id.user.includes(q)).slice(0, 20).map(c => ({ name: c.name, phone: c.id.user, isGroup: c.isGroup, unreadCount: c.unreadCount }));
}

async function sendMediaFromUrl(phone, mediaUrl, caption = '') {
  if (!isReady) throw new Error('WhatsApp not ready');
  const chatId = phone.includes('@') ? phone : phone.replace(/[^0-9]/g, '') + '@c.us';
  const media = await MessageMedia.fromUrl(mediaUrl, { unsafeMime: true });
  await client.sendMessage(chatId, media, { caption });
  return { success: true, to: phone, source: 'url', url: mediaUrl, caption };
}

async function sendMediaFromFile(phone, filePath, caption = '') {
  if (!isReady) throw new Error('WhatsApp not ready');
  const chatId = phone.includes('@') ? phone : phone.replace(/[^0-9]/g, '') + '@c.us';
  const media = MessageMedia.fromFilePath(filePath);
  await client.sendMessage(chatId, media, { caption });
  return { success: true, to: phone, source: 'file', file: filePath, caption };
}

async function getChatMedia(phone, limit = 10) {
  if (!isReady) throw new Error('WhatsApp not ready');
  const chatId = phone.includes('@') ? phone : phone.replace(/[^0-9]/g, '') + '@c.us';
  const chat = await client.getChatById(chatId);
  const messages = await chat.fetchMessages({ limit });
  const out = [];
  if (!fs.existsSync('./media')) fs.mkdirSync('./media');
  for (const m of messages) {
    if (m.fromMe) continue; // <-- SKIP your own sent files, only theirs
    if (m.hasMedia) {
      try {
        const media = await m.downloadMedia();
        const ext = (media.mimetype || 'application/octet-stream').split('/')[1].split(';')[0];
        const filename = `${m.id.id}.${ext}`;
        const filePath = path.join('./media', filename);
        fs.writeFileSync(filePath, media.data, 'base64');
        out.push({ from: m.from, type: m.type, mimetype: media.mimetype, filename: media.filename || filename, savedTo: path.resolve(filePath), caption: m.body || '' });
      } catch (e) {
        out.push({ from: m.from, type: m.type, error: 'Failed to download: ' + e.message });
      }
    } else if (m.body) {
      out.push({ from: m.from, type: 'text', body: m.body });
    }
  }
  return out;
}

process.on('unhandledRejection', (err) => {
  console.log('Ignored crash (will retry):', err.message);
});
process.on('uncaughtException', (err) => {
  console.log('Ignored crash (will retry):', err.message);
});
process.on('SIGTERM', async () => {
  console.log('Nodemon restarting, closing WhatsApp...');
  try { if (client) await client.destroy(); } catch(e) {}
  process.exit(0);
});
process.on('SIGINT', async () => {
  console.log('Stopping...');
  try { if (client) await client.destroy(); } catch(e) {}
  process.exit(0);
});

module.exports = { initClient, getQR, getIsReady, listChats, sendMessage, getChatHistory, getUnread, searchChats, sendMediaFromUrl, sendMediaFromFile, getChatMedia };