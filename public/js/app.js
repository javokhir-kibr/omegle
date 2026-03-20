const socket = io();

let localStream = null;
let remoteStream = null;
let peerConnection = null;
let currentPeerId = null;
let isVideoEnabled = false;
let isAudioEnabled = false;

const configuration = {
  iceServers: [
    { urls: ['stun:stun.l.google.com:19302'] },
    { urls: ['stun:stun1.l.google.com:19302'] }
  ]
};

// DOM elements
const localVideo = document.getElementById('localVideo');
const remoteVideo = document.getElementById('remoteVideo');
const status = document.getElementById('status');
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const nextBtn = document.getElementById('nextBtn');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const messagesDiv = document.getElementById('messages');
const toggleVideoBtn = document.getElementById('toggleVideoBtn');
const toggleAudioBtn = document.getElementById('toggleAudioBtn');

// Initialize WebRTC connection
async function initializeConnection() {
  try {
    // Get local stream
    localStream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: true
    });

    localVideo.srcObject = localStream;
    isVideoEnabled = true;
    isAudioEnabled = true;

    // Update button states
    toggleVideoBtn.textContent = '📹 Video On';
    toggleAudioBtn.textContent = '🎤 Mic On';

    // Request connection
    socket.emit('ready-to-connect');
    updateStatus('Waiting for another user...', 'waiting');
  } catch (err) {
    console.error('Error accessing media devices:', err);
    updateStatus('Camera/Mic access denied', 'error');
  }
}

// Create peer connection
function createPeerConnection() {
  peerConnection = new RTCPeerConnection(configuration);

  // Add local stream tracks
  localStream.getTracks().forEach(track => {
    peerConnection.addTrack(track, localStream);
  });

  // Handle remote stream
  peerConnection.ontrack = (event) => {
    remoteStream = event.streams[0];
    remoteVideo.srcObject = remoteStream;
  };

  // Handle ICE candidates
  peerConnection.onicecandidate = (event) => {
    if (event.candidate) {
      socket.emit('ice-candidate', { candidate: event.candidate });
    }
  };

  // Handle connection state changes
  peerConnection.onconnectionstatechange = () => {
    if (peerConnection.connectionState === 'connected') {
      updateStatus('Connected', 'connected');
      nextBtn.disabled = false;
      messageInput.disabled = false;
      sendBtn.disabled = false;
    } else if (peerConnection.connectionState === 'disconnected' || 
               peerConnection.connectionState === 'failed') {
      updateStatus('Connection lost', 'error');
      cleanup();
    }
  };
}

// Create and send offer
async function sendOffer() {
  try {
    createPeerConnection();
    const offer = await peerConnection.createOffer();
    await peerConnection.setLocalDescription(offer);
    socket.emit('offer', { offer });
  } catch (err) {
    console.error('Error creating offer:', err);
  }
}

// Handle incoming offer
async function handleOffer(offer) {
  try {
    if (!peerConnection) {
      createPeerConnection();
    }
    await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await peerConnection.createAnswer();
    await peerConnection.setLocalDescription(answer);
    socket.emit('answer', { answer });
  } catch (err) {
    console.error('Error handling offer:', err);
  }
}

// Handle incoming answer
async function handleAnswer(answer) {
  try {
    await peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
  } catch (err) {
    console.error('Error handling answer:', err);
  }
}

// Handle incoming ICE candidate
async function handleIceCandidate(candidate) {
  try {
    await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
  } catch (err) {
    console.error('Error adding ICE candidate:', err);
  }
}

// Socket events
socket.on('waiting', () => {
  updateStatus('Waiting for another user...', 'waiting');
});

socket.on('user-found', (data) => {
  currentPeerId = data.peerId;
  updateStatus('User found! Connecting...', 'waiting');
  sendOffer();
});

socket.on('offer', (data) => {
  currentPeerId = data.from;
  handleOffer(data.offer);
});

socket.on('answer', (data) => {
  handleAnswer(data.answer);
});

socket.on('ice-candidate', (data) => {
  handleIceCandidate(data.candidate);
});

socket.on('user-skipped', () => {
  updateStatus('User skipped. Finding new user...', 'waiting');
  cleanup();
  socket.emit('ready-to-connect');
});

socket.on('user-disconnected', () => {
  updateStatus('User disconnected', 'error');
  cleanup();
});

socket.on('connection-reset', () => {
  updateStatus('Ready to connect', 'waiting');
  cleanup();
});

socket.on('message', (data) => {
  addMessage(data.text, 'remote');
});

// UI Event handlers
startBtn.addEventListener('click', async () => {
  startBtn.disabled = true;
  stopBtn.disabled = false;
  toggleVideoBtn.disabled = false;
  toggleAudioBtn.disabled = false;
  await initializeConnection();
});

stopBtn.addEventListener('click', () => {
  cleanup();
  startBtn.disabled = false;
  stopBtn.disabled = true;
  nextBtn.disabled = true;
  messageInput.disabled = true;
  sendBtn.disabled = true;
  toggleVideoBtn.disabled = true;
  toggleAudioBtn.disabled = true;
  updateStatus('Disconnected', 'error');
});

nextBtn.addEventListener('click', () => {
  socket.emit('skip');
});

sendBtn.addEventListener('click', () => {
  const text = messageInput.value.trim();
  if (text) {
    socket.emit('message', { text });
    addMessage(text, 'local');
    messageInput.value = '';
  }
});

messageInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    sendBtn.click();
  }
});

toggleVideoBtn.addEventListener('click', () => {
  if (localStream) {
    const videoTrack = localStream.getVideoTracks()[0];
    if (videoTrack) {
      videoTrack.enabled = !videoTrack.enabled;
      isVideoEnabled = videoTrack.enabled;
      toggleVideoBtn.textContent = isVideoEnabled ? '📹 Video On' : '📹 Video Off';
    }
  }
});

toggleAudioBtn.addEventListener('click', () => {
  if (localStream) {
    const audioTrack = localStream.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
      isAudioEnabled = audioTrack.enabled;
      toggleAudioBtn.textContent = isAudioEnabled ? '🎤 Mic On' : '🎤 Mic Off';
    }
  }
});

// Helper functions
function updateStatus(message, type) {
  status.textContent = message;
  status.className = `status ${type || ''}`;
}

function cleanup() {
  if (peerConnection) {
    peerConnection.close();
    peerConnection = null;
  }
  remoteVideo.srcObject = null;
  remoteStream = null;
  currentPeerId = null;
  nextBtn.disabled = true;
  messageInput.disabled = true;
  sendBtn.disabled = true;
  messagesDiv.innerHTML = '';
}

function addMessage(text, sender) {
  const messageEl = document.createElement('div');
  messageEl.className = `message ${sender}`;
  messageEl.textContent = text;
  messagesDiv.appendChild(messageEl);
  messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

// Initial state
updateStatus('Click Start Chat to begin', '');
