/* ─────────────────────────────────────────
   ONLINE LEADERBOARD CONFIG (KVDB.io)
───────────────────────────────────────── */
// Menggunakan penyimpanan online gratis KVDB agar teman-temanmu bisa saling bersaing skor secara global
const KVDB_BUCKET = "cicai_quiz_polmed_2026"; 
const KVDB_BASE_URL = `https://kvdb.io/MN86948Yn67BvE6398b7sD/`; 

/* ─────────────────────────────────────────
   QUESTION BANKS
───────────────────────────────────────── */
const MC_QUESTIONS = [
    { q: "Which sentence is grammatically correct?",
      opts: ["She go to school every day.", "She goes to school every day.", "She goed to school every day.", "She going to school every day."],
      ans: 1 },
    { q: "What does 'curious' mean?",
      opts: ["Angry", "Confused", "Inquisitive / Eager to know", "Afraid"],
      ans: 2 },
    { q: "Which word is a VERB?",
      opts: ["Beautiful", "Quickly", "Run", "Happiness"],
      ans: 2 },
    { q: "The past tense of 'write' is…",
      opts: ["writed", "wroten", "wrote", "writing"],
      ans: 2 },
    { q: "Choose the correct form: 'They ___ happy.'",
      opts: ["is", "am", "are", "be"],
      ans: 2 },
    { q: "What does 'frequently' mean?",
      opts: ["Rarely", "Often", "Sometimes", "Never"],
      ans: 1 },
    { q: "'I will call you tomorrow.' — This sentence is in…",
      opts: ["Past tense", "Present tense", "Future tense", "Perfect tense"],
      ans: 2 },
    { q: "Which is the correct plural of 'child'?",
      opts: ["childs", "childrens", "children", "child's"],
      ans: 2 },
    { q: "What is the correct response to 'How are you?'",
      opts: ["I am fine, thank you.", "I am fine, thinks.", "I fine, thank you.", "Fine, thanking you."],
      ans: 0 },
    { q: "What is the antonym of 'ancient'?",
      opts: ["Old", "Vintage", "Modern", "Historical"],
      ans: 2 },
];

const ESSAY_QUESTIONS = [
    { q: "What is the past tense of 'go'?",
      ans: ["went"], hint: "went" },
    { q: "What is the plural of 'child'?",
      ans: ["children"], hint: "children" },
    { q: "Fill in the blank: She ___ to school every day. (go)",
      ans: ["goes"], hint: "goes" },
    { q: "What is the opposite of 'happy'?",
      ans: ["sad", "unhappy"], hint: "sad / unhappy" },
    { q: "What is the past tense of 'eat'?",
      ans: ["ate"], hint: "ate" },
    { q: "Fill in: I ___ a student. (be)",
      ans: ["am"], hint: "am" },
    { q: "What tense is this sentence? 'They are playing football.'",
      ans: ["present continuous", "present progressive"], hint: "present continuous" },
    { q: "What is the past tense of 'buy'?",
      ans: ["bought"], hint: "bought" },
    { q: "What is the plural of 'mouse' (the animal)?",
      ans: ["mice"], hint: "mice" },
    { q: "Give the past participle of 'speak'.",
      ans: ["spoken"], hint: "spoken" },
];

/* ─────────────────────────────────────────
   STATE
───────────────────────────────────────── */
let currentMode   = '';
let playerName    = '';
let questions     = [];
let currentIndex  = 0;
let score         = 0;
let correctCount  = 0;
let wrongCount    = 0;
let timerInterval = null;
let timeLeft      = 0;
let answerLocked  = false;
let currentStreak = 0; // 🔥 Pencatat streak jawaban benar berturut-turut

/* ─────────────────────────────────────────
   PAGE NAVIGATION
───────────────────────────────────────── */
function showPage(id) {
    document.querySelectorAll('.page').forEach(p => p.style.display = 'none');
    const el = document.getElementById(id);
    el.style.display = 'block';
    el.style.animation = 'none';
    el.offsetHeight;
    el.style.animation = '';
}

