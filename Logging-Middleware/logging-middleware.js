
class LoggingMiddleware {
    constructor() {
        this.accessToken = null;
        this.authConfig = {
    "email": "22csaiml059@jssaten.ac.in",
    "name": "harsh vardhan singh",
    "rollNo": "2200911530045",
    "accessCode": "NWktBu",
    "clientID": "74073c5b-7e33-42f3-be84-76ebd82ab7e9",
    "clientSecret": "xKggNzteAGYajPAP"
};
        this.baseUrl = "http://20.244.56.144/evaluation-service";
       
        this.authenticate();
    }

    async authenticate() {
        try {
            const response = await fetch(`${this.baseUrl}/auth`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(this.authConfig)
            });

            if (response.ok) {
                const data = await response.json();
                this.accessToken = data.access_token;
                console.log('Authentication successful');
                return true;
            } else {
                console.error('Authentication failed:', response.status);
                return false;
            }
        } catch (error) {
            console.error('Authentication error:', error);
            return false;
        }
    }

    async ensureAuthenticated() {
        if (!this.accessToken) {
            await this.authenticate();
        }
        return this.accessToken !== null;
    }

    async Log(stack, level, packageName, message) {
        try {
            
            const isAuthenticated = await this.ensureAuthenticated();
            if (!isAuthenticated) {
                console.error('Failed to authenticate for logging');
                return false;
            }

            const logData = {
                stack: stack.toLowerCase(),
                level: level.toLowerCase(), 
                package: packageName.toLowerCase(),
                message: message
            };

            const response = await fetch(`${this.baseUrl}/logs`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.accessToken}`
                },
                body: JSON.stringify(logData)
            });

            if (response.ok) {
                const result = await response.json();
                console.log('Log sent successfully:', result.message);
                return true;
            } else {
                console.error('Failed to send log:', response.status, await response.text());
                
                if (response.status === 401) {
                    this.accessToken = null;
                    return await this.Log(stack, level, packageName, message);
                }
                return false;
            }
        } catch (error) {
            console.error('Logging error:', error);
            return false;
        }
    }
}


const logger = new LoggingMiddleware();


const Log = (stack, level, packageName, message) => {
    return logger.Log(stack, level, packageName, message);
};


if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Log, LoggingMiddleware };
}


if (typeof window !== 'undefined') {
    window.Log = Log;
    window.LoggingMiddleware = LoggingMiddleware;
}