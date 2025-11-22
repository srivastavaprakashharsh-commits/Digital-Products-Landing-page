# Static Site Clone

Purpose: Minimal workspace to create a static snapshot of https://buydigitalcreatives.com/ for local inspection and testing.

Quick start (Windows PowerShell):

```powershell
# install dependencies
npm install

# fetch the site into ./public
npm run fetch

# serve the public folder locally
npm start

# open in browser
start http://localhost:3000/
```

Notes:
- This tool attempts to download HTML, images, CSS and JS referenced from the target page. Dynamic server-side or client-side functionality may not work in the snapshot.
- Ensure you have permission to clone or mirror the target site. Respect copyright and robots.txt.
