const http = require('http');
const fs = require('fs');
const path = require('path');

const HOST = '127.0.0.1';
const MEMOS_API = 'https://memos.ficor.net/api/v1/memos';

const server = http.createServer((req, res) => {
    const requestUrl = new URL(req.url, `http://${req.headers.host || HOST}`);
    if (requestUrl.pathname === '/api/memos') {
        proxyMemos(requestUrl, res);
        return;
    }

    let filePath = '.' + requestUrl.pathname;
    if (filePath === './') {
        filePath = './index.html';
    }

    const extname = String(path.extname(filePath)).toLowerCase();
    const mimeTypes = {
        '.html': 'text/html',
        '.js': 'text/javascript',
        '.css': 'text/css',
        '.json': 'application/json',
        '.png': 'image/png',
        '.jpg': 'image/jpg',
        '.gif': 'image/gif',
        '.svg': 'image/svg+xml',
        '.ico': 'image/x-icon'
    };

    const contentType = mimeTypes[extname] || 'application/octet-stream';

    fs.readFile(filePath, (error, content) => {
        if (error) {
            if(error.code == 'ENOENT'){
                res.writeHead(404, { 'Content-Type': 'text/html' });
                res.end('<h1>404 Not Found</h1>', 'utf-8');
            } else {
                res.writeHead(500);
                res.end('Server Error: ' + error.code);
            }
        } else {
            res.writeHead(200, { 'Content-Type': contentType });
            res.end(content, 'utf-8');
        }
    });
});

async function proxyMemos(requestUrl, res) {
    const pageSize = requestUrl.searchParams.get('pageSize') || '2';
    const pageToken = requestUrl.searchParams.get('pageToken') || '';
    const upstream = new URL(MEMOS_API);
    upstream.searchParams.set('pageSize', pageSize);
    if (pageToken) upstream.searchParams.set('pageToken', pageToken);

    try {
        const response = await fetch(upstream);
        const body = await response.text();
        res.writeHead(response.ok ? 200 : response.status, {
            'Content-Type': response.headers.get('content-type') || 'application/json',
            'Cache-Control': 'no-store'
        });
        res.end(body);
    } catch (error) {
        res.writeHead(502, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Failed to load memos.' }));
    }
}

function startServer(port) {
    server.listen(port, HOST, () => {
        console.log('Server running at http://' + HOST + ':' + port + '/');
    }).on('error', (err) => {
        if (err.code === 'EADDRINUSE') {
            startServer(port + 1);
        } else {
            throw err;
        }
    });
}

startServer(8000);
