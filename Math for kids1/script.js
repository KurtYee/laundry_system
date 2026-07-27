// Web Audio Synthesizer
const AudioContext = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;
let soundEnabled = true;

function initAudio() {
  if (!audioCtx) audioCtx = new AudioContext();
}

function playSound(type) {
  if (!soundEnabled || !audioCtx) return;

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.connect(gain);
  gain.connect(audioCtx.destination);

  const now = audioCtx.currentTime;

  if (type === 'correct') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(523.25, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.25);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
    osc.start(now);
    osc.stop(now + 0.25);
  } else if (type === 'wrong') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.3);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
    osc.start(now);
    osc.stop(now + 0.3);
  } else if (type === 'click') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, now);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
    osc.start(now);
    osc.stop(now + 0.05);
  }
}

// App State
let selectedOp = '+';
let currentOp = '+';
let correctAnswer = null;
let score = 0;
let streak = 0;
let isCheckingState = false;

// Timer Variables
let timerEnabled = true;
let timerInterval = null;
const TIME_LIMIT = 20;
let timeLeft = TIME_LIMIT;

// DOM Elements
const chipBtns = document.querySelectorAll('.chip-btn');
const problemDisplay = document.getElementById('problemDisplay');
const answerInput = document.getElementById('answerInput');
const btnAction = document.getElementById('btnAction');
const feedback = document.getElementById('feedback');
const scoreDisplay = document.getElementById('score');
const streakDisplay = document.getElementById('streak');
const soundToggle = document.getElementById('soundToggle');
const timerToggle = document.getElementById('timerToggle');
const timerContainer = document.getElementById('timerContainer');
const timerBar = document.getElementById('timerBar');
const gameCard = document.getElementById('gameCard');

// Header Controls Event Handlers
soundToggle.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  soundToggle.classList.toggle('active', soundEnabled);
  soundToggle.textContent = soundEnabled ? '🔊 Sound' : '🔇 Muted';
});

timerToggle.addEventListener('click', () => {
  timerEnabled = !timerEnabled;
  timerToggle.classList.toggle('active', timerEnabled);
  timerToggle.textContent = timerEnabled ? '⏱️ 20s' : '⏱️ OFF';
  timerContainer.style.display = timerEnabled ? 'block' : 'none';
  if (!timerEnabled) stopTimer();
  else if (isCheckingState && !timerInterval) startTimer();
});

// Operator Chip Handlers
chipBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    initAudio();
    playSound('click');
    chipBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedOp = btn.dataset.op;
    generateProblem();
  });
});

function getSymbol(op) {
  switch (op) {
    case '+': return '+';
    case '-': return '-';
    case '*': return '×';
    case '/': return '÷';
  }
}

// Timer Logic
function startTimer(resetTime = true) {
  if (resetTime) {
    stopTimer();
    timeLeft = TIME_LIMIT;
  }
  if (!timerEnabled) return;

  updateTimerUI();

  if (!timerInterval) {
    timerInterval = setInterval(() => {
      timeLeft -= 0.1;
      updateTimerUI();

      if (timeLeft <= 0) {
        stopTimer();
        handleTimeout();
      }
    }, 100);
  }
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function updateTimerUI() {
  const percentage = Math.max(0, (timeLeft / TIME_LIMIT) * 100);
  timerBar.style.width = `${percentage}%`;

  if (percentage < 30) {
    timerBar.className = 'timer-bar danger';
  } else if (percentage < 60) {
    timerBar.className = 'timer-bar warning';
  } else {
    timerBar.className = 'timer-bar';
  }
}

function handleTimeout() {
  playSound('wrong');
  streak = 0;
  streakDisplay.textContent = `🔥 0`;
  showFeedback(`⏰ TIME'S UP! Answer was ${correctAnswer}`, 'wrong');
  answerInput.disabled = true;
  setButtonMode(false);
}

// Problem Generator
function generateProblem() {
  initAudio();
  const ops = ['+', '-', '*', '/'];
  currentOp = selectedOp === 'random' 
    ? ops[Math.floor(Math.random() * ops.length)] 
    : selectedOp;

  let num1, num2;

  switch (currentOp) {
    case '+':
      num1 = Math.floor(Math.random() * 11);
      num2 = Math.floor(Math.random() * 11);
      correctAnswer = num1 + num2;
      break;

    case '-':
      num1 = Math.floor(Math.random() * 11);
      num2 = Math.floor(Math.random() * 11);
      if (num1 < num2) [num1, num2] = [num2, num1];
      correctAnswer = num1 - num2;
      break;

    case '*':
      num1 = Math.floor(Math.random() * 11);
      num2 = Math.floor(Math.random() * 11);
      correctAnswer = num1 * num2;
      break;

    case '/':
      num2 = Math.floor(Math.random() * 10) + 1;
      let quotient = Math.floor(Math.random() * 11);
      num1 = quotient * num2;
      correctAnswer = quotient;
      break;
  }

  problemDisplay.textContent = `${num1} ${getSymbol(currentOp)} ${num2}`;
  answerInput.value = '';
  answerInput.disabled = false;
  answerInput.focus();
  
  feedback.className = 'feedback-banner';
  feedback.textContent = '';

  setButtonMode(true);
  startTimer(true);
}

function setButtonMode(isCheck) {
  isCheckingState = isCheck;
  if (isCheck) {
    btnAction.textContent = 'CHECK ANSWER';
    btnAction.className = 'btn-action btn-check';
  } else {
    btnAction.textContent = 'NEXT PROBLEM';
    btnAction.className = 'btn-action btn-gen';
  }
}

// Validate Answer
function checkAnswer() {
  initAudio();
  const userVal = parseInt(answerInput.value, 10);

  if (isNaN(userVal)) {
    showFeedback('Type an answer first!', 'wrong');
    playSound('wrong');
    return;
  }

  if (userVal === correctAnswer) {
    stopTimer();
    playSound('correct');
    
    const timeBonus = timerEnabled ? Math.ceil(timeLeft) : 0;
    const ptsGained = 10 + (streak * 2) + timeBonus;
    score += ptsGained;
    streak += 1;
    
    scoreDisplay.textContent = score;
    streakDisplay.textContent = `🔥 ${streak}`;
    
    showFeedback(`BRILLIANT! +${ptsGained} XP`, 'correct');
    spawnParticles();

    answerInput.disabled = true;
    setButtonMode(false);
  } else {
    playSound('wrong');
    streak = 0;
    streakDisplay.textContent = `🔥 0`;
    showFeedback('NOT QUITE, TRY AGAIN!', 'wrong');
    answerInput.focus();
    answerInput.select();
  }
}

function showFeedback(msg, type) {
  feedback.textContent = msg;
  feedback.className = `feedback-banner show ${type}`;
}

function spawnParticles() {
  const colors = ['#ec4899', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b'];
  for (let i = 0; i < 16; i++) {
    const particle = document.createElement('div');
    particle.className = 'particle';
    
    const size = Math.random() * 8 + 6;
    particle.style.width = `${size}px`;
    particle.style.height = `${size}px`;
    particle.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.random() * 80 + 40;
    particle.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
    particle.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
    
    particle.style.left = '50%';
    particle.style.top = '50%';
    
    gameCard.appendChild(particle);
    setTimeout(() => particle.remove(), 800);
  }
}

// Action button & Keypress handlers
btnAction.addEventListener('click', () => {
  if (isCheckingState) {
    checkAnswer();
  } else {
    generateProblem();
  }
});

answerInput.addEventListener('keyup', (e) => {
  if (e.key === 'Enter') {
    if (isCheckingState) {
      checkAnswer();
    } else {
      generateProblem();
    }
  }
});

// Start initial question
generateProblem();