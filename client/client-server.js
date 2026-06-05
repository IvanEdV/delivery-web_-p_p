const express = require('express');
const path = require('path');

const app = express();

app.use(express.static(__dirname));
app.use(express.json());

app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'client-index.html'));
});

app.get('/dashboard.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'client-dashboard.html'));
});

app.get('/index.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'client-index.html'));
});

app.get('/client-dashboard.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'client-dashboard.html'));
});

const proxyRequest = async (req, res, method) => {
    try {
        const fetch = (await import('node-fetch')).default;
        
        const options = {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            }
        };
        
        if (method === 'POST' || method === 'PUT') {
            options.body = JSON.stringify(req.body);
        }
        
        const response = await fetch(`http://backend:3000${req.originalUrl}`, options);
        
        const responseText = await response.text();
        
        res.status(response.status);
        
        res.setHeader('Content-Type', response.headers.get('content-type') || 'application/json');
        
        res.send(responseText);
        
    } catch (error) {
        console.error('Proxy error:', error);
        res.status(500).json({ error: 'Ошибка проксирования запроса' });
    }
};

app.get('/api/*', async (req, res) => {
    await proxyRequest(req, res, 'GET');
});

app.post('/api/*', async (req, res) => {
    await proxyRequest(req, res, 'POST');
});

app.put('/api/*', async (req, res) => {
    await proxyRequest(req, res, 'PUT');
});

app.delete('/api/*', async (req, res) => {
    await proxyRequest(req, res, 'DELETE');
});

const PORT = process.env.CLIENT_PORT || 3001;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Клиентский сервер запущен на порту ${PORT}`);
    console.log(`Доступен по адресу: http://localhost:${PORT}`);
    console.log(`Страница входа: http://localhost:${PORT}/`);
    console.log(`Дашборд: http://localhost:${PORT}/dashboard.html`);
});