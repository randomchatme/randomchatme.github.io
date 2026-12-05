(function () {
  if (sessionStorage.getItem('rc_agreed') !== '1') {
    window.location.href = 'index.html';
    return;
  }
  const interest = sessionStorage.getItem('rc_interest') || '';
  const myNickname = localStorage.getItem('rc_nickname') || '';
  const myAvatar = localStorage.getItem('rc_avatar') || '🙂';
  const myCountry = sessionStorage.getItem('rc_country') || '';
  const myLanguage = sessionStorage.getItem('rc_language') || '';
  const myGender = sessionStorage.getItem('rc_gender') || '';
  const myGenderPref = sessionStorage.getItem('rc_genderPref') || '';

  const statusText = document.getElementById('statusText');
  const messagesEl = document.getElementById('messages');
  const composer = document.getElementById('composer');
  const msgInput = document.getElementById('msgInput');
  const skipBtn = document.getElementById('skipBtn');
  const blockBtn = document.getElementById('blockBtn');
  const reportBtn = document.getElementById('reportBtn');
  const imageBtn = document.getElementById('imageBtn');
  const imageInput = document.getElementById('imageInput');
  const voiceBtn = document.getElementById('voiceBtn');
  const typingIndicator = document.getElementById('typingIndicator');
  const emojiBtn = document.getElementById('emojiBtn');
  const emojiPanel = document.getElementById('emojiPanel');
  const startersEl = document.getElementById('starters');
  const connBanner = document.getElementById('connBanner');
  const searchingAnim = document.getElementById('searchingAnim');
  const searchingText = document.getElementById('searchingText');
  const queueStatus = document.getElementById('queueStatus');
  const queueOnline = document.getElementById('queueOnline');
  const friendBtn = document.getElementById('friendBtn');
  const gifBtn = document.getElementById('gifBtn');
  const gifPanel = document.getElementById('gifPanel');
  const gifSearch = document.getElementById('gifSearch');
  const gifResults = document.getElementById('gifResults');
  let friendRequestSent = false;

  const reportModal = document.getElementById('reportModal');
  const reportReason = document.getElementById('reportReason');
  const reportCancel = document.getElementById('reportCancel');
  const reportSend = document.getElementById('reportSend');

  function fmtTime(at) {
    const d = new Date(at || Date.now());
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  }

  function addMessage(text, cls, at) {
    const div = document.createElement('div');
    div.className = 'msg ' + cls;
    div.textContent = text;
    if (cls === 'me' || cls === 'them') {
      const time = document.createElement('span');
      time.className = 'msg-time';
      time.textContent = fmtTime(at);
      div.appendChild(time);
    }
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return div;
  }

  function addVoiceBubble(dataUrl, duration, cls, at) {
    const wrap = document.createElement('div');
    wrap.className = 'msg media ' + cls;
    const bubble = document.createElement('div');
    bubble.className = 'voice-bubble';
    const audio = new Audio(dataUrl);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = '▶';
    btn.addEventListener('click', () => {
      if (audio.paused) { audio.play(); btn.textContent = '⏸'; }
      else { audio.pause(); btn.textContent = '▶'; }
    });
    audio.addEventListener('ended', () => { btn.textContent = '▶'; });
    const dur = document.createElement('span');
    dur.className = 'dur';
    dur.textContent = Math.round(duration || 0) + 's voice note';
    const time = document.createElement('span');
    time.className = 'msg-time';
    time.textContent = fmtTime(at);
    bubble.appendChild(btn);
    bubble.appendChild(dur);
    bubble.appendChild(time);
    wrap.appendChild(bubble);
    messagesEl.appendChild(wrap);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function addImageBubble(dataUrl, cls, at) {
    const wrap = document.createElement('div');
    wrap.className = 'msg media ' + cls;
    const bubble = document.createElement('div');
    bubble.className = 'image-bubble' + (cls === 'me' ? ' revealed' : '');
    const img = document.createElement('img');
    img.src = dataUrl;
    const veil = document.createElement('div');
    veil.className = 'veil';
    veil.textContent = '👁 Tap to view';
    const time = document.createElement('span');
    time.className = 'msg-time img-time';
    time.textContent = fmtTime(at);
    bubble.appendChild(img);
    bubble.appendChild(veil);
    bubble.appendChild(time);
    bubble.addEventListener('click', () => bubble.classList.toggle('revealed'));
    wrap.appendChild(bubble);
    messagesEl.appendChild(wrap);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function addGifBubble(url, cls, at) {
    const wrap = document.createElement('div');
    wrap.className = 'msg media ' + cls;
    const bubble = document.createElement('div');
    bubble.className = 'image-bubble revealed'; // GIFs come pre-rated by Giphy — no blur veil needed
    const img = document.createElement('img');
    img.src = url;
    const time = document.createElement('span');
    time.className = 'msg-time img-time';
    time.textContent = fmtTime(at);
    bubble.appendChild(img);
    bubble.appendChild(time);
    wrap.appendChild(bubble);
    messagesEl.appendChild(wrap);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  // ---------------- Mutual friend request ----------------
  function addFriendPrompt(fromLabel) {
    const wrap = document.createElement('div');
    wrap.className = 'msg sys friend-prompt';
    const label = document.createElement('div');
    label.textContent = `${fromLabel} aapko friend add karna chahta hai (future me priority se match honge)`;
    const row = document.createElement('div');
    row.className = 'friend-prompt-actions';
    const acceptBtn = document.createElement('button');
    acceptBtn.type = 'button';
    acceptBtn.textContent = 'Accept';
    acceptBtn.addEventListener('click', () => {
      socket.emit('friend-accept');
      wrap.remove();
    });
    const declineBtn = document.createElement('button');
    declineBtn.type = 'button';
    declineBtn.className = 'danger';
    declineBtn.textContent = 'Decline';
    declineBtn.addEventListener('click', () => {
      socket.emit('friend-decline');
      wrap.remove();
    });
    row.appendChild(acceptBtn);
    row.appendChild(declineBtn);
    wrap.appendChild(label);
    wrap.appendChild(row);
    messagesEl.appendChild(wrap);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  // ---------------- Conversation starters ----------------
  const STARTERS = [
    '👋 Hi! Kaise ho?',
    '🎬 Konsi movie/show dekh rahe ho aajkal?',
    '🎵 Favorite gaana kaunsa hai?',
    '🌆 Kis city se ho?',
  ];
  function showStarters() {
    startersEl.innerHTML = '';
    STARTERS.forEach((s) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'starter-chip';
      chip.textContent = s;
      chip.addEventListener('click', () => {
        msgInput.value = s.replace(/^[^\s]+\s/, ''); // drop the leading emoji
        msgInput.focus();
        hideStarters();
      });
      startersEl.appendChild(chip);
    });
    startersEl.classList.remove('hidden');
  }
  function hideStarters() {
    startersEl.classList.add('hidden');
  }

  function setStatus(text) {
    statusText.textContent = text;
  }

  // ---------------- Connection banner ----------------
  function showBanner(text, type, withRetry) {
    connBanner.innerHTML = '';
    connBanner.className = 'conn-banner ' + type;
    const span = document.createElement('span');
    span.textContent = text;
    connBanner.appendChild(span);
    if (withRetry) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = 'Retry';
      btn.addEventListener('click', () => {
        showBanner('Dobara try kar rahe hain…', 'info', false);
        socket.connect();
      });
      connBanner.appendChild(btn);
    }
  }
  function hideBanner() {
    connBanner.className = 'conn-banner hidden';
  }

  // ---------------- Searching animation + live queue status ----------------
  let queuePollTimer = null;
  function showSearching(text) {
    searchingText.textContent = text || 'Stranger dhund rahe hain…';
    searchingAnim.classList.remove('hidden');
    pollQueueStatus();
    clearInterval(queuePollTimer);
    queuePollTimer = setInterval(pollQueueStatus, 5000);
  }
  function hideSearching() {
    searchingAnim.classList.add('hidden');
    clearInterval(queuePollTimer);
  }
  function pollQueueStatus() {
    fetch(`${BACKEND_URL}/stats`)
      .then((r) => r.json())
      .then(({ online }) => {
        if (typeof online === 'number' && online > 0) {
          queueOnline.textContent = online;
          queueStatus.classList.remove('hidden');
        }
      })
      .catch(() => {});
  }

  // ---------------- Network online/offline ----------------
  window.addEventListener('offline', () => {
    showBanner('Internet connection chala gaya…', 'error', false);
  });
  window.addEventListener('online', () => {
    showBanner('Wapas connect ho gaye — sync ho raha hai…', 'info', false);
    if (!socket.connected) socket.connect();
    setTimeout(hideBanner, 2500);
  });

  const socket = io(BACKEND_URL, { transports: ['websocket', 'polling'], reconnection: true });

  function findPartner() {
    friendRequestSent = false;
    friendBtn.disabled = false;
    socket.emit('find-partner', {
      interest, nickname: myNickname, avatar: myAvatar,
      country: myCountry, language: myLanguage, gender: myGender, genderPref: myGenderPref,
    });
  }

  // If the first connect takes too long (Render free-tier backend waking up
  // from sleep can take 20-30s), tell the user what's happening instead of
  // leaving them staring at "Connecting…".
  let slowConnectTimer = setTimeout(() => {
    if (!socket.connected) {
      showBanner('Server ko jagaane me thoda time lag raha hai… thoda ruko.', 'warn', false);
    }
  }, 6000);

  socket.on('connect', () => {
    clearTimeout(slowConnectTimer);
    hideBanner();
    setStatus('Dhund rahe hain…');
    findPartner();
  });

  socket.on('connect_error', () => {
    setStatus('Connect nahi ho paya. Thodi der me try karo.');
  });

  socket.on('disconnect', (reason) => {
    if (reason === 'io client disconnect') return; // we disconnected on purpose
    hideSearching();
    showBanner('Connection toot gaya — dobara jodne ki koshish ho rahi hai…', 'warn', false);
  });

  socket.io.on('reconnect_attempt', () => {
    showBanner('Dobara connect ho rahe hain…', 'warn', false);
  });

  socket.on('reconnect', () => {
    hideBanner();
    setStatus('Dhund rahe hain…');
    findPartner();
  });

  socket.io.on('reconnect_failed', () => {
    showBanner('Connect nahi ho pa raha — internet check karo.', 'error', true);
  });

  socket.on('status', ({ state, partner }) => {
    if (state === 'waiting') {
      setStatus('Partner dhund rahe hain…');
      addMessage('Waiting for a stranger…', 'sys');
      showSearching();
    } else if (state === 'matched') {
      const label = partner && partner.nickname ? `${partner.avatar || '🙂'} ${partner.nickname}` : 'Stranger';
      setStatus(`${label} se connect ho gaya`);
      addMessage(`Connected with ${label} — say hi!`, 'sys');
      typingIndicator.classList.add('hidden');
      hideSearching();
      showStarters();
    } else if (state === 'partner_left') {
      setStatus('Stranger chala gaya');
      addMessage('Stranger has disconnected.', 'sys');
      typingIndicator.classList.add('hidden');
      hideStarters();
      findPartner();
    } else if (state === 'left') {
      setStatus('Dhund rahe hain…');
      messagesEl.innerHTML = '';
      typingIndicator.classList.add('hidden');
      hideStarters();
      findPartner();
    } else if (state === 'banned') {
      setStatus('Ye account/device banned hai');
      addMessage('You are banned from this service.', 'sys');
    } else if (state === 'rate_limited') {
      addMessage('Thoda slow karo — bahut fast bhej rahe ho.', 'sys');
    } else if (state === 'blocked') {
      addMessage('Message blocked (rules ke against hai).', 'sys');
    } else if (state === 'reported') {
      addMessage('Report bhej diya gaya. Dhanyavaad.', 'sys');
    }
  });

  socket.on('message', ({ text, at }) => {
    hideStarters();
    addMessage(text, 'them', at);
  });

  socket.on('voice', ({ data, mime, duration, at }) => {
    hideStarters();
    addVoiceBubble(`data:${mime};base64,${data}`, duration, 'them', at);
  });

  socket.on('image', ({ data, mime, at }) => {
    hideStarters();
    addImageBubble(`data:${mime};base64,${data}`, 'them', at);
  });

  socket.on('gif', ({ url, at }) => {
    hideStarters();
    addGifBubble(url, 'them', at);
  });

  socket.on('friend-request', ({ from }) => {
    addFriendPrompt(from || 'Stranger');
  });
  socket.on('friend-accepted', () => {
    addMessage('🤝 Ab tum dono friends ho — future me online hone par priority se phir match ho sakte ho.', 'sys');
  });
  socket.on('friend-declined', () => {
    addMessage('Friend request accept nahi hui.', 'sys');
  });

  socket.on('typing', () => {
    typingIndicator.classList.remove('hidden');
  });

  socket.on('stop-typing', () => {
    typingIndicator.classList.add('hidden');
  });

  // Debounced typing emitter: tell the partner once when typing starts, and
  // again (stop-typing) after a short pause or when the message is sent.
  let typingTimer = null;
  let isTypingNow = false;
  msgInput.addEventListener('input', () => {
    if (!isTypingNow) {
      isTypingNow = true;
      socket.emit('typing');
    }
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => {
      isTypingNow = false;
      socket.emit('stop-typing');
    }, 1500);
  });

  composer.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = msgInput.value.trim();
    if (!text) return;
    clearTimeout(typingTimer);
    if (isTypingNow) {
      isTypingNow = false;
      socket.emit('stop-typing');
    }
    const at = Date.now();
    socket.emit('message', text);
    addMessage(text, 'me', at);
    msgInput.value = '';
    hideStarters();
  });

  skipBtn.addEventListener('click', () => {
    socket.emit('skip');
  });

  friendBtn.addEventListener('click', () => {
    if (friendRequestSent) return;
    friendRequestSent = true;
    friendBtn.disabled = true;
    socket.emit('friend-request');
    addMessage('Friend request bhej diya gaya.', 'sys');
  });

  blockBtn.addEventListener('click', () => {
    const ok = window.confirm('Is stranger ko block kar doon? Aap dono dobara kabhi match nahi honge.');
    if (!ok) return;
    socket.emit('block');
    addMessage('Stranger ko block kar diya gaya.', 'sys');
  });

  reportBtn.addEventListener('click', () => {
    reportModal.classList.remove('hidden');
  });
  reportCancel.addEventListener('click', () => {
    reportModal.classList.add('hidden');
  });
  reportSend.addEventListener('click', () => {
    socket.emit('report', { reason: reportReason.value.trim() });
    reportModal.classList.add('hidden');
    reportReason.value = '';
  });

  // ---------------- Voice notes ----------------
  let mediaRecorder = null;
  let recordedChunks = [];
  let recordStart = 0;
  const MAX_RECORD_MS = 15000;
  let recordTimer = null;

  async function startRecording() {
    if (mediaRecorder) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordedChunks = [];
      mediaRecorder = new MediaRecorder(stream);
      mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) recordedChunks.push(e.data); };
      mediaRecorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const durationSec = (Date.now() - recordStart) / 1000;
        const blob = new Blob(recordedChunks, { type: 'audio/webm' });
        if (blob.size > 0 && durationSec >= 0.5) sendVoiceBlob(blob, durationSec);
        mediaRecorder = null;
        voiceBtn.classList.remove('recording');
      };
      mediaRecorder.start();
      recordStart = Date.now();
      voiceBtn.classList.add('recording');
      recordTimer = setTimeout(() => stopRecording(), MAX_RECORD_MS);
    } catch (e) {
      addMessage('Mic permission nahi mili.', 'sys');
    }
  }

  function stopRecording() {
    clearTimeout(recordTimer);
    if (mediaRecorder && mediaRecorder.state !== 'inactive') mediaRecorder.stop();
  }

  function blobToBase64(blob) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result.split(',')[1]);
      reader.readAsDataURL(blob);
    });
  }

  async function sendVoiceBlob(blob, durationSec) {
    const base64 = await blobToBase64(blob);
    socket.emit('voice', { data: base64, mime: blob.type, duration: durationSec });
    addVoiceBubble(URL.createObjectURL(blob), durationSec, 'me', Date.now());
    hideStarters();
  }

  // Press-and-hold on desktop (mouse) and mobile (touch) to record.
  voiceBtn.addEventListener('mousedown', startRecording);
  voiceBtn.addEventListener('touchstart', (e) => { e.preventDefault(); startRecording(); });
  ['mouseup', 'mouseleave'].forEach((ev) => voiceBtn.addEventListener(ev, stopRecording));
  voiceBtn.addEventListener('touchend', (e) => { e.preventDefault(); stopRecording(); });

  // ---------------- Images (client-side NSFW pre-check) ----------------
  let nsfwModel = null;
  let nsfwLoading = null;
  function loadNsfwModel() {
    if (nsfwModel) return Promise.resolve(nsfwModel);
    if (!nsfwLoading) {
      nsfwLoading = (typeof nsfwjs !== 'undefined' ? nsfwjs.load() : Promise.reject(new Error('nsfwjs unavailable')))
        .then((m) => { nsfwModel = m; return m; })
        .catch((e) => { nsfwLoading = null; throw e; });
    }
    return nsfwLoading;
  }
  // Warm the model up in the background as soon as the chat page opens, so
  // the first photo someone sends doesn't have to wait for the download.
  loadNsfwModel().catch(() => {});

  function resizeImage(file, maxDim) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        let { width, height } = img;
        if (width > height && width > maxDim) { height = Math.round(height * (maxDim / width)); width = maxDim; }
        else if (height > maxDim) { width = Math.round(width * (maxDim / height)); height = maxDim; }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d').drawImage(img, 0, 0, width, height);
        URL.revokeObjectURL(url);
        resolve(canvas);
      };
      img.onerror = reject;
      img.src = url;
    });
  }

  imageBtn.addEventListener('click', () => imageInput.click());

  imageInput.addEventListener('change', async () => {
    const file = imageInput.files[0];
    imageInput.value = '';
    if (!file) return;
    addMessage('Image check ho rahi hai…', 'sys');
    try {
      const canvas = await resizeImage(file, 800);

      let model;
      try {
        model = await loadNsfwModel();
      } catch (e) {
        addMessage('Content filter load nahi ho paya — image bhej nahi sakte abhi.', 'sys');
        return;
      }

      const predictions = await model.classify(canvas);
      const riskScore = predictions.reduce((sum, p) => {
        return ['Porn', 'Hentai', 'Sexy'].includes(p.className) ? sum + p.probability : sum;
      }, 0);
      if (riskScore > 0.5) {
        addMessage('Ye image rules ke against lagi (explicit content) — bhej nahi sakte.', 'sys');
        return;
      }

      const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
      const base64 = dataUrl.split(',')[1];
      if (base64.length > 700000) {
        addMessage('Image bahut badi hai.', 'sys');
        return;
      }
      socket.emit('image', { data: base64, mime: 'image/jpeg' });
      addImageBubble(dataUrl, 'me', Date.now());
      hideStarters();
    } catch (e) {
      addMessage('Image process nahi ho payi.', 'sys');
    }
  });

  // ---------------- Emoji picker ----------------
  const EMOJIS = [
    '😀', '😂', '😍', '😅', '😉', '😊', '🙂', '😎',
    '😢', '😭', '😡', '😱', '🤔', '🙄', '😴', '🤤',
    '👍', '👎', '👏', '🙏', '💪', '✌️', '🤝', '👋',
    '❤️', '🔥', '🎉', '😘', '🥳', '😏', '🤗', '😜',
  ];
  let emojiPanelBuilt = false;
  function buildEmojiPanel() {
    if (emojiPanelBuilt) return;
    EMOJIS.forEach((e) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'emoji-opt';
      btn.textContent = e;
      btn.addEventListener('click', () => {
        msgInput.value += e;
        msgInput.focus();
      });
      emojiPanel.appendChild(btn);
    });
    emojiPanelBuilt = true;
  }
  emojiBtn.addEventListener('click', () => {
    buildEmojiPanel();
    emojiPanel.classList.toggle('hidden');
  });
  document.addEventListener('click', (e) => {
    if (emojiPanel.classList.contains('hidden')) return;
    if (e.target === emojiBtn || emojiPanel.contains(e.target)) return;
    emojiPanel.classList.add('hidden');
  });

  // ---------------- GIF picker (Giphy, moderated — pg-13 rated) ----------------
  if (typeof GIPHY_API_KEY === 'undefined' || !GIPHY_API_KEY) {
    gifBtn.disabled = true;
    gifBtn.title = 'GIF sharing: abhi configure nahi hai';
  } else {
    let gifDebounce = null;
    function renderGifResults(gifs) {
      gifResults.innerHTML = '';
      gifs.forEach((g) => {
        const img = document.createElement('img');
        img.src = g.images.fixed_width_small.url;
        img.loading = 'lazy';
        img.addEventListener('click', () => {
          const fullUrl = g.images.fixed_height.url;
          socket.emit('gif', { url: fullUrl });
          addGifBubble(fullUrl, 'me', Date.now());
          hideStarters();
          gifPanel.classList.add('hidden');
        });
        gifResults.appendChild(img);
      });
    }
    function searchGifs(q) {
      const endpoint = q
        ? `https://api.giphy.com/v1/gifs/search?api_key=${GIPHY_API_KEY}&q=${encodeURIComponent(q)}&limit=16&rating=pg-13`
        : `https://api.giphy.com/v1/gifs/trending?api_key=${GIPHY_API_KEY}&limit=16&rating=pg-13`;
      fetch(endpoint)
        .then((r) => r.json())
        .then((d) => renderGifResults(d.data || []))
        .catch(() => { gifResults.innerHTML = '<p class="nsfw-blocked-note">GIF load nahi ho paye.</p>'; });
    }
    gifBtn.addEventListener('click', () => {
      gifPanel.classList.toggle('hidden');
      if (!gifPanel.classList.contains('hidden') && !gifResults.children.length) searchGifs('');
    });
    gifSearch.addEventListener('input', () => {
      clearTimeout(gifDebounce);
      gifDebounce = setTimeout(() => searchGifs(gifSearch.value.trim()), 400);
    });
    document.addEventListener('click', (e) => {
      if (gifPanel.classList.contains('hidden')) return;
      if (e.target === gifBtn || gifPanel.contains(e.target)) return;
      gifPanel.classList.add('hidden');
    });
  }
})();
