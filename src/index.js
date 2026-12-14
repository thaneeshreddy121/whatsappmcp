const express = require('express');
const { McpServer } = require('@modelcontextprotocol/sdk/server/mcp.js');
const { StreamableHTTPServerTransport } = require('@modelcontextprotocol/sdk/server/streamableHttp.js');
const { SSEServerTransport } = require('@modelcontextprotocol/sdk/server/sse.js');
const { z } = require('zod');
const wa = require('./whatsapp');

const app = express();
app.use(express.json());
wa.initClient();

app.get('/qr', (req, res) => {
  res.send(`<html><body><h1>Scan QR</h1><img src="${wa.getQR()}" /><script>setTimeout(()=>location.reload(), 3000)</script></body></html>`);
});

app.get('/api/chats', async (req, res) => {
  try { res.json(await wa.listChats(100)); } catch (e) { res.status(500).json({ error: e.message }); }
});

function createMcpServer() {
  const s = new McpServer({ name: 'whatsapp-mcp', version: '1.0.0' });

  s.tool('list_whatsapp_chats', { limit: z.number().optional() }, async ({ limit }) => {
    const chats = await wa.listChats(limit || 20);
    return { content: [{ type: 'text', text: JSON.stringify(chats, null, 2) }] };
  });

  s.tool('send_whatsapp', { phone: z.string(), message: z.string() }, async ({ phone, message }) => {
    const r = await wa.sendMessage(phone, message);
    return { content: [{ type: 'text', text: JSON.stringify(r) }] };
  });

  s.tool('get_chat_history', { phone: z.string(), limit: z.number().optional() }, async ({ phone, limit }) => {
    const h = await wa.getChatHistory(phone, limit || 10);
    return { content: [{ type: 'text', text: JSON.stringify(h, null, 2) }] };
  });

  s.tool('get_unread_whatsapp', {}, async () => {
    const u = await wa.getUnread();
    return { content: [{ type: 'text', text: u.length ? JSON.stringify(u, null, 2) : 'No unread messages' }] };
  });

  s.tool('search_whatsapp', { query: z.string() }, async ({ query }) => {
    const res = await wa.searchChats(query);
    return { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] };
  });

  s.tool('get_whatsapp_status', {}, async () => {
    return { content: [{ type: 'text', text: JSON.stringify({ ready: wa.getIsReady() }) }] };
  });

  s.tool('send_whatsapp_media', {
    phone: z.string(),
    filePath: z.string().optional(),
    mediaUrl: z.string().optional(),
    caption: z.string().optional()
  }, async ({ phone, filePath, mediaUrl, caption }) => {
    try {
      let r;
      if (filePath) {
        r = await wa.sendMediaFromFile(phone, filePath, caption || '');
      } else if (mediaUrl) {
        r = await wa.sendMediaFromUrl(phone, mediaUrl, caption || '');
      } else {
        return { content: [{ type: 'text', text: 'Error: Give either filePath or mediaUrl' }] };
      }
      return { content: [{ type: 'text', text: JSON.stringify(r) }] };
    } catch (e) {
      return { content: [{ type: 'text', text: 'Send failed: ' + e.message }] };
    }
  });

  s.tool('get_chat_media', { phone: z.string(), limit: z.number().optional() }, async ({ phone, limit }) => {
    const r = await wa.getChatMedia(phone, limit || 10);
    return { content: [{ type: 'text', text: JSON.stringify(r, null, 2) }] };
  });

  return s;
}

const transports = {};
app.get('/sse', async (req, res) => {
  const transport = new SSEServerTransport('/messages', res);
  transports[transport.sessionId] = transport;
  res.on('close', () => delete transports[transport.sessionId]);
  const server = createMcpServer();
  await server.connect(transport);
});

app.post('/messages', async (req, res) => {
  const sessionId = req.query.sessionId;
  const transport = transports[sessionId];
  if (transport) await transport.handlePostMessage(req, res, req.body);
  else res.status(400).send('No transport found');
});

app.all('/mcp', async (req, res) => {
  const mcpServer = createMcpServer();
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  await mcpServer.connect(transport);
  await transport.handleRequest(req, res, req.body);
});

//app.listen(3000, () => console.log('Server on http://localhost:3000 - Open /qr'));
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Server on port ' + PORT));