// เอาไปแจกต่อให้เครดิตด้วย | Deobf by 4levy ใครเปลี่ยนขอให้ไม่เจอดี
// revere engineer

const { Client, Options } = require("discord.js-selfbot-v13");
require("colors");
const { secretbox } = require('tweetnacl');

// Track working tokens
const workingTokens = new Set();
const maxRetryAttempts = 3;

// Add frequent logging to show activity (every 5 minutes)
setInterval(() => {
    console.log('❤️  Bot heartbeat - ' + new Date().toLocaleTimeString());
    console.log(`✅ ${workingTokens.size} tokens active`);
}, 5 * 60 * 1000); // Every 5 minutes

// Add 15-minute keep-alive
setInterval(() => {
    console.log('⏰ 15-minute keep-alive - Bot is running'.green);
}, 15 * 60 * 1000); // 15 minutes

class ModClient extends Client {
    constructor(token, config, info) {
        super({
            partials: [],
            makeCache: Options.cacheWithLimits({ MessageManager: 0 })
        });
        this.TOKEN = token;
        this.config = config;
        this.info = info;
        this.intervals = new Set();
        this.isConnected = false;
        this.retryCount = 0;
        this.voiceConnection = null;
    }

    maskToken(token) {
        const parts = token.split('.');
        if (parts.length < 2) return token;
        const maskedPart = '#'.repeat(10);
        return `${parts[0]}.${maskedPart}`;
    }

    startInterval(callback, interval) {
        const intervalId = setInterval(callback, interval);
        this.intervals.add(intervalId);
        return intervalId;
    }

    stopAllIntervals() {
        this.intervals.forEach(clearInterval);
        this.intervals.clear();
    }

    async connectToVoice() {
        try {
            const { channelId, selfMute, selfDeaf, stream } = this.config;
            const connectionOptions = { selfMute, selfDeaf, selfVideo: false };
            
            console.log(`[→] Connecting to voice channel ${channelId}...`.yellow);
            
            this.voiceConnection = await this.voice.joinChannel(channelId, connectionOptions);
            this.isConnected = true;
            
            if (stream && this.voiceConnection && typeof this.voiceConnection.createStreamConnection === 'function') {
                await this.voiceConnection.createStreamConnection().catch(() => {});
            }

            workingTokens.add(this.TOKEN);
            console.log(`[✓] Successfully connected to voice channel ${channelId}`.green);

            // Listen for disconnection events
            this.voiceConnection.on('disconnect', () => {
                console.log(`[!] Disconnected from voice channel`.red);
                this.isConnected = false;
                this.reconnectToVoice(); // Auto-reconnect
            });

            this.voiceConnection.on('error', (error) => {
                console.log(`[!] Voice error: ${error.message}`.red);
                this.isConnected = false;
                this.reconnectToVoice(); // Auto-reconnect
            });

            return this.voiceConnection;

        } catch (error) {
            console.error(`[!] Failed to connect to voice: ${error.message}`.red);
            this.isConnected = false;
            throw error;
        }
    }

    async reconnectToVoice() {
        if (this.isConnected) return; // Already connected
        
        console.log(`[🔄] Attempting to reconnect...`.yellow);
        
        try {
            await this.connectToVoice();
            console.log(`[✓] Reconnection successful`.green);
        } catch (error) {
            console.log(`[!] Reconnection failed: ${error.message}`.red);
            
            // Retry after 30 seconds
            setTimeout(() => {
                this.reconnectToVoice();
            }, 30000);
        }
    }

    async start() {
        // Skip if this token is already working
        if (workingTokens.has(this.TOKEN)) {
            console.log(`[⏩] Skipping ${this.maskToken(this.TOKEN)} - already working`);
            return { success: true, skipped: true };
        }

        // Stop retrying if too many attempts
        if (this.retryCount >= maxRetryAttempts) {
            console.log(`[⏹️] Stopping retries for ${this.maskToken(this.TOKEN)} - too many failures`);
            return { success: false, stopped: true };
        }

        try {
            console.log(`[*] Attempting to login with token: ${this.maskToken(this.TOKEN)}`.yellow);
            await this.login(this.TOKEN);
            const { channelId } = this.config;

            if (!channelId) {
                throw new Error("Channel ID not provided in config");
            }

            const { tag } = this.user;
            console.log(`[✓] Logged in as ${tag}`.green);

            // Connect to voice and set up auto-reconnect
            await this.connectToVoice();
            console.log(`[✓] ${tag} is connected and running`.green);

            // Monitor connection status every minute
            setInterval(() => {
                if (!this.isConnected) {
                    console.log(`[👀] ${tag} is disconnected, attempting reconnect...`.yellow);
                    this.reconnectToVoice();
                }
            }, 60000);

            return { success: true, tag };

        } catch (error) {
            this.retryCount++;
            const errorMessage = error.message.toUpperCase().replace(/\./g, '');
            console.log(`[-] Attempt ${this.retryCount}/${maxRetryAttempts} failed: ${errorMessage}`.red);
            
            if (this.retryCount < maxRetryAttempts) {
                console.log(`[⏰] Retrying in 30 seconds...`.yellow);
                await new Promise(resolve => setTimeout(resolve, 30000));
                return this.start();
            } else {
                console.log(`[⏹️] Stopping retries for this token`.red);
                return { success: false, error: errorMessage };
            }
        }
    }
}

const wait = seconds => new Promise(resolve => setTimeout(resolve, 1000 * seconds));

(async () => {
    // Prevent the process from exiting
    process.on('uncaughtException', (error) => {
        console.log(`[!] Uncaught exception: ${error.message}`.yellow);
    });

    process.on('unhandledRejection', (reason) => {
        console.log(`[!] Unhandled rejection: ${reason}`.yellow);
    });

    const modInfo = {
        name: "ONLINE VC",
        version: "1.0.3",
        update: "09:23 8/8/2024",
        limitToken: 5
    };

    try {
        const users = require("./setup/starter");
        const connectedClients = new Map();

        await wait(3);
        console.clear();
        console.log(`[+] ${modInfo.name} : ${modInfo.version} - ${modInfo.update}`.blue);
        console.log(`[+] Loading ${users.length} tokens...`.blue);
        
        // Start all clients
        for (const user of users) {
            try {
                const client = new ModClient(user.tk, user.config, modInfo);
                const result = await client.start();
                
                if (result.success && !result.skipped) {
                    connectedClients.set(client.user.id, client);
                }
                
                console.log(`[📊] Progress: ${connectedClients.size}/${users.length} working`);
                await wait(2); // Small delay between starting clients
                
            } catch (error) {
                console.log(`[!] Error starting client: ${error.message}`.yellow);
            }
        }

        console.log(`[✅] Final: ${connectedClients.size}/${users.length} bots connected successfully`.magenta);

        // Keep the process running forever with frequent logging
        console.log('[🌙] Bot is running in background with frequent activity logs');
        
        // Additional frequent logging to prevent sleep
        setInterval(() => {
            console.log('📊 Active connection check - ' + new Date().toLocaleTimeString());
        }, 3 * 60 * 1000); // Every 3 minutes

        await new Promise(() => {}); // Keep process alive forever

    } catch (error) {
        console.log(`[!] Startup error: ${error.message}`.red);
        console.log(`[⏰] Koyeb will restart this instance automatically`.yellow);
        await new Promise(() => {}); // Keep process alive
    }
})();
