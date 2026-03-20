# Meet Online - Video Chat Application

A web-based video chat application similar to Omegle, built with WebRTC and Node.js.

## Features

- **Random user matching** - Connect with random people worldwide
- **P2P video/audio** - Direct peer-to-peer video and audio calls using WebRTC
- **Text chat** - Send messages during video calls
- **Skip button** - Skip to the next user
- **Media controls** - Toggle video and audio on/off
- **Responsive design** - Works on desktop and mobile devices

## Requirements

- Node.js 14+ and npm
- A modern web browser with WebRTC support (Chrome, Firefox, Edge, Safari)
- Camera and microphone permissions

## Installation & Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the server:**
   ```bash
   npm start
   ```
   
   Or for development with auto-reload:
   ```bash
   npm run dev
   ```

3. **Open in browser:**
   - Local: `http://localhost:3000`
   - Share the URL with others to chat

## Usage

1. Click **Start Chat** to enable camera/mic and enter the waiting queue
2. Wait for another user to connect
3. Once connected, you'll see the peer's video
4. Use the chat box to send text messages
5. Click **Next** to skip to another user
6. Use **Video Off**/**Mic Off** buttons to control your media
7. Click **Stop Chat** to disconnect

## How It Works

- **WebRTC**: Establishes peer-to-peer audio/video connections
- **Socket.io**: Handles signaling (offer/answer exchange) and user matching
- **Signaling Server**: Node.js/Express server matches users and exchanges SDP/ICE candidates

## Technical Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript, WebRTC API
- **Backend**: Node.js, Express.js, Socket.io
- **Signaling**: STUN servers for NAT traversal

## STUN Servers Used

- `stun:stun.l.google.com:19302` (Google)
- `stun:stun1.l.google.com:19302` (Google)

## Browser Compatibility

- ✅ Chrome/Chromium (latest)
- ✅ Firefox (latest)
- ✅ Edge (latest)
- ✅ Safari (latest, may need special permissions)

## Security Notes

- **HTTPS Required**: In production, use HTTPS for secure connections
- **Privacy**: This app doesn't store any user data or recordings
- **Consent**: Users should know they're being recorded/viewed
- **Terms of Use**: Add terms when deploying publicly

## Deployment

### Using Heroku:
```bash
heroku create your-app-name
git push heroku main
heroku open
```

### Using other platforms:
- Ensure Node.js runtime is available
- Set environment variable: `PORT` (default: 3000)
- HTTPS should be enabled

## Troubleshooting

**Camera/Mic not working:**
- Check browser permissions
- Ensure devices aren't in use by other apps

**No connection:**
- Check server logs for errors
- Ensure both users are connected to the signaling server
- Try a different network if using corporate WiFi

**Poor video quality:**
- Check internet connection bandwidth
- Reduce video resolution in code (modify constraints in app.js)

## License

MIT

## Disclaimer

This application is provided as-is for educational purposes. Users are responsible for complying with local laws and regulations regarding video communication and recording.
