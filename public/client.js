const socket = io();

// --- Built-in 8-bit Retro Synth Sound Effects ---
let soundEnabled = true;
const AudioCtx = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;

function playSound(type) {
  if (!soundEnabled) return;
  try {
    if (!audioCtx) audioCtx = new AudioCtx();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    const now = audioCtx.currentTime;
    gain.gain.setValueAtTime(0.08, now);

    if (type === 'click') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(520, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.start(now);
      osc.stop(now + 0.06);
    } else if (type === 'msgOut') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.start(now);
      osc.stop(now + 0.09);
    } else if (type === 'msgIn') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(660, now + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === 'match' || type === 'levelUp') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(523, now);
      osc.frequency.setValueAtTime(659, now + 0.09);
      osc.frequency.setValueAtTime(784, now + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.start(now);
      osc.stop(now + 0.32);
    }
  } catch (e) {}
}

document.getElementById('sound-toggle').addEventListener('click', (e) => {
  soundEnabled = !soundEnabled;
  e.target.textContent = soundEnabled ? '🔊' : '🔇';
});

// --- Questionnaire Data ---
const questions = [
  {
    title: "How do you usually spend a free evening?",
    hint: "Pick one",
    multi: false,
    options: [
      { label: "♟️ Chess / Strategy", tag: "chess" },
      { label: "📚 Reading Books", tag: "books" },
      { label: "🎬 Movies & Shows", tag: "movies" },
      { label: "🎮 Gaming", tag: "gaming" }
    ]
  },
  {
    title: "What's playing in your headphones?",
    hint: "Pick one",
    multi: false,
    options: [
      { label: "🎧 Lo-Fi & Chill", tag: "lofi" },
      { label: "🎸 Indie & Retro", tag: "retro music" },
      { label: "🎤 Pop / Hip-Hop", tag: "pop & hip-hop" },
      { label: "🎙️ Podcasts", tag: "podcasts" }
    ]
  },
  {
    title: "What kind of chat are you in the mood for?",
    hint: "Pick one",
    multi: false,
    options: [
      { label: "🌌 Deep 2AM Talks", tag: "deep talks" },
      { label: "😂 Memes & Banter", tag: "memes" },
      { label: "🔥 Swapping Recs", tag: "recs" },
      { label: "☕ Chill Venting", tag: "chill chat" }
    ]
  },
  {
    title: "Pick any bonus interests:",
    hint: "Select as many as you like",
    multi: true,
    options: [
      { label: "✈️ Travel", tag: "travel" },
      { label: "💻 Tech & Coding", tag: "coding" },
      { label: "✍️ Writing & Art", tag: "writing" },
      { label: "⚽ Sports", tag: "sports" },
      { label: "🍜 Foodie", tag: "food" },
      { label: "⚡ Anime", tag: "anime" }
    ]
  }
];

let currentStep = 0;
let savedInterests = [];
const answers = questions.map(() => []);

// Vibe Level State
let msgCount = 0;
let currentVibeLevel = 1;

// DOM Elements
const setupScreen = document.getElementById('setup-screen');
const waitingScreen = document.getElementById('waiting-screen');
const chatScreen = document.getElementById('chat-screen');
const matchInfo = document.getElementById('match-info');
const syncBadge = document.getElementById('sync-badge');
const messagesDiv = document.getElementById('messages');
const typingIndicator = document.getElementById('typing-indicator');
const msgInput = document.getElementById('msg-input');
const vibeLevelText = document.getElementById('vibe-level-text');
const vibeFill = document.getElementById('vibe-fill');
const floatingLayer = document.getElementById('floating-layer');

const progressText = document.getElementById('progress-text');
const progressFill = document.getElementById('progress-fill');
const questionTitle = document.getElementById('question-title');
const questionHint = document.getElementById('question-hint');
const optionsGrid = document.getElementById('options-grid');
const backBtn = document.getElementById('back-btn');
const nextBtn = document.getElementById('next-btn');

function renderQuestion() {
  const q = questions[currentStep];
  progressText.textContent = `QUESTION ${currentStep + 1} OF ${questions.length}`;
  progressFill.style.width = `${((currentStep + 1) / questions.length) * 100}%`;

  questionTitle.textContent = q.title;
  questionHint.textContent = q.hint;
  optionsGrid.innerHTML = '';

  q.options.forEach((opt) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'option-card';
    btn.textContent = opt.label;

    if (answers[currentStep].includes(opt.tag)) {
      btn.classList.add('selected');
    }

    btn.addEventListener('click', () => {
      playSound('click');
      if (q.multi) {
        if (answers[currentStep].includes(opt.tag)) {
          answers[currentStep] = answers[currentStep].filter((t) => t !== opt.tag);
        } else {
          answers[currentStep].push(opt.tag);
        }
      } else {
        answers[currentStep] = [opt.tag];
      }
      renderQuestion();
    });

    optionsGrid.appendChild(btn);
  });

  backBtn.classList.toggle('hidden', currentStep === 0);
  nextBtn.textContent = currentStep === questions.length - 1 ? 'FIND MY TWINN →' : 'NEXT →';
}

