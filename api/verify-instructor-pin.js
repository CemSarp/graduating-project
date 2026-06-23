const crypto = require('node:crypto');

function sendJson(res, statusCode, payload) {
    res.statusCode = statusCode;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.end(JSON.stringify(payload));
}

function readBody(req) {
    return new Promise((resolve, reject) => {
        let body = '';
        req.on('data', (chunk) => {
            body += chunk;
            if (body.length > 1024) {
                reject(new Error('Request body too large'));
                req.destroy();
            }
        });
        req.on('end', () => resolve(body));
        req.on('error', reject);
    });
}

function safeEqual(a, b) {
    if (a === undefined || a === null || b === undefined || b === null) {
        return false;
    }
    const left = Buffer.from(String(a), 'utf8');
    const right = Buffer.from(String(b), 'utf8');

    if (left.length !== right.length) {
        return false;
    }

    return crypto.timingSafeEqual(left, right);
}

module.exports = async function handler(req, res) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return sendJson(res, 405, { error: 'Method not allowed' });
    }

    if (!process.env.ADMIN_PIN) {
        return sendJson(res, 500, { error: 'Admin PIN is not configured' });
    }

    try {
        let payload;
        if (req.body !== undefined) {
            payload = req.body;
        } else {
            const rawBody = await readBody(req);
            payload = rawBody ? JSON.parse(rawBody) : {};
        }
        const isValid = safeEqual(payload.pin, process.env.ADMIN_PIN);

        return sendJson(res, 200, { valid: isValid });
    } catch (error) {
        return sendJson(res, 400, { error: 'Invalid request body' });
    }
};
