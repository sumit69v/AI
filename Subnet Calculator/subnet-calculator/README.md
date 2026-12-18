# SubnetCraft — IPv4 & IPv6 Subnet Calculator

A zero-dependency, 100% client-side IPv4 & IPv6 subnetting web app with interactive bit editing, subnet splitting, VLSM planning, IP membership checking, CIDR reference tables, and binary step-by-step math.

## Included Files

| File | Purpose |
| --- | --- |
| `index.html` | Page layout and semantic markup |
| `styles.css` | Responsive styles, light & dark themes, print styles |
| `subnet.js` | Pure IPv4 (32-bit unsigned) & IPv6 (128-bit `BigInt`) subnet math engine |
| `app.js` | Interactive UI controller, URL sharing, copy & CSV/JSON/Markdown export |
| `start-server.ps1` | Zero-dependency local HTTP server script for Windows PowerShell |
| `README.md` | This local deployment guide |

No build step, npm install, database, or internet connection is required.

---

## Local Deployment Guide

First, if you received `subnet-calculator.zip`, extract it to any folder on your PC (for example `C:\Apps\subnet-calculator` or `~/Apps/subnet-calculator`).

### Option 1: Open Directly in Browser (Fastest)
Double-click `index.html` to open it in Chrome, Edge, Firefox, or Safari.
- All subnet calculations, dark mode, presets, and CSV downloads work immediately over `file://`.
- *Note:* Some browsers restrict the Clipboard API on `file://` pages, so the app falls back automatically. Use one of the local HTTP server options below for full Clipboard API and shareable `http://` URL support.

### Option 2: Windows PowerShell Server (No Extra Software Needed)
Open PowerShell inside the extracted `subnet-calculator` folder and run:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\start-server.ps1 -Port 8080 -OpenBrowser
```

- Opens `http://127.0.0.1:8080/` automatically in your default browser.
- Press `Ctrl+C` in the terminal to stop the server.
- If port `8080` is already in use, change `-Port 8080` to another port (e.g. `-Port 8090`).

### Option 3: Python Built-In HTTP Server (Windows / macOS / Linux)
From inside the extracted folder:

```bash
python3 -m http.server 8080 --bind 127.0.0.1
```

*(On Windows, use `python` or `py` instead of `python3` if needed.)*  
Then visit `http://127.0.0.1:8080/`.

### Option 4: Node.js (`serve`)
If Node.js is installed:

```bash
npx serve . -l 8080
```

Then visit `http://localhost:8080/`.

### Option 5: VS Code Live Server
1. Open the `subnet-calculator` folder in VS Code.
2. Install the **Live Server** extension (`ritwickdey.LiveServer`).
3. Right-click `index.html` and select **Open with Live Server**.

### Option 6: Docker + Nginx (Optional)
Create a `Dockerfile` in the folder if you want to containerize it:

```dockerfile
FROM nginx:alpine
COPY index.html styles.css subnet.js app.js /usr/share/nginx/html/
```

Build and run:

```bash
docker build -t subnetcraft .
docker run --rm -p 8080:80 subnetcraft
```

Then visit `http://localhost:8080/`.

---

## Troubleshooting

- **Port already in use:** Pick another port (e.g., `8090` or `3000`).
- **PowerShell execution policy blocks script:** Always include `-ExecutionPolicy Bypass` as shown in Option 2.
- **Keep files together:** `index.html` loads `styles.css`, `subnet.js`, and `app.js` using relative paths, so all four files must stay in the same folder.
