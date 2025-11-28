const http = require('http');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const PORT = 3000;

const server = http.createServer((req, res) => {
    // Decode URL to handle spaces and special characters
    let requestUrl = decodeURI(req.url);
    let filePath = '.' + requestUrl;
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
    };

    const contentType = mimeTypes[extname] || 'application/octet-stream';

    // Special handling for index.html to simulate Jekyll templating
    if (path.basename(filePath) === 'index.html') {
        fs.readFile(filePath, 'utf8', (err, content) => {
            if (err) {
                if(err.code == 'ENOENT') {
                    res.writeHead(404);
                    res.end('File not found');
                } else {
                    res.writeHead(500);
                    res.end('Server error: '+err.code);
                }
                return;
            }

            fs.readdir('.', (err, files) => {
                if (err) {
                    res.writeHead(500);
                    res.end('Error listing files');
                    return;
                }

                const htmlFiles = files.filter(file => 
                    path.extname(file).toLowerCase() === '.html' && 
                    file !== 'index.html'
                );

                const listItems = htmlFiles.map(file => `
                <li>
                    <a href="/${file}" target="content-frame" onclick="setActive(this)">${file}</a>
                </li>`).join('\n');
                
                // Replace content inside <ul id="menuList">...</ul>
                const listStartMarker = '<ul class="menu-list" id="menuList">';
                const listEndMarker = '</ul>';
                
                const startIndex = content.indexOf(listStartMarker);
                const endIndex = content.indexOf(listEndMarker, startIndex);
                
                if (startIndex !== -1 && endIndex !== -1) {
                        const before = content.substring(0, startIndex + listStartMarker.length);
                        const after = content.substring(endIndex);
                        const newContent = before + '\n' + listItems + '\n' + after;
                        
                        res.writeHead(200, { 'Content-Type': contentType });
                        res.end(newContent, 'utf-8');
                } else {
                    res.writeHead(200, { 'Content-Type': contentType });
                    res.end(content, 'utf-8');
                }
            });
        });
    } else {
        // Serve other files as static content
        fs.readFile(filePath, (err, content) => {
            if (err) {
                if(err.code == 'ENOENT') {
                    res.writeHead(404);
                    res.end('File not found');
                } else {
                    res.writeHead(500);
                    res.end('Server error: '+err.code);
                }
            } else {
                res.writeHead(200, { 'Content-Type': contentType });
                res.end(content, 'utf-8');
            }
        });
    }
});

server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}/`);
    console.log('Press Ctrl+C to stop');
    
    // Auto-open browser
    const start = (process.platform == 'darwin'? 'open': process.platform == 'win32'? 'start': 'xdg-open');
    exec(start + ' http://localhost:' + PORT);
});

