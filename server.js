const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

app.get('/', (req, res) => {
  res.send('광운 체육대회 룰렛 무적 서버 (Render) 가동 중입니다! 🚀');
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: { 
    origin: "*", 
    methods: ["GET", "POST"] 
  }
});

let appState = {
  status: 'WAITING',
  time: 0,
  prize: { award: '', name: '', isVisualEqual: true, probMode: '비례' }
};
let timerInterval = null;

io.on('connection', (socket) => {
  console.log('동문 접속 완료:', socket.id);
  socket.emit('sync_status', appState);

  socket.on('broadcast_settings', (settings) => { socket.broadcast.emit('settings_updated', settings); });
  socket.on('update_prize', (prize) => { appState.prize = prize; io.emit('prize_updated', prize); });
  socket.on('trigger_refresh', () => { io.emit('do_refresh'); });

  socket.on('start_timer', (seconds) => {
    clearInterval(timerInterval);
    appState.status = 'COUNTDOWN';
    appState.time = seconds;
    io.emit('sync_status', appState);

    timerInterval = setInterval(() => {
      appState.time -= 1;
      if (appState.time <= 0) {
        clearInterval(timerInterval);
        appState.status = 'ROULETTE';
        appState.time = 0;
        io.emit('sync_status', appState);
      } else {
        io.emit('timer_update', appState.time);
      }
    }, 1000);
  });

  socket.on('reset_status', () => {
    clearInterval(timerInterval);
    appState.status = 'WAITING';
    appState.time = 0;
    io.emit('sync_status', appState);
  });

  socket.on('spin_roulette', (data) => { io.emit('roulette_spun', data); });
  socket.on('close_modal', () => { io.emit('modal_closed'); });
});

server.listen(process.env.PORT || 3000, () => {
  console.log('Render 소켓 서버 가동 완료!');
});