/* ─────────────────────────────────────────
   MODE SELECTION
───────────────────────────────────────── */
function selectMode(mode) {
    currentMode = mode;
    const banner = document.getElementById('mode-banner');
    if (mode === 'mc') {
        banner.textContent = '🎯 Multiple Choice Mode';
        banner.className   = 'mode-banner';
    } else {
        banner.textContent = '✍️ Quiz (Essay) Mode';
        banner.className   = 'mode-banner essay-banner';
    }
    document.getElementById('input-name').value = '';
    document.getElementById('name-warning').style.display = 'none';
    showPage('page-nickname');
    setTimeout(() => document.getElementById('input-name').focus(), 350);
}

/* ─────────────────────────────────────────
   COUNTDOWN
───────────────────────────────────────── */
function startCountdown() {
    const nameInput = document.getElementById('input-name').value.trim();
    if (!nameInput) {
        document.getElementById('name-warning').style.display = 'block';
        return;
    }
    playerName = nameInput;
    document.getElementById('name-warning').style.display = 'none';
    showPage('page-countdown');

    let count = 3;
    document.getElementById('countdown-number').textContent = count;
    const interval = setInterval(() => {
        count--;
        if (count > 0) {
            document.getElementById('countdown-number').textContent = count;
        } else {
            clearInterval(interval);
            initQuiz();
        }
    }, 1000);
}

/* ─────────────────────────────────────────
   INIT QUIZ
───────────────────────────────────────── */
function initQuiz() {
    const pool   = currentMode === 'mc' ? MC_QUESTIONS : ESSAY_QUESTIONS;
    questions    = shuffle([...pool]).slice(0, 10);
    currentIndex = 0;
    score        = 0;
    correctCount = 0;
    wrongCount   = 0;
    currentStreak = 0; // Reset streak ke 0 setiap kali permainan baru dimulai

    if (currentMode === 'mc') {
        document.getElementById('mc-hello').textContent = `Hi, ${playerName}!`;
        showPage('page-mc');
        renderMC();
    } else {
        document.getElementById('essay-hello').textContent = `Hi, ${playerName}!`;
        showPage('page-essay');
        renderEssay();
    }
}

/* ─────────────────────────────────────────
   MULTIPLE CHOICE
───────────────────────────────────────── */
function renderMC() {
    const q     = questions[currentIndex];
    const total = questions.length;

    answerLocked = false;
    document.getElementById('btn-next-mc').style.display  = 'none';
    document.getElementById('mc-counter').textContent     = `Question ${currentIndex + 1}/${total}`;
    document.getElementById('mc-progress').style.width    = `${((currentIndex + 1) / total) * 100}%`;
    document.getElementById('mc-question').textContent    = q.q;

    q._shuffled = shuffle(q.opts.map((text, idx) => ({ text, original: idx })));
    q._shuffled.forEach((opt, i) => {
        const btn     = document.getElementById(`opt${i}`);
        btn.textContent = `${['A','B','C','D'][i]}. ${opt.text}`;
        btn.className = 'btn-option';
        btn.disabled  = false;
    });

    startTimer('mc', 20);
}

function selectAnswer(optIndex) {
    if (answerLocked) return;
    answerLocked = true;
    clearTimer();

    const q         = questions[currentIndex];
    const chosen    = q._shuffled[optIndex];
    const isCorrect = chosen.original === q.ans;

    q._shuffled.forEach((opt, i) => {
        const btn    = document.getElementById(`opt${i}`);
        btn.disabled = true;
        if (opt.original === q.ans) btn.classList.add('correct');
        else if (i === optIndex)    btn.classList.add('wrong');
    });

    if (isCorrect) { 
        score += 10; 
        correctCount++; 
        currentStreak++; // Tambah baris streak jawaban benar
        
        // Cek jika sudah mencapai 3 kali benar beruntun
        if (currentStreak === 3) {
            alert("🔥 STREAK API! 3x Benar Berturut-turut! Mantap!");
            score += 5; // Opsional: Bonus +5 poin ke score total
        }
    } else { 
        wrongCount++; 
        currentStreak = 0; // Streak hangus dan kembali ke 0 karena jawaban salah
    }

    document.getElementById('btn-next-mc').style.display = 'block';
}

function nextMC() {
    currentIndex++;
    if (currentIndex >= questions.length) showResult();
    else renderMC();
}

