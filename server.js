const express = require('express');
const app = express();
const port = process.env.PORT || 8000;

// Basic routes
app.get('/', (req, res) => {
    res.send('🤖 Discord Bot is running!');
});

app.get('/health', (req, res) => {
    res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

app.get('/ping', (req, res) => {
    res.send('🏓 Pong!');
});

// Start server
app.listen(port, '0.0.0.0', () => {
    console.log(`🌐 Web server running on port ${port}`);
    
    // Frequent logging to show activity (every 5 minutes)
    setInterval(() => {
        console.log('⏰ Web server activity log - ' + new Date().toLocaleTimeString());
    }, 5 * 60 * 1000);
    
    // 15-minute keep-alive logging
    setInterval(() => {
        console.log('✅ 15-minute web server keep-alive');
    }, 15 * 60 * 1000);
});
