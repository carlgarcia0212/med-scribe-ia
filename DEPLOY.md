# Deployment Guide for Medical Scribe AI

This application is a static web app (HTML/CSS/JS), which makes it very easy to host. The API logic runs entirely in the browser (Client-Side), connecting directly to OpenAI.

## Option 1: Cloud Hosting (Recommended)

The easiest way to share this app is using a free static hosting provider.

### Vercel / Netlify
1.  Push this code to a GitHub repository.
2.  Login to [Vercel](https://vercel.com) or [Netlify](https://netlify.com).
3.  Click "New Project" and import your repository.
4.  Deploy! (No build settings needed, just deploy the root).

**Pros:**
- Free SSL (HTTPS).
- accessible from anywhere.
- No server maintenance.

## Option 2: Docker (For Private Servers)

If you have a Linux server (VPS, internal hospital server) and want to run it there.

### 1. Build the Image
Run this command in the project directory:
```bash
docker build -t medical-scribe-app .
```

### 2. Run the Container
```bash
docker run -d -p 8080:80 medical-scribe-app
```
The app will be available at `http://your-server-ip:8080`.

## Important Note on Security
Since this is a client-side app, the OpenAI API Key is stored in the user's browser (LocalStorage). 
- **Do not** hardcode your API key in the `app.js` file if you deploy this publicly. 
- Users should enter their own keys in the "Configuración" menu for maximum security.