/* ─────────────────────────────────────────
   ESSAY
───────────────────────────────────────── */
function renderEssay() {
    const q     = questions[currentIndex];
    const total = questions.length;

    answerLocked = false;
    document.getElementById('btn-next-essay').style.display  = 'none';
    document.getElementById('essay-counter').textContent     = `Question ${currentIndex + 1}/${total}`;
    document.getElementById('essay-progress').style.width    = `${((currentIndex + 1) / total) * 100}%`;
    document.getElementById('essay-question').textContent    = q.q;

    const input    = document.getElementById('essay-answer');
    const feedback = document.getElementById('essay-feedback');
    const checkBtn = document.querySelector('.btn-check');

    input.value            = '';
    input.disabled         = false;
    feedback.style.display = 'none';
    feedback.className     = 'feedback-box';
    checkBtn.disabled      = false;

    setTimeout(() => input.focus(), 100);
    startTimer('essay', 25);
}

function submitEssay() {
    if (answerLocked) return;
    const input    = document.getElementById('essay-answer');
    const answer   = input.value.trim().toLowerCase();
    if (!answer) return;

    const q        = questions[currentIndex];
    const feedback = document.getElementById('essay-feedback');
    const checkBtn = document.querySelector('.btn-check');

    answerLocked       = true;
    clearTimer();
    input.disabled     = true;
    checkBtn.disabled  = true;

    const isCorrect = q.ans.some(a => answer === a.toLowerCase() || answer.includes(a.toLowerCase()));

    if (isCorrect) {
        feedback.className   = 'feedback-box correct';
        feedback.textContent = `✅ Correct! Answer: "${q.hint}"`;
        score += 10;
        correctCount++;
        currentStreak++; // Tambah baris streak jawaban benar
        
        // Cek jika mencapai 3 kali benar beruntun di mode essay
        if (currentStreak === 3) {
            feedback.textContent += " 🔥 STREAK API! (Bonus +5 Poin)";
            score += 5; // Opsional: Bonus +5 poin ke score total
        }
    } else {
        feedback.className   = 'feedback-box wrong';
        feedback.textContent = `❌ Incorrect. Correct answer: "${q.hint}"`;
        wrongCount++;
        currentStreak = 0; // Streak hangus dan kembali ke 0 karena salah mengisi essay
    }
    feedback.style.display = 'block';
    document.getElementById('btn-next-essay').style.display = 'block';
}

function nextEssay() {
    currentIndex++;
    if (currentIndex >= questions.length) showResult();
    else renderEssay();
}

/* ─────────────────────────────────────────
   TIMER
───────────────────────────────────────── */
function startTimer(mode, seconds) {
    clearTimer();
    timeLeft = seconds;
    const textEl = document.getElementById(`${mode}-timer-text`);
    updateTimerDisplay(textEl, timeLeft);

    timerInterval = setInterval(() => {
        timeLeft--;
        updateTimerDisplay(textEl, timeLeft);
        if (timeLeft <= 5) textEl.classList.add('timer-warning');
        else               textEl.classList.remove('timer-warning');
        if (timeLeft <= 0) { clearTimer(); timeOut(mode); }
    }, 1000);
}

function updateTimerDisplay(el, t) {
    el.textContent = `⏱ Time Left: ${t}s`;
}

function clearTimer() {
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
}

function timeOut(mode) {
    answerLocked = true;
    currentStreak = 0; // Waktu habis otomatis membakar habis streak pemain (kembali ke 0)
    
    if (mode === 'mc') {
        const q = questions[currentIndex];
        q._shuffled.forEach((opt, i) => {
            const btn = document.getElementById(`opt${i}`);
            btn.disabled = true;
            if (opt.original === q.ans) btn.classList.add('correct');
        });
        wrongCount++;
        document.getElementById('btn-next-mc').style.display = 'block';
    } else {
        const q        = questions[currentIndex];
        const input    = document.getElementById('essay-answer');
        const feedback = document.getElementById('essay-feedback');
        const checkBtn = document.querySelector('.btn-check');
        input.disabled    = true;
        checkBtn.disabled = true;
        feedback.className   = 'feedback-box wrong';
        feedback.textContent = `⏱ Time's up! Answer: "${q.hint}"`;
        feedback.style.display = 'block';
        wrongCount++;
        document.getElementById('btn-next-essay').style.display = 'block';
    }
}

