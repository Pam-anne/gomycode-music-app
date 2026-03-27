// ---------------- ELEMENTS ----------------
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const viewFavsBtn = document.getElementById('viewFavsBtn');
const resultsGrid = document.getElementById('resultsGrid');
const sectionTitle = document.getElementById('sectionTitle');
const themeToggle = document.getElementById('themeToggle');
const themeIcon = document.getElementById('themeIcon');
const backBtn = document.getElementById('backBtn');
const forwardBtn = document.getElementById('forwardBtn');

// ---------------- API ----------------
const API_URL = "https://corsproxy.io/?https://api.deezer.com/search/track?q=";
const CHART_URL = "https://corsproxy.io/?https://api.deezer.com/chart/0/tracks";

// ---------------- STATE ----------------
let favorites = JSON.parse(localStorage.getItem('beatstream_favs')) || [];
let recentSearches = JSON.parse(localStorage.getItem('recent_searches')) || [];

let currentPage = 0;
let currentQuery = "";
let currentAudio = null;

let historyStack = [];
let forwardStack = [];

// ---------------- THEME ----------------
function initTheme() {
    if (localStorage.theme === 'dark') {
        document.documentElement.classList.add('dark');
        themeIcon.innerText = '☀️';
    } else {
        document.documentElement.classList.remove('dark');
        themeIcon.innerText = '🌙';
    }
}

themeToggle.addEventListener('click', () => {
    document.documentElement.classList.toggle('dark');
    const isDark = document.documentElement.classList.contains('dark');
    localStorage.theme = isDark ? 'dark' : 'light';
    themeIcon.innerText = isDark ? '☀️' : '🌙';
});

// ---------------- AUDIO ----------------
function handleAudioPlay(audioElement) {
    if (currentAudio && currentAudio !== audioElement) {
        currentAudio.pause();
    }
    currentAudio = audioElement;
}

// ---------------- LOADER ----------------
function showLoader() {
    resultsGrid.innerHTML = `
        <div class="col-span-full flex justify-center py-10">
            <div class="animate-spin h-12 w-12 border-t-4 border-purple-500 rounded-full"></div>
        </div>
    `;
}

// ---------------- HISTORY ----------------
function saveState(title, data) {
    historyStack.push({ title, data });
    forwardStack = [];
    updateNavButtons();
}

function updateNavButtons() {
    backBtn.disabled = historyStack.length <= 1;
    forwardBtn.disabled = forwardStack.length === 0;
}

// ---------------- RENDER ----------------
function renderCards(songs, append = false) {
    if (!append) resultsGrid.innerHTML = "";

    if (!songs.length) {
        resultsGrid.innerHTML = `<p class="col-span-full text-center text-gray-500">No results found 😢</p>`;
        return;
    }

    songs.forEach(song => {
        const isFav = favorites.some(f => f.id === song.id);

        const card = document.createElement('div');
        card.className = "music-card bg-white dark:bg-slate-800 p-4 rounded-xl shadow-md flex flex-col";

        card.innerHTML = `
            <img src="${song.album.cover_medium}" class="w-full h-48 object-cover rounded-lg mb-3">

            <h3 class="font-bold truncate">${song.title}</h3>

            <p onclick='openArtistModal(${JSON.stringify(song.artist)})'
               class="cursor-pointer text-sm text-purple-500 mb-2">
               ${song.artist.name}
            </p>

            <audio controls class="w-full mb-3" onplay="handleAudioPlay(this)">
                <source src="${song.preview}" type="audio/mpeg">
            </audio>

            <div class="flex justify-between items-center">
                <button onclick="toggleFavorite(${song.id})"
                    class="${isFav ? 'text-red-500' : 'text-gray-400'} text-lg">
                    ❤️
                </button>

                <a href="${song.link}" target="_blank" class="text-blue-500 text-sm">
                    Full →
                </a>
            </div>
        `;

        card.dataset.song = JSON.stringify(song);
        resultsGrid.appendChild(card);
    });

    // Load More
    if (currentQuery && !document.getElementById('loadMoreBtn')) {
        const btn = document.createElement('button');
        btn.id = "loadMoreBtn";
        btn.innerText = "Load More";
        btn.className = "col-span-full bg-purple-600 text-white py-2 rounded-lg mt-4";
        btn.onclick = loadMore;
        resultsGrid.appendChild(btn);
    }
}

// ---------------- SEARCH ----------------
async function searchMusic() {
    const query = searchInput.value.trim();
    if (!query) return;

    currentQuery = query;
    currentPage = 0;

    sectionTitle.innerText = `Results for "${query}"`;
    showLoader();

    // recent searches
    if (!recentSearches.includes(query)) {
        recentSearches.unshift(query);
        if (recentSearches.length > 5) recentSearches.pop();
        localStorage.setItem('recent_searches', JSON.stringify(recentSearches));
        displayRecentSearches();
    }

    try {
        const res = await fetch(`${API_URL}${query}&index=0`);
        const data = await res.json();

        window.lastResults = data.data;
        renderCards(data.data);

        saveState(sectionTitle.innerText, data.data);

    } catch {
        resultsGrid.innerHTML = `<p class="text-red-500">Error loading data</p>`;
    }
}

// ---------------- LOAD MORE ----------------
async function loadMore() {
    currentPage += 25;
    showLoader();

    try {
        const res = await fetch(`${API_URL}${currentQuery}&index=${currentPage}`);
        const data = await res.json();

        renderCards(data.data, true);

    } catch (err) {
        console.error(err);
    }
}

// ---------------- FAVORITES ----------------
function toggleFavorite(id) {
    let song;

    document.querySelectorAll('.music-card').forEach(card => {
        const data = JSON.parse(card.dataset.song);
        if (data.id === id) song = data;
    });

    const index = favorites.findIndex(f => f.id === id);

    index > -1 ? favorites.splice(index, 1) : favorites.push(song);

    localStorage.setItem('beatstream_favs', JSON.stringify(favorites));

    renderCards(window.lastResults || []);
}

// ---------------- RECENT ----------------
function displayRecentSearches() {
    const container = document.getElementById('recentSearches');
    if (!container) return;

    container.innerHTML = recentSearches.map(q =>
        `<span onclick="searchFromHistory('${q}')" 
        class="cursor-pointer text-purple-500 mr-2">${q}</span>`
    ).join('');
}

function searchFromHistory(query) {
    searchInput.value = query;
    searchMusic();
}

// ---------------- MODAL ----------------
function openArtistModal(artist) {
    const modal = document.getElementById('artistModal');
    const content = document.getElementById('artistContent');

    content.innerHTML = `
        <img src="${artist.picture_medium}" class="w-32 h-32 rounded-full mx-auto mb-4">
        <h2 class="text-xl font-bold text-center">${artist.name}</h2>
    `;

    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function closeModal() {
    document.getElementById('artistModal').classList.add('hidden');
}

// ---------------- TOP CHARTS ----------------
async function loadTopCharts() {
    sectionTitle.innerText = "🔥 Top Charts";
    showLoader();

    try {
        const res = await fetch(CHART_URL);
        const data = await res.json();

        window.lastResults = data.data;
        renderCards(data.data);

        saveState(sectionTitle.innerText, data.data);

    } catch {
        resultsGrid.innerHTML = `<p>Error loading charts</p>`;
    }
}

// ---------------- NAVIGATION ----------------
backBtn.addEventListener('click', () => {
    if (historyStack.length > 1) {
        const current = historyStack.pop();
        forwardStack.push(current);

        const prev = historyStack[historyStack.length - 1];
        sectionTitle.innerText = prev.title;
        renderCards(prev.data);

        updateNavButtons();
    }
});

forwardBtn.addEventListener('click', () => {
    if (forwardStack.length > 0) {
        const next = forwardStack.pop();
        historyStack.push(next);

        sectionTitle.innerText = next.title;
        renderCards(next.data);

        updateNavButtons();
    }
});

// ---------------- EVENTS ----------------
searchBtn.addEventListener('click', searchMusic);
searchInput.addEventListener('keypress', e => e.key === 'Enter' && searchMusic());

viewFavsBtn.addEventListener('click', () => {
    sectionTitle.innerText = "Your Favorites";
    renderCards(favorites);
    saveState("Your Favorites", favorites);
});

// ---------------- INIT ----------------
initTheme();
displayRecentSearches();
loadTopCharts();