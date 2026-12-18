/* app.js — Sakinah chat UI. Vanilla JS, no framework, no build step. */

'use strict';

const STARTERS = [
  "I've been feeling really anxious lately",
  "I'm struggling with patience right now",
  "I feel like I've lost hope",
  "I feel so much guilt and need forgiveness",
];

const FOLLOWUPS = {
  patience:    ["Tell me more about patience", "A dua for difficult times", "I'm also feeling anxious"],
  gratitude:   ["How can I be more grateful?", "I'm going through a hard time", "A dua for thankfulness"],
  hope:        ["I still feel hopeless", "What about patience?", "I need forgiveness too"],
  loss:        ["I'm struggling with grief", "A dua for the deceased", "Help me find patience"],
  forgiveness: ["How do I repent sincerely?", "I keep repeating the same sin", "I also feel hopeless"],
  anxiety:     ["I can't stop worrying", "Help me find peace", "A dua for anxiety"],
};

/* ---- Audio recitation ---- */
const RECITER = 'Alafasy_128kbps';
let currentAudio = null;
let currentPlayBtn = null;

function getAudioUrls(reference) {
  const match = reference.match(/(\d+):(\d+)(?:-(\d+))?/);
  if (!match) return [];
  const surah = match[1].padStart(3, '0');
  const startAyah = parseInt(match[2], 10);
  const endAyah = match[3] ? parseInt(match[3], 10) : startAyah;
  const urls = [];
  for (let a = startAyah; a <= endAyah; a++) {
    urls.push(`https://everyayah.com/data/${RECITER}/${surah}${String(a).padStart(3, '0')}.mp3`);
  }
  return urls;
}

function playRecitation(urls, btn) {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio = null;
    if (currentPlayBtn) {
      currentPlayBtn.textContent = 'Play recitation';
      currentPlayBtn.classList.remove('verse-card__play--playing');
    }
    if (currentPlayBtn === btn) {
      currentPlayBtn = null;
      return;
    }
  }

  currentPlayBtn = btn;
  btn.textContent = 'Loading...';
  let index = 0;

  function playNext() {
    if (index >= urls.length) {
      btn.textContent = 'Play recitation';
      btn.classList.remove('verse-card__play--playing');
      currentAudio = null;
      currentPlayBtn = null;
      return;
    }
    const audio = new Audio(urls[index]);
    currentAudio = audio;
    audio.addEventListener('canplay', () => {
      btn.textContent = 'Pause';
      btn.classList.add('verse-card__play--playing');
    }, { once: true });
    audio.addEventListener('ended', () => {
      index++;
      playNext();
    });
    audio.addEventListener('error', () => {
      btn.textContent = 'Play recitation';
      btn.classList.remove('verse-card__play--playing');
      currentAudio = null;
      currentPlayBtn = null;
    });
    audio.play().catch(() => {
      btn.textContent = 'Play recitation';
      currentAudio = null;
      currentPlayBtn = null;
    });
  }

  playNext();
}

/* ---- DOM refs ---- */
const welcomeScreen  = document.getElementById('screen-welcome');
const chatScreen     = document.getElementById('screen-chat');
const messagesEl     = document.getElementById('chat-messages');
const startersEl     = document.getElementById('starters');
const textarea       = document.getElementById('composer-textarea');
const sendBtn        = document.getElementById('btn-send');
const startBtn       = document.getElementById('btn-start');
const backBtn        = document.getElementById('btn-back');

/* ---- Dark mode ---- */
const themeBtn = document.getElementById('btn-theme');

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  try { localStorage.setItem('sakinah-theme', theme); } catch (e) {}
}

function getStoredTheme() {
  try { return localStorage.getItem('sakinah-theme'); } catch (e) { return null; }
}

(function initTheme() {
  const stored = getStoredTheme();
  if (stored) {
    applyTheme(stored);
  } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
    applyTheme('dark');
  }
})();

themeBtn.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  applyTheme(current === 'dark' ? 'light' : 'dark');
});

/* ---- Screen transitions ---- */
function showChat() {
  welcomeScreen.classList.remove('screen--active');
  chatScreen.classList.add('screen--active');
  textarea.focus();
  appendBotText("Assalamu alaikum. I'm here with you, whenever you're ready. What's on your heart today?");
  renderStarters();
}

function showWelcome() {
  chatScreen.classList.remove('screen--active');
  welcomeScreen.classList.add('screen--active');
  messagesEl.innerHTML = '';
  startersEl.innerHTML = '';
}

startBtn.addEventListener('click', showChat);
backBtn.addEventListener('click', showWelcome);

/* ---- Conversation starters ---- */
function renderStarters() {
  startersEl.innerHTML = '';
  STARTERS.forEach((text) => {
    const chip = document.createElement('button');
    chip.className = 'starter-chip';
    chip.textContent = text;
    chip.addEventListener('click', () => {
      startersEl.innerHTML = '';
      sendMessage(text);
    });
    startersEl.appendChild(chip);
  });
}

/* ---- Composer ---- */
textarea.addEventListener('input', () => {
  textarea.style.height = 'auto';
  textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px';
  const canSend = textarea.value.trim().length > 0;
  sendBtn.disabled = !canSend;
  sendBtn.classList.toggle('composer__send--active', canSend);
});

textarea.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    if (!sendBtn.disabled) triggerSend();
  }
});

sendBtn.addEventListener('click', triggerSend);

function triggerSend() {
  const text = textarea.value.trim();
  if (!text) return;
  textarea.value = '';
  textarea.style.height = 'auto';
  sendBtn.disabled = true;
  sendBtn.classList.remove('composer__send--active');
  startersEl.innerHTML = '';
  sendMessage(text);
}

/* ---- Send & render pipeline ---- */
async function sendMessage(text) {
  appendUserBubble(text);
  scrollToBottom();

  const typingEl = appendTyping();
  scrollToBottom();

  try {
    const res = await fetch('/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text }),
    });

    if (!res.ok) throw new Error(`Server error ${res.status}`);
    const data = await res.json();

    typingEl.remove();

    if (data.is_crisis) {
      appendCrisis(data.response);
    } else if (data.passage) {
      appendBotTurn(data.response, data.passage, data.outro);
      if (data.sources && data.sources.length > 0) {
        appendSources(data.sources);
      }
      appendFeedbackBar();
      const theme = data.sources?.[0]?.themes?.[0];
      if (theme) appendFollowups(theme);
    } else {
      appendBotText(data.response);
    }

    if (data.disclaimer) {
      appendDisclaimer(data.disclaimer);
    }

  } catch (err) {
    typingEl.remove();
    appendBotText("I'm having trouble connecting right now. Please try again in a moment.");
    console.error('Chat error:', err);
  }

  scrollToBottom();
}

/* ---- Render helpers ---- */

/* Bot avatar shown beside thread messages — the Sakinah logo mark. */
function makeBotAvatar() {
  const avatar = document.createElement('div');
  avatar.className = 'msg-avatar';
  avatar.setAttribute('aria-hidden', 'true');
  const img = document.createElement('img');
  img.className = 'msg-avatar__img';
  img.src = 'assets/logo-mark.png';
  img.alt = '';
  avatar.appendChild(img);
  return avatar;
}

function appendUserBubble(text) {
  const row = document.createElement('div');
  row.className = 'msg-row msg-row--user';
  const bubble = document.createElement('div');
  bubble.className = 'bubble bubble--user';
  bubble.textContent = text;
  row.appendChild(bubble);
  messagesEl.appendChild(row);
}

function appendBotText(text) {
  const row = document.createElement('div');
  row.className = 'msg-row msg-row--bot';

  const avatar = makeBotAvatar();

  const bubble = document.createElement('div');
  bubble.className = 'bubble bubble--bot';
  bubble.textContent = text;

  row.appendChild(avatar);
  row.appendChild(bubble);
  messagesEl.appendChild(row);
}

/* A full bot reply: one avatar, then a vertical stack of
   intro bubble → verse card → outro bubble. */
function appendBotTurn(intro, passage, outro) {
  const row = document.createElement('div');
  row.className = 'msg-row msg-row--bot msg-row--turn';

  const avatar = makeBotAvatar();

  const stack = document.createElement('div');
  stack.className = 'bot-stack';

  if (intro) {
    const introBubble = document.createElement('div');
    introBubble.className = 'bubble bubble--bot';
    introBubble.textContent = intro;
    stack.appendChild(introBubble);
  }

  if (passage) {
    stack.appendChild(buildVerseCard(passage));
  }

  if (outro) {
    const outroBubble = document.createElement('div');
    outroBubble.className = 'bubble bubble--bot';
    outroBubble.textContent = outro;
    stack.appendChild(outroBubble);
  }

  row.appendChild(avatar);
  row.appendChild(stack);
  messagesEl.appendChild(row);
}

/* The styled passage card: verbatim Arabic (RTL) + translation + reference + copy. */
function buildVerseCard(passage) {
  const card = document.createElement('div');
  card.className = 'verse-card';

  if (passage.arabic) {
    const ar = document.createElement('div');
    ar.className = 'verse-card__arabic';
    ar.setAttribute('lang', 'ar');
    ar.setAttribute('dir', 'rtl');
    ar.textContent = passage.arabic;
    card.appendChild(ar);
  }

  if (passage.translation) {
    const tr = document.createElement('div');
    tr.className = 'verse-card__translation';
    tr.textContent = '”' + passage.translation + '”';
    card.appendChild(tr);
  }

  if (passage.reference) {
    const ref = document.createElement('div');
    ref.className = 'verse-card__ref';
    ref.textContent = passage.reference;
    card.appendChild(ref);
  }

  const actions = document.createElement('div');
  actions.className = 'verse-card__actions';

  const copyBtn = document.createElement('button');
  copyBtn.className = 'verse-card__copy';
  copyBtn.textContent = 'Copy verse';
  copyBtn.addEventListener('click', () => {
    const parts = [];
    if (passage.arabic) parts.push(passage.arabic);
    if (passage.translation) parts.push('"' + passage.translation + '"');
    if (passage.reference) parts.push('— ' + passage.reference);
    navigator.clipboard.writeText(parts.join('\n\n')).then(() => {
      copyBtn.textContent = 'Copied!';
      copyBtn.classList.add('verse-card__copy--done');
      setTimeout(() => {
        copyBtn.textContent = 'Copy verse';
        copyBtn.classList.remove('verse-card__copy--done');
      }, 2000);
    }).catch(() => {});
  });

  actions.appendChild(copyBtn);

  if (passage.source_type === 'quran' && passage.reference) {
    const urls = getAudioUrls(passage.reference);
    if (urls.length > 0) {
      const playBtn = document.createElement('button');
      playBtn.className = 'verse-card__play';
      playBtn.textContent = 'Play recitation';
      playBtn.addEventListener('click', () => playRecitation(urls, playBtn));
      actions.appendChild(playBtn);
    }
  }

  card.appendChild(actions);

  return card;
}

function appendTyping() {
  const row = document.createElement('div');
  row.className = 'msg-row msg-row--bot';

  const avatar = makeBotAvatar();

  const indicator = document.createElement('div');
  indicator.className = 'typing-indicator';
  indicator.setAttribute('aria-label', 'Sakinah is thinking');
  for (let i = 0; i < 3; i++) {
    const dot = document.createElement('div');
    dot.className = 'typing-dot';
    indicator.appendChild(dot);
  }

  row.appendChild(avatar);
  row.appendChild(indicator);
  messagesEl.appendChild(row);
  return row;
}

function appendSources(sources) {
  const container = document.createElement('div');
  container.className = 'sources';

  sources.forEach((src) => {
    const chip = document.createElement('div');
    chip.className = 'source-chip';

    const typeSpan = document.createElement('span');
    typeSpan.className = 'source-chip__type';
    typeSpan.textContent = src.source_type;

    const refSpan = document.createElement('span');
    refSpan.textContent = src.reference;

    chip.appendChild(typeSpan);
    chip.appendChild(refSpan);
    container.appendChild(chip);
  });

  messagesEl.appendChild(container);
}

function appendDisclaimer(text) {
  const el = document.createElement('div');
  el.className = 'disclaimer';
  el.textContent = text;
  messagesEl.appendChild(el);
}

function appendCrisis(text) {
  const row = document.createElement('div');
  row.className = 'msg-row msg-row--bot';

  const avatar = makeBotAvatar();

  const card = document.createElement('div');
  card.className = 'crisis-notice';
  card.setAttribute('role', 'alert');

  const lines = text.split('\n\n');
  const heading = document.createElement('div');
  heading.className = 'crisis-notice__heading';
  heading.textContent = lines[0] || 'Urgent support needed';

  const body = document.createElement('div');
  body.className = 'crisis-notice__body';
  body.textContent = lines.slice(1).join('\n\n');

  card.appendChild(heading);
  card.appendChild(body);

  row.appendChild(avatar);
  row.appendChild(card);
  messagesEl.appendChild(row);
}

/* ---- Feedback bar ---- */
function appendFeedbackBar() {
  const bar = document.createElement('div');
  bar.className = 'feedback-bar';

  const upBtn = document.createElement('button');
  upBtn.className = 'feedback-btn feedback-btn--up';
  upBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 9V5a3 3 0 00-6 0v.5M7 10l-3 7h4.5a2 2 0 011.94 1.52L11 21h2.5a2 2 0 002-1.6l1-6a2 2 0 00-2-2.4H12"/></svg> Helpful';
  upBtn.addEventListener('click', () => handleFeedback(bar, 'up'));

  const downBtn = document.createElement('button');
  downBtn.className = 'feedback-btn feedback-btn--down';
  downBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 15v4a3 3 0 006 0v-.5M17 14l3-7h-4.5a2 2 0 01-1.94-1.52L13 3h-2.5a2 2 0 00-2 1.6l-1 6a2 2 0 002 2.4H12"/></svg> Not helpful';
  downBtn.addEventListener('click', () => handleFeedback(bar, 'down'));

  bar.appendChild(upBtn);
  bar.appendChild(downBtn);
  messagesEl.appendChild(bar);
}

function handleFeedback(bar, type) {
  const buttons = bar.querySelectorAll('.feedback-btn');
  buttons.forEach(btn => {
    btn.classList.remove('feedback-btn--active');
    btn.disabled = true;
    btn.style.opacity = '0.4';
  });
  const active = bar.querySelector(`.feedback-btn--${type}`);
  active.classList.add('feedback-btn--active');
  active.style.opacity = '1';
}

/* ---- Follow-up suggestions ---- */
function appendFollowups(theme) {
  const suggestions = FOLLOWUPS[theme];
  if (!suggestions || suggestions.length === 0) return;

  const container = document.createElement('div');
  container.className = 'followups';

  suggestions.forEach(text => {
    const chip = document.createElement('button');
    chip.className = 'followup-chip';
    chip.textContent = text;
    chip.addEventListener('click', () => {
      container.remove();
      sendMessage(text);
    });
    container.appendChild(chip);
  });

  messagesEl.appendChild(container);
}

function scrollToBottom() {
  messagesEl.scrollTop = messagesEl.scrollHeight;
}