/* ─────────────────────────────────────────
   RESULT + LEADERBOARD (ONLINE TOP 3 VERSI)
───────────────────────────────────────── */
function showResult() {
    clearTimer();
    const pct = score;
    let emoji, title, msg;
    if      (pct >= 100) { emoji = '🏆'; title = 'Perfect Score!';    msg = 'Outstanding! A flawless performance!'; }
    else if (pct >= 80)   { emoji = '🌟'; title = 'Excellent!';        msg = `Brilliant work, ${playerName}! Keep it up!`; }
    else if (pct >= 60)   { emoji = '👍'; title = 'Good Job!';         msg = 'Solid effort! A bit more practice and you will ace it!'; }
    else if (pct >= 40)   { emoji = '📚'; title = 'Keep Practicing!';  msg = 'Not bad! Review the material and try again!'; }
    else                  { emoji = '💪'; title = "Don't Give Up!";    msg = 'Every expert was once a beginner. Try again!'; }

    document.getElementById('result-emoji').textContent    = emoji;
    document.getElementById('result-name').textContent    = playerName;
    document.getElementById('result-score').textContent   = score;
    document.getElementById('result-message').textContent = `${title} ${msg}`;

    const badge = document.getElementById('result-mode-badge');
    if (currentMode === 'mc') {
        badge.textContent = '🎯 Multiple Choice';
        badge.className   = 'mode-tag mc-tag';
    } else {
        badge.textContent = '✍️ Quiz (Essay)';
        badge.className   = 'mode-tag essay-tag';
    }

    document.getElementById('lb-title').textContent =
        currentMode === 'mc' ? '🏆 TOP 3 Leaderboard — Multiple Choice' : '🏆 TOP 3 Leaderboard — Essay Quiz';

    showPage('page-result');

    const key = `${KVDB_BUCKET}_${currentMode}`;
    
    // Tarik data leaderboard global saat ini dari internet
    fetch(KVDB_BASE_URL + key)
        .then(response => {
            if (!response.ok) return []; 
            return response.json();
        })
        .then(entries => {
            if (!Array.isArray(entries)) entries = [];

            // Tambahkan data hasil permainan yang baru masuk
            entries.push({ name: playerName, score: score, timestamp: Date.now() });

            // Simpan daftar terbaru kembali ke server
            return fetch(KVDB_BASE_URL + key, {
                method: 'POST',
                body: JSON.stringify(entries)
            }).then(() => entries);
        })
        .then(entries => {
            // Render 3 peringkat teratas ke layar komponen HTML
            loadLeaderboard(entries);
        })
        .catch(err => {
            console.error(err);
            const container = document.getElementById('leaderboard-content');
            container.innerHTML = '<div class="lb-loading">Gagal memuat ranking online.</div>';
        });
}

function loadLeaderboard(entries) {
    const container = document.getElementById('leaderboard-content');
    
    // Mengurutkan nilai dari yang tertinggi ke terkecil
    entries.sort((a, b) => b.score - a.score || a.timestamp - b.timestamp);

    // CRITICAL ACTION: Potong data array agar hanya tersisa 3 data paling tinggi (TOP 3)
    const topThree = entries.slice(0, 3);

    if (!topThree.length) {
        container.innerHTML = '<div class="lb-loading">Belum ada skor. Jadilah yang pertama!</div>';
        return;
    }

    const medals = ['🥇 Top 1', '🥈 Top 2', '🥉 Top 3'];
    
    container.innerHTML = topThree.map((e, i) => {
        const isMe = e.name === playerName && e.score === score;
        return `<div class="lb-row ${isMe ? 'current-player' : ''}">
            <span class="lb-rank" style="font-weight: bold;">${medals[i]}</span>
            <span class="lb-name">${escapeHTML(e.name)}${isMe ? ' (you)' : ''}</span>
            <span class="lb-score" style="font-weight: bold; color: #2ecc71;">${e.score}</span>
        </div>`;
    }).join('');
}

/* ─────────────────────────────────────────
   PLAY AGAIN
───────────────────────────────────────── */
function playAgain() {
    clearTimer();
    showPage('page-welcome');
}

/* ─────────────────────────────────────────
   UTILS
───────────────────────────────────────── */
function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

function escapeHTML(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}