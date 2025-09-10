
class LoggingMiddleware {
    constructor() {
        this.accessToken = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJNYXBDbGFpbXMiOnsiYXVkIjoiaHR0cDovLzIwLjI0NC41Ni4xNDQvZXZhbHVhdGlvbi1zZXJ2aWNlIiwiZW1haWwiOiIyMmNzYWltbDA1OUBqc3NhdGVuLmFjLmluIiwiZXhwIjoxNzU3NDkxMjM5LCJpYXQiOjE3NTc0OTAzMzksImlzcyI6IkFmZm9yZCBNZWRpY2FsIFRlY2hub2xvZ2llcyBQcml2YXRlIExpbWl0ZWQiLCJqdGkiOiJkZWJlYWI1ZC1hMWJiLTRlMzAtYTBlMC00MDdjMzlhOTg5ZjciLCJsb2NhbGUiOiJlbi1JTiIsIm5hbWUiOiJoYXJzaCB2YXJkaGFuIHNpbmdoIiwic3ViIjoiNzQwNzNjNWItN2UzMy00MmYzLWJlODQtNzZlYmQ4MmFiN2U5In0sImVtYWlsIjoiMjJjc2FpbWwwNTlAanNzYXRlbi5hYy5pbiIsIm5hbWUiOiJoYXJzaCB2YXJkaGFuIHNpbmdoIiwicm9sbE5vIjoiMjIwMDkxMTUzMDA0NSIsImFjY2Vzc0NvZGUiOiJOV2t0QnUiLCJjbGllbnRJRCI6Ijc0MDczYzViLTdlMzMtNDJmMy1iZTg0LTc2ZWJkODJhYjdlOSIsImNsaWVudFNlY3JldCI6InhLZ2dOenRlQUdZYWpQQVAifQ.uAZLxEgeGwa0zfDQxGM_Y0AQvcq6jPiU_pHXsGYEH_E";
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