(() => {
  const STORAGE_KEYS = {
    current: 'ddd_current_ep',
    watched: 'ddd_watched_eps',
    bookmarks: 'ddd_bookmarked_eps',
    notes: 'ddd_episode_notes',
  };

  let episodes = [];
  let state = {
    currentEp: 1,
    watched: new Set(),
    bookmarks: new Set(),
    notes: {},
    filter: 'all',
    arc: 'all',
    source: 'all',
    search: '',
  };

  // DOM refs
  const el = {
    whereAmIBtn: document.getElementById('whereAmIBtn'),
    whereAmIText: document.getElementById('whereAmIText'),
    randomAnyBtn: document.getElementById('randomAnyBtn'),
    randomUnwatchedBtn: document.getElementById('randomUnwatchedBtn'),
    trackerHeadline: document.getElementById('trackerHeadline'),
    trackerSubline: document.getElementById('trackerSubline'),
    jumpForm: document.getElementById('jumpForm'),
    jumpInput: document.getElementById('jumpInput'),
    completeAndNextBtn: document.getElementById('completeAndNextBtn'),
    progressFill: document.getElementById('progressFill'),
    progressCount: document.getElementById('progressCount'),
    progressPercent: document.getElementById('progressPercent'),
    playerStage: document.getElementById('playerStage'),
    ytPlayer: document.getElementById('ytPlayer'),
    zee5PlayerCard: document.getElementById('zee5PlayerCard'),
    zee5Thumb: document.getElementById('zee5Thumb'),
    zee5CardTitle: document.getElementById('zee5CardTitle'),
    zee5PlayBtn: document.getElementById('zee5PlayBtn'),
    prevEpBtn: document.getElementById('prevEpBtn'),
    toggleWatchedBtn: document.getElementById('toggleWatchedBtn'),
    toggleBookmarkBtn: document.getElementById('toggleBookmarkBtn'),
    shuffleNextBtn: document.getElementById('shuffleNextBtn'),
    nextEpBtn: document.getElementById('nextEpBtn'),
    openExternalLink: document.getElementById('openExternalLink'),
    embedHint: document.getElementById('embedHint'),
    activeEpBadge: document.getElementById('activeEpBadge'),
    activeArcBadge: document.getElementById('activeArcBadge'),
    activeDurationBadge: document.getElementById('activeDurationBadge'),
    activeTitle: document.getElementById('activeTitle'),
    activeRawTitle: document.getElementById('activeRawTitle'),
    activeSummary: document.getElementById('activeSummary'),
    personalNoteInput: document.getElementById('personalNoteInput'),
    noteSavedStatus: document.getElementById('noteSavedStatus'),
    searchInput: document.getElementById('searchInput'),
    sourceFilter: document.getElementById('sourceFilter'),
    arcFilter: document.getElementById('arcFilter'),
    episodeGrid: document.getElementById('episodeGrid'),
    emptyState: document.getElementById('emptyState'),
    clearFiltersBtn: document.getElementById('clearFiltersBtn'),
    countAll: document.getElementById('countAll'),
    countUnwatched: document.getElementById('countUnwatched'),
    countWatched: document.getElementById('countWatched'),
    countBookmarked: document.getElementById('countBookmarked'),
    exportProgressBtn: document.getElementById('exportProgressBtn'),
    importProgressInput: document.getElementById('importProgressInput'),
    resetProgressBtn: document.getElementById('resetProgressBtn'),
  };

  function loadState() {
    try {
      const savedEp = Number(localStorage.getItem(STORAGE_KEYS.current));
      if (savedEp && episodes.some((e) => e.episode === savedEp)) {
        state.currentEp = savedEp;
      } else if (episodes.length > 0) {
        state.currentEp = episodes[0].episode;
      }

      const w = JSON.parse(localStorage.getItem(STORAGE_KEYS.watched) || '[]');
      state.watched = new Set(Array.isArray(w) ? w : []);

      const b = JSON.parse(localStorage.getItem(STORAGE_KEYS.bookmarks) || '[]');
      state.bookmarks = new Set(Array.isArray(b) ? b : []);

      const n = JSON.parse(localStorage.getItem(STORAGE_KEYS.notes) || '{}');
      state.notes = n && typeof n === 'object' ? n : {};
    } catch (err) {
      console.warn('Could not load saved state:', err);
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEYS.current, String(state.currentEp));
    localStorage.setItem(STORAGE_KEYS.watched, JSON.stringify([...state.watched]));
    localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify([...state.bookmarks]));
    localStorage.setItem(STORAGE_KEYS.notes, JSON.stringify(state.notes));
  }

  function getEpIndex(epNum) {
    return episodes.findIndex((e) => e.episode === epNum);
  }

  function getCurrentEpisode() {
    return episodes.find((e) => e.episode === state.currentEp) || episodes[0];
  }

  function selectEpisode(epNum, { scrollToPlayer = false, autoplay = false } = {}) {
    const ep = episodes.find((e) => e.episode === epNum);
    if (!ep) return;

    state.currentEp = ep.episode;
    saveState();
    renderAll(autoplay);

    if (scrollToPlayer) {
      el.playerStage.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function toggleWatched(epNum) {
    if (state.watched.has(epNum)) {
      state.watched.delete(epNum);
    } else {
      state.watched.add(epNum);
    }
    saveState();
    renderTracker();
    renderActiveDetails();
    renderCatalog();
  }

  function toggleBookmark(epNum) {
    if (state.bookmarks.has(epNum)) {
      state.bookmarks.delete(epNum);
    } else {
      state.bookmarks.add(epNum);
    }
    saveState();
    renderActiveDetails();
    renderCatalog();
  }

  function markCurrentWatchedAndNext() {
    const idx = getEpIndex(state.currentEp);
    state.watched.add(state.currentEp);
    if (idx >= 0 && idx < episodes.length - 1) {
      state.currentEp = episodes[idx + 1].episode;
    }
    saveState();
    renderAll(true);
  }

  function playRandomEpisode({ unwatchedOnly = false } = {}) {
    let pool = unwatchedOnly
      ? episodes.filter((e) => !state.watched.has(e.episode))
      : episodes;

    if (pool.length === 0) {
      pool = episodes;
    }
    if (pool.length > 1) {
      pool = pool.filter((e) => e.episode !== state.currentEp);
    }
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) {
      selectEpisode(pick.episode, { scrollToPlayer: true, autoplay: true });
    }
  }

  function renderTracker() {
    const ep = getCurrentEpisode();
    if (!ep) return;

    const total = episodes.length;
    const watchedCount = episodes.filter((e) => state.watched.has(e.episode)).length;
    const pct = total ? Math.round((watchedCount / total) * 100) : 0;

    el.whereAmIText.textContent = `Currently on Ep ${ep.episode}`;
    el.trackerHeadline.textContent = `Currently on Episode ${ep.episode} of 300`;
    el.trackerSubline.textContent = `${ep.title} • ${ep.arc} (${ep.duration})`;

    el.progressFill.style.width = `${pct}%`;
    el.progressCount.textContent = `${watchedCount} / ${total} episodes watched`;
    el.progressPercent.textContent = `${pct}%`;
  }

  function renderPlayer(autoplay = false) {
    const ep = getCurrentEpisode();
    if (!ep) return;

    if (ep.source === 'zee5') {
      el.ytPlayer.classList.add('hidden');
      el.ytPlayer.src = '';
      el.ytPlayer.dataset.videoId = '';
      el.zee5PlayerCard.classList.remove('hidden');
      el.zee5Thumb.src = ep.thumbnail;
      el.zee5CardTitle.textContent = `Episode ${ep.episode}: ${ep.title}`;
      el.zee5PlayBtn.href = ep.watchUrl;

      el.openExternalLink.href = ep.watchUrl;
      el.openExternalLink.textContent = 'Open on ZEE5 ↗';
      el.openExternalLink.classList.remove('btn-youtube');
      el.openExternalLink.classList.add('btn-zee5');
      el.embedHint.innerHTML = 'This episode is hosted on <strong>ZEE5</strong> (free, no sign-in required) and opens in a new tab.';
    } else {
      el.zee5PlayerCard.classList.add('hidden');
      el.ytPlayer.classList.remove('hidden');
      const targetSrc = `https://www.youtube.com/embed/${ep.videoId}?rel=0${autoplay ? '&autoplay=1' : ''}`;
      if (el.ytPlayer.dataset.videoId !== ep.videoId || autoplay) {
        el.ytPlayer.src = targetSrc;
        el.ytPlayer.dataset.videoId = ep.videoId;
      }

      el.openExternalLink.href = ep.watchUrl;
      el.openExternalLink.textContent = 'Open on YouTube ↗';
      el.openExternalLink.classList.remove('btn-zee5');
      el.openExternalLink.classList.add('btn-youtube');
      el.embedHint.innerHTML = 'Tip: If a YouTube video says "Video unavailable" inside the embed due to channel restrictions, click <strong>Open on YouTube ↗</strong> to watch it directly.';
    }

    const idx = getEpIndex(ep.episode);
    el.prevEpBtn.disabled = idx <= 0;
    el.nextEpBtn.disabled = idx >= episodes.length - 1;
  }

  function renderActiveDetails() {
    const ep = getCurrentEpisode();
    if (!ep) return;

    el.activeEpBadge.textContent = `EP ${ep.episode}`;
    el.activeArcBadge.textContent = ep.arc;
    el.activeDurationBadge.textContent = ep.duration;
    el.activeTitle.textContent = ep.title;
    el.activeRawTitle.textContent = ep.rawTitle;
    el.activeSummary.textContent = ep.summary;

    const isWatched = state.watched.has(ep.episode);
    el.toggleWatchedBtn.textContent = isWatched ? '✓ Watched' : '✓ Mark Watched';
    el.toggleWatchedBtn.classList.toggle('active-state', isWatched);

    const isBookmarked = state.bookmarks.has(ep.episode);
    el.toggleBookmarkBtn.textContent = isBookmarked ? '★ Bookmarked' : '☆ Bookmark';
    el.toggleBookmarkBtn.classList.toggle('bookmarked-state', isBookmarked);

    el.personalNoteInput.value = state.notes[ep.episode] || '';
    el.noteSavedStatus.textContent = '';
  }

  function getFilteredEpisodes() {
    const q = state.search.trim().toLowerCase();
    return episodes.filter((ep) => {
      if (state.filter === 'watched' && !state.watched.has(ep.episode)) return false;
      if (state.filter === 'unwatched' && state.watched.has(ep.episode)) return false;
      if (state.filter === 'bookmarked' && !state.bookmarks.has(ep.episode)) return false;
      if (state.source !== 'all' && ep.source !== state.source) return false;
      if (state.arc !== 'all' && ep.arc !== state.arc) return false;

      if (q) {
        const hay = `${ep.episode} ep ${ep.episode} ${ep.title} ${ep.rawTitle} ${ep.summary} ${ep.arc} ${state.notes[ep.episode] || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderCatalog() {
    const watchedCount = episodes.filter((e) => state.watched.has(e.episode)).length;
    el.countAll.textContent = String(episodes.length);
    el.countUnwatched.textContent = String(episodes.length - watchedCount);
    el.countWatched.textContent = String(watchedCount);
    el.countBookmarked.textContent = String(
      episodes.filter((e) => state.bookmarks.has(e.episode)).length
    );

    const list = getFilteredEpisodes();
    el.episodeGrid.innerHTML = '';

    if (list.length === 0) {
      el.emptyState.classList.remove('hidden');
      return;
    }
    el.emptyState.classList.add('hidden');

    const frag = document.createDocumentFragment();
    for (const ep of list) {
      const isCurrent = ep.episode === state.currentEp;
      const isWatched = state.watched.has(ep.episode);
      const isBookmarked = state.bookmarks.has(ep.episode);

      const card = document.createElement('article');
      card.className = `ep-card${isCurrent ? ' is-current' : ''}${isWatched ? ' is-watched' : ''}`;
      card.dataset.episode = String(ep.episode);

      const statusHtml = isCurrent
        ? '<span class="thumb-status current">CURRENT</span>'
        : isWatched
          ? '<span class="thumb-status watched">✓ WATCHED</span>'
          : '';

      const isZ5 = ep.source === 'zee5';
      const sourceTag = isZ5
        ? '<span class="source-tag z5">ZEE5</span>'
        : '<span class="source-tag yt">YT</span>';

      card.innerHTML = `
        <div class="thumb-wrap" data-play="${ep.episode}">
          <img src="${ep.thumbnail}" alt="Episode ${ep.episode} thumbnail" loading="lazy" />
          <span class="thumb-ep">EP ${ep.episode}</span>
          <span class="thumb-dur">${ep.duration}</span>
          ${statusHtml}
        </div>
        <div class="ep-body">
          <div class="ep-arc">${ep.arc}${sourceTag}${isBookmarked ? ' • ★' : ''}</div>
          <h3 class="ep-title">${escapeHtml(ep.title)}</h3>
          <p class="ep-summary">${escapeHtml(ep.summary)}</p>
          <div class="ep-actions">
            <div class="ep-actions-left">
              <button class="btn btn-sm btn-accent" data-play="${ep.episode}">▶ Play</button>
              <button class="btn btn-sm btn-secondary ${isWatched ? 'active-state' : ''}" data-watch="${ep.episode}" title="Toggle watched">
                ${isWatched ? '✓' : 'Mark ✓'}
              </button>
            </div>
            <a class="btn btn-sm btn-ghost" href="${ep.watchUrl}" target="_blank" rel="noopener noreferrer">
              ${isZ5 ? 'ZEE5 ↗' : 'YouTube ↗'}
            </a>
          </div>
        </div>
      `;
      frag.appendChild(card);
    }
    el.episodeGrid.appendChild(frag);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function populateArcFilter() {
    const arcs = [...new Set(episodes.map((e) => e.arc))];
    for (const arc of arcs) {
      const opt = document.createElement('option');
      opt.value = arc;
      opt.textContent = arc;
      el.arcFilter.appendChild(opt);
    }
  }

  function renderAll(autoplay = false) {
    renderTracker();
    renderPlayer(autoplay);
    renderActiveDetails();
    renderCatalog();
  }

  function bindEvents() {
    el.whereAmIBtn.addEventListener('click', () => {
      el.playerStage.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    el.randomAnyBtn.addEventListener('click', () => playRandomEpisode({ unwatchedOnly: false }));
    el.randomUnwatchedBtn.addEventListener('click', () => playRandomEpisode({ unwatchedOnly: true }));
    el.shuffleNextBtn.addEventListener('click', () => playRandomEpisode({ unwatchedOnly: false }));

    el.completeAndNextBtn.addEventListener('click', markCurrentWatchedAndNext);

    el.prevEpBtn.addEventListener('click', () => {
      const idx = getEpIndex(state.currentEp);
      if (idx > 0) selectEpisode(episodes[idx - 1].episode, { autoplay: true });
    });

    el.nextEpBtn.addEventListener('click', () => {
      const idx = getEpIndex(state.currentEp);
      if (idx >= 0 && idx < episodes.length - 1) {
        selectEpisode(episodes[idx + 1].episode, { autoplay: true });
      }
    });

    el.toggleWatchedBtn.addEventListener('click', () => toggleWatched(state.currentEp));
    el.toggleBookmarkBtn.addEventListener('click', () => toggleBookmark(state.currentEp));

    el.jumpForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const target = Number(el.jumpInput.value);
      if (!target) return;
      const exact = episodes.find((ep) => ep.episode === target);
      if (exact) {
        selectEpisode(exact.episode, { scrollToPlayer: true, autoplay: true });
        el.jumpInput.value = '';
      } else {
        // Find nearest available episode
        const nearest = episodes.reduce((best, curr) =>
          Math.abs(curr.episode - target) < Math.abs(best.episode - target) ? curr : best
        );
        if (nearest) {
          alert(`Episode ${target} was not uploaded on YouTube. Jumping to nearest available: Episode ${nearest.episode}.`);
          selectEpisode(nearest.episode, { scrollToPlayer: true, autoplay: true });
        }
      }
    });

    let noteTimer = null;
    el.personalNoteInput.addEventListener('input', () => {
      const epNum = state.currentEp;
      const val = el.personalNoteInput.value;
      if (val.trim()) {
        state.notes[epNum] = val;
      } else {
        delete state.notes[epNum];
      }
      clearTimeout(noteTimer);
      noteTimer = setTimeout(() => {
        saveState();
        el.noteSavedStatus.textContent = 'Saved ✓';
      }, 250);
    });

    el.searchInput.addEventListener('input', (e) => {
      state.search = e.target.value;
      renderCatalog();
    });

    el.sourceFilter.addEventListener('change', (e) => {
      state.source = e.target.value;
      renderCatalog();
    });

    el.arcFilter.addEventListener('change', (e) => {
      state.arc = e.target.value;
      renderCatalog();
    });

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.filter = btn.dataset.filter;
        renderCatalog();
      });
    });

    el.clearFiltersBtn.addEventListener('click', () => {
      state.search = '';
      state.source = 'all';
      state.arc = 'all';
      state.filter = 'all';
      el.searchInput.value = '';
      el.sourceFilter.value = 'all';
      el.arcFilter.value = 'all';
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.filter === 'all'));
      renderCatalog();
    });

    el.episodeGrid.addEventListener('click', (e) => {
      const playEl = e.target.closest('[data-play]');
      if (playEl) {
        selectEpisode(Number(playEl.dataset.play), { scrollToPlayer: true, autoplay: true });
        return;
      }
      const watchEl = e.target.closest('[data-watch]');
      if (watchEl) {
        toggleWatched(Number(watchEl.dataset.watch));
      }
    });

    el.exportProgressBtn.addEventListener('click', () => {
      const payload = {
        currentEp: state.currentEp,
        watched: [...state.watched],
        bookmarks: [...state.bookmarks],
        notes: state.notes,
        exportedAt: new Date().toISOString(),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'dil-dosti-duniyadari-progress.json';
      a.click();
      URL.revokeObjectURL(url);
    });

    el.importProgressInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const data = JSON.parse(await file.text());
        if (data.currentEp) state.currentEp = Number(data.currentEp);
        if (Array.isArray(data.watched)) state.watched = new Set(data.watched);
        if (Array.isArray(data.bookmarks)) state.bookmarks = new Set(data.bookmarks);
        if (data.notes && typeof data.notes === 'object') state.notes = data.notes;
        saveState();
        renderAll(false);
        alert('Progress imported successfully!');
      } catch {
        alert('Invalid progress JSON file.');
      }
      e.target.value = '';
    });

    el.resetProgressBtn.addEventListener('click', () => {
      if (!confirm('Reset your current episode, watched history, bookmarks, and notes?')) return;
      state.currentEp = episodes[0]?.episode || 1;
      state.watched.clear();
      state.bookmarks.clear();
      state.notes = {};
      saveState();
      renderAll(false);
    });
  }

  async function init() {
    if (Array.isArray(window.EPISODES_DATA)) {
      episodes = window.EPISODES_DATA;
    } else {
      const res = await fetch('data/episodes.json');
      episodes = await res.json();
    }
    loadState();
    populateArcFilter();
    bindEvents();
    renderAll(false);
  }

  init();
})();