backBtn.addEventListener('click', () => {
  playSound('click');
  if (currentStep > 0) {
    currentStep--;
    renderQuestion();
  }
});

nextBtn.addEventListener('click', () => {
  if (answers[currentStep].length === 0) {
    return alert('Pick at least one option to continue!');
  }
  playSound('click');

  if (currentStep < questions.length - 1) {
    currentStep++;
    renderQuestion();
  } else {
    savedInterests = answers.flat();
    socket.emit('find_twinn', savedInterests);
  }
});

renderQuestion();

// --- Vibe Level Tracker ---
function resetVibe() {
  msgCount = 0;
  currentVibeLevel = 1;
  vibeLevelText.textContent = 'LVL 1: STRANGERS';
  vibeFill.style.width = '5%';
}

function updateVibe() {
  msgCount++;
  const pct = Math.min(100, (msgCount / 25) * 100);
  vibeFill.style.width = `${pct}%`;

  let newLevel = 1;
  let label = 'LVL 1: STRANGERS';
  if (msgCount >= 25) { newLevel = 4; label = 'LVL 4: TELEPATHIC ⚡'; }
  else if (msgCount >= 12) { newLevel = 3; label = 'LVL 3: CERTIFIED TWINNS 🔥'; }
  else if (msgCount >= 5) { newLevel = 2; label = 'LVL 2: SAME WAVELENGTH ✨'; }

  if (newLevel > currentVibeLevel) {
    currentVibeLevel = newLevel;
    vibeLevelText.textContent = label;
    playSound('levelUp');
    appendMessage(`★ LEVEL UP! YOU REACHED ${label} ★`, 'system');
  }
}

// --- Floating Reactions ---
function spawnReaction(emoji) {
  const span = document.createElement('span');
  span.className = 'float-emoji';
  span.textContent = emoji;
  span.style.left = `${15 + Math.random() * 70}%`;
  floatingLayer.appendChild(span);
  setTimeout(() => span.remove(), 1400);
}

document.querySelectorAll('.react-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    playSound('click');
    socket.emit('send_reaction', btn.dataset.emoji);
  });
});

document.getElementById('icebreaker-btn').addEventListener('click', () => {
  playSound('click');
  socket.emit('send_icebreaker');
});

// --- Instant Next & Edit Quiz ---
document.getElementById('instant-next-btn').addEventListener('click', () => {
  playSound('click');
  socket.emit('find_twinn', savedInterests);
});

document.getElementById('edit-quiz-btn').addEventListener('click', () => location.reload());
document.getElementById('cancel-wait-btn').addEventListener('click', () => location.reload());

// --- Typing Indicator ---
let typingTimeout;
msgInput.addEventListener('input', () => {
  socket.emit('typing');
  clearTimeout(typingTimeout);
  typingTimeout = setTimeout(() => socket.emit('stop_typing'), 900);
});

// --- Socket Events ---
socket.on('online_count', (count) => {
  document.getElementById('online-count').textContent = count;
});

socket.on('waiting', () => {
  setupScreen.classList.add('hidden');
  chatScreen.classList.add('hidden');
  waitingScreen.classList.remove('hidden');
});

socket.on('matched', ({ sharedInterests, compatibility }) => {
  playSound('match');
  waitingScreen.classList.add('hidden');
  setupScreen.classList.add('hidden');
  chatScreen.classList.remove('hidden');

  messagesDiv.innerHTML = '';
  typingIndicator.classList.add('hidden');
  resetVibe();

  syncBadge.textContent = `${compatibility}% SYNC`;
  matchInfo.textContent = `SHARED: ${sharedInterests.join(', ').toUpperCase()}`;
  appendMessage('Connected with your Twinn! Hit 🎲 Icebreaker if you need a starter.', 'system');
});

document.getElementById('chat-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const msg = msgInput.value.trim();
  if (!msg) return;

  playSound('msgOut');
  appendMessage(msg, 'you');
  updateVibe();
  socket.emit('send_message', msg);
  socket.emit('stop_typing');
  msgInput.value = '';
});

socket.on('receive_message', (msg) => {
  playSound('msgIn');
  typingIndicator.classList.add('hidden');
  appendMessage(msg, 'twinn');
  updateVibe();
});

socket.on('partner_typing', () => typingIndicator.classList.remove('hidden'));
socket.on('partner_stop_typing', () => typingIndicator.classList.add('hidden'));

socket.on('icebreaker', (prompt) => {
  playSound('match');
  appendMessage(`🎲 ICEBREAKER: ${prompt}`, 'icebreaker');
});

socket.on('receive_reaction', (emoji) => spawnReaction(emoji));

socket.on('partner_left', () => {
  typingIndicator.classList.add('hidden');
  appendMessage('Your Twinn tuned out. Hit ⚡ NEXT for an instant rematch!', 'system');
});

function appendMessage(text, type) {
  const div = document.createElement('div');
  div.className = `msg ${type}`;
  div.textContent = text;
  messagesDiv.appendChild(div);
  messagesDiv.scrollTop = messagesDiv.scrollHeight;
}