
WHATSAPP MCP - OFFLINE WORKFLOW GUIDE
Run on your laptop only. No Render. No Docker. No Deploy.


WHAT IS THIS PROJECT?

This is a WhatsApp MCP Server.
It connects WhatsApp to Claude AI.

You type in Claude -> Claude calls this server ->
This server controls your WhatsApp.

You do NOT need internet hosting for learning.
Everything runs on localhost:3000 on your laptop.

NECESSARY DOWNLOADS - INSTALL BEFORE RUNNING

You need these 3 things installed on your laptop:

1. Node.js (v18 or v20)
   Download: https://nodejs.org
   Check after install in terminal:
   node -v
   npm -v
   If it shows version, Node is installed.

2. Google Chrome (Normal Chrome)
   Download: https://www.google.com/chrome/
   whatsapp-web.js uses Chrome in background to open
   WhatsApp Web. Without Chrome, QR will not show.

3. VS Code (To edit code)
   Download: https://code.visualstudio.com/

4. Git (Optional, only if you want to push to GitHub)
   Download: https://git-scm.com/

No Docker needed. No Docker account needed.
No Render needed for offline.

NECESSARY PACKAGES - WHAT NPM INSTALLS

When you run `npm install`, it downloads these packages
from package.json. You don't need to install one by one,
but you should know what each does:

1. whatsapp-web.js
   Command: npm install whatsapp-web.js
   Why: Main library. It opens WhatsApp Web, scans QR,
   sends / reads messages. Without this, no WhatsApp.

2. express
   Command: npm install express
   Why: Creates web server on localhost:3000.
   Handles routes: /qr, /api/chats, /mcp

3. qrcode
   Command: npm install qrcode
   Why: Converts WhatsApp QR text to QR image.
   Shows QR at http://localhost:3000/qr

4. @modelcontextprotocol/sdk
   Command: npm install @modelcontextprotocol/sdk
   Why: Makes your server speak MCP language.
   This is what lets Claude understand your 8 tools.

5. puppeteer (comes automatically with whatsapp-web.js)
   Command: Comes with whatsapp-web.js, no need to install separately.
   Why: Controls Chrome in background (headless).
   Opens WhatsApp Web without showing Chrome window.
   If Chrome not found error comes, run:
   npx puppeteer browsers install chrome

6. zod (comes with MCP SDK)
   Why: Validates data for MCP tools. Example: phone number
   must be string, message must be string.

ALL PACKAGES IN ONE COMMAND (If package.json is missing):
  npm install whatsapp-web.js express qrcode @modelcontextprotocol/sdk

Or just run (if package.json is there):
  npm install
  This installs everything automatically.

FILES IN THIS PROJECT - WHAT EACH FILE DOES


1. package.json
   What: List of all packages + start command.
   Important: It has "start": "node src/index.js"
   If you delete this, npm start will not work.

2. src/index.js - MAIN SERVER FILE (webapp.js)
   What: Starts Express server + MCP server.
   What it does:
   - Listens on port 3000
   - Shows /qr page
   - Shows /api/chats, /api/unread
   - Connects /mcp for Claude
   - Calls functions from whatsapp.js
   Packages used in this file: express, @modelcontextprotocol/sdk

3. src/whatsapp.js - WHATSAPP LOGIC FILE
   What: All WhatsApp work happens here.
   What it does:
   - initClient() - Starts WhatsApp client, shows QR
   - getQR() - Returns QR image
   - getIsReady() - Checks if WhatsApp connected
   - listChats() - Gets chat list
   - sendMessage() - Sends text
   - getChatHistory() - Reads old messages
   - getUnread() - Gets unread messages
   - searchChats() - Searches person by name
   - sendMediaFromUrl() - Sends image from link
   - sendMediaFromFile() - Sends image from laptop
   - getChatMedia() - Downloads photos/files sent to you
   Packages used in this file: whatsapp-web.js, qrcode, fs, path

4. .wwebjs_auth/ (Auto-created folder)
   What: Saves your WhatsApp login session.
   Do NOT delete unless you want to scan QR again.
   Do NOT share this folder. It is your WhatsApp login.

5. media/ (Auto-created folder)
   What: When someone sends you photo/file and you
   use getChatMedia, files are saved here.

6. README.txt (This file)
   What: Guide to run offline.

HOW IT WORKS - WORKFLOW


STEP 1: YOU START SERVER
  You run: npm start
  Server starts on: http://localhost:3000

STEP 2: WHATSAPP CONNECTS
  Server opens WhatsApp Web in hidden Chrome.
  It shows a QR code at: http://localhost:3000/qr
  You scan QR with your phone WhatsApp.
  Phone -> WhatsApp Web -> whatsapp-web.js -> MCP Server
  Now linked. Terminal shows: WhatsApp Web Ready

STEP 3: CLAUDE / TEST TOOL CONNECTS
  Claude (or MCP Inspector) connects to:
  http://localhost:3000/mcp
  It sees 8 tools.

STEP 4: YOU ASK SOMETHING
  Example: "Send Hi to Rahul"
  Claude decides which tool to use: sendMessage
  Claude sends to MCP: { phone: "919999999999", message: "Hi" }

STEP 5: MCP SENDS TO WHATSAPP
  MCP runs: client.sendMessage("919999999999@c.us", "Hi")
  whatsapp-web.js -> WhatsApp Web -> Your Phone -> Rahul's Phone
  Message delivered. MCP returns: { success: true }

STEP 6: YOU GET ANSWER BACK
  MCP -> Claude -> You see: "Message sent"

Same flow for reading:
  You ask: "Show unread"
  Claude calls: getUnread
  MCP runs: client.getChats() -> filter unreadCount > 0
  MCP returns messages -> Claude shows you list.

HOW TO RUN OFFLINE - STEP BY STEP


STEP 1: INSTALL NODE + CHROME (Only first time)
  Download Node.js from https://nodejs.org
  Download Chrome from https://www.google.com/chrome/

STEP 2: INSTALL PACKAGES (Only first time)
  Open Terminal in this folder and run:
  npm install
  Wait till it finishes. It will download all packages above.

  If you get Chrome error later, also run:
  npx puppeteer browsers install chrome

STEP 3: START SERVER
  npm start

  You should see:
  Server on port 3000

STEP 4: SCAN QR
  Open in browser:
  http://localhost:3000/qr

  On phone:
  WhatsApp -> Settings -> Linked Devices -> Link a Device
  Scan the QR on laptop screen.

  Wait 10 seconds. Terminal will show:
  WhatsApp Web Ready

  Done. WhatsApp is connected.

HOW TO TEST WITHOUT CLAUDE

Claude needs a public link, so offline we test with
browser + MCP Inspector.

TEST 1 - IN BROWSER:
  http://localhost:3000/
  Should show: WhatsApp MCP running

  http://localhost:3000/api/chats
  Should show your chat list in JSON.

  http://localhost:3000/api/unread
  Should show unread messages.

TEST 2 - WITH MCP INSPECTOR (Recommended):
  Open new terminal and run:
  npx @modelcontextprotocol/inspector

  Open in browser:
  http://localhost:6274

  Connect to:
  http://localhost:3000/mcp

  You will see 8 tools. Click any tool to test.

THE 8 TOOLS - WHAT THEY DO

1. listChats
   What: List all your WhatsApp chats.
   Example: "List my WhatsApp chats"

2. getUnread
   What: Show only unread messages.
   Example: "Show my unread WhatsApp messages"

3. sendMessage
   What: Send text message to anyone.
   Example: "Send to Rahul - Hi, meeting at 6 PM"
   Note: Use full number with country code.
   Example: 91 + 9999999999 = 919999999999

4. searchChats
   What: Find a person by name.
   Example: "Search for Priya"

5. getChatHistory
   What: Read last messages with a person.
   Example: "Show last 10 messages with Priya"

6. sendMediaFromUrl
   What: Send image / PDF from a link.
   Example: "Send this image to Amit: https://example.com/poster.jpg"

7. sendMediaFromFile
   What: Send image / file from your laptop.
   Example: "Send file C:/posters/poster.jpg to Amit"

8. getChatMedia
   What: Download photos / files someone sent you.
   Example: "Get media from Priya"
   Files are saved in ./media folder.

IMPORTANT NOTES

- 1 Server = 1 WhatsApp Number.
  If you scan with your number, it controls YOUR WhatsApp only.

- Do NOT share your QR code. QR = Full access to WhatsApp.

- Session is saved in .wwebjs_auth folder.
  If you delete this folder, you have to scan QR again.

- If server stops, WhatsApp disconnects.
  Just run npm start again and scan QR if asked.

- This is for learning / personal use.
  Do not spam. WhatsApp can ban numbers for spam.

TROUBLESHOOTING

Q: "node is not recognized"?
A: Node.js not installed. Install from https://nodejs.org
   Restart VS Code after install.

Q: "npm install fails"?
A: Delete node_modules folder and package-lock.json,
   then run npm install again.

Q: QR not showing?
A: Wait 20 seconds and refresh http://localhost:3000/qr
   Check terminal for error.

Q: "WhatsApp not ready"?
A: You have not scanned QR yet. Go to /qr and scan.

Q: "Could not find Chrome"?
A: Run: npx puppeteer browsers install chrome
   Then run npm start again.
   Also make sure Google Chrome is installed.

Q: Message not sent?
A: Check phone has internet.
   Check number has country code (91 for India).
   Check you scanned QR and terminal shows Ready.

Q: Port 3000 already in use?
A: Close old terminal or run:
   npx kill-port 3000
   Then npm start again.

NEXT STEP AFTER OFFLINE

Once you understand offline workflow, you can deploy
online (Render + Docker) to get a public link like:
https://your-app.onrender.com/mcp
Then you can connect that link in Claude App.

But for learning, offline is enough.

MADE FOR LEARNING WHATSAPP MCP WORKFLOW
