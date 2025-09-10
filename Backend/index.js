require("dotenv").config(); 
const express = require('express');
const cors = require('cors');
const { Log } = require('./logging-middleware');

const app = express();
const PORT = process.env.PORT || 3001;


app.use(cors());
app.use(express.json());

const urlDatabase = new Map();
const clickStats = new Map();

function isValidURL(string) {
    try {
        const url = new URL(string);
        return url.protocol === 'http:' || url.protocol === 'https:';
    } catch (_) {
        return false;
    }
}

function generateUniqueShortcode() {
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    
    if (urlDatabase.has(result)) {
        return generateUniqueShortcode();
    }
    
    return result;
}

function calculateExpiryDate(validityMinutes = 30) {
    const expiry = new Date();
    expiry.setMinutes(expiry.getMinutes() + validityMinutes);
    return expiry.toISOString();
}


app.post('/shorturls', async (req, res) => {
    await Log("backend", "info", "controller", "Received URL shortening request");
    
    try {
        const { url, validity, shortcode } = req.body;
        
        if (!url) {
            await Log("backend", "error", "handler", "URL is required but not provided");
            return res.status(400).json({ 
                error: "URL is required" 
            });
        }
       
        if (!isValidURL(url)) {
            await Log("backend", "error", "handler", "Invalid URL format provided");
            return res.status(400).json({ 
                error: "Invalid URL format" 
            });
        }
        
     
        let finalShortcode;
        if (shortcode) {
       
            if (urlDatabase.has(shortcode)) {
                await Log("backend", "error", "handler", `Custom shortcode already exists: ${shortcode}`);
                return res.status(400).json({ 
                    error: "Shortcode already exists" 
                });
            }
            finalShortcode = shortcode;
            await Log("backend", "info", "service", `Using custom shortcode: ${shortcode}`);
        } else {
            finalShortcode = generateUniqueShortcode();
            await Log("backend", "info", "service", `Generated unique shortcode: ${finalShortcode}`);
        }
     
        const validityMinutes = validity || 30;
        const expiryDate = calculateExpiryDate(validityMinutes);
      
        const urlData = {
            originalUrl: url,
            shortcode: finalShortcode,
            expiryDate: expiryDate,
            createdAt: new Date().toISOString(),
            clicks: 0
        };
        
        urlDatabase.set(finalShortcode, urlData);
        clickStats.set(finalShortcode, []);
        
        await Log("backend", "info", "db", `URL stored successfully with shortcode: ${finalShortcode}`);
        
        
        const shortLink = `${req.protocol}://${req.get('host')}/${finalShortcode}`;
        const response = {
            shortLink: shortLink,
            expiry: expiryDate
        };
        
        await Log("backend", "info", "controller", "URL shortening completed successfully");
        res.status(201).json(response);
        
    } catch (error) {
        await Log("backend", "error", "handler", `Error processing request: ${error.message}`);
        res.status(500).json({ 
            error: "Internal server error" 
        });
    }
});

app.get('/shorturls', async (req, res) => {
    await Log("backend", "info", "controller", "Fetching all shortened URLs");
    
    try {
        const allUrls = [];
        
        for (const [shortcode, data] of urlDatabase.entries()) {
            const stats = clickStats.get(shortcode) || [];
            allUrls.push({
                shortcode: shortcode,
                originalUrl: data.originalUrl,
                shortLink: `${req.protocol}://${req.get('host')}/${shortcode}`,
                createdAt: data.createdAt,
                expiryDate: data.expiryDate,
                clicks: data.clicks,
                clickDetails: stats
            });
        }
        
        await Log("backend", "info", "service", `Retrieved ${allUrls.length} URLs from database`);
        res.json(allUrls);
        
    } catch (error) {
        await Log("backend", "error", "handler", `Error fetching URLs: ${error.message}`);
        res.status(500).json({ 
            error: "Internal server error" 
        });
    }
});


app.get('/:shortcode', async (req, res) => {
    const { shortcode } = req.params;
    
    await Log("backend", "info", "controller", `Redirect request for shortcode: ${shortcode}`);
    
    try {
        const urlData = urlDatabase.get(shortcode);
        
        if (!urlData) {
            await Log("backend", "error", "handler", `Shortcode not found: ${shortcode}`);
            return res.status(404).json({ 
                error: "Short URL not found" 
            });
        }
        
        const now = new Date();
        const expiry = new Date(urlData.expiryDate);
        
        if (now > expiry) {
            await Log("backend", "error", "handler", `Expired URL accessed: ${shortcode}`);
            return res.status(410).json({ 
                error: "Short URL has expired" 
            });
        }
        
       
        const clickData = {
            timestamp: new Date().toISOString(),
            userAgent: req.get('User-Agent') || 'Unknown',
            ip: req.ip || 'Unknown',
            referrer: req.get('Referrer') || 'Direct'
        };
        
        urlData.clicks += 1;
        const stats = clickStats.get(shortcode) || [];
        stats.push(clickData);
        clickStats.set(shortcode, stats);
        
        await Log("backend", "info", "service", `URL click recorded for ${shortcode}. Total clicks: ${urlData.clicks}`);
      
        res.redirect(urlData.originalUrl);
        
    } catch (error) {
        await Log("backend", "error", "handler", `Error processing redirect: ${error.message}`);
        res.status(500).json({ 
            error: "Internal server error" 
        });
    }
});

app.get('/health', async (req, res) => {
    await Log("backend", "info", "controller", "Health check requested");
    res.json({ 
        status: 'OK', 
        timestamp: new Date().toISOString(),
        urls_count: urlDatabase.size
    });
});


app.listen(PORT, async () => {
    console.log(`URL Shortener Backend running on port ${PORT}`);
    await Log("backend", "info", "service", `URL Shortener Backend started on port ${PORT}`);
});

module.exports = app;