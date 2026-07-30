/* =========================================================
   Shared "app chrome" enhancements, loaded on every signed-in
   page after nav.js: dark mode, a docked quick-toolbar
   (search / notifications / theme), a command palette, and a
   keyboard-shortcuts overlay. Kept in one file so every page
   gets the same behaviour without repeating markup.
   ========================================================= */

const NAV_PAGES = [
    { href: 'index.html',   label: 'Dashboard',      icon: 'dashboard' },
    { href: 'books.html',   label: 'Books',           icon: 'book2' },
    { href: 'records.html', label: 'Borrow Records',  icon: 'clipboard' },
    { href: 'reports.html', label: 'Reports',         icon: 'chart' },
    { href: 'profile.html', label: 'My Profile',      icon: 'user' }
];

/* ---------------- Dark mode ---------------- */
function isDark() { return document.documentElement.classList.contains('dark'); }
function setDark(on) {
    document.documentElement.classList.toggle('dark', on);
    localStorage.setItem('lms-theme', on ? 'dark' : 'light');
    const btn = document.getElementById('qt-theme');
    if (btn) btn.innerHTML = icon(on ? 'sun' : 'moon');
    if (typeof Chart !== 'undefined') {
        Chart.defaults.color = on ? '#93A8A3' : '#6b6b63';
        Chart.defaults.borderColor = on ? '#24403A' : '#EEEBE0';
        Object.values(Chart.instances || {}).forEach(c => c.update());
    }
}
function toggleDark() { setDark(!isDark()); }

/* ---------------- Docked quick-toolbar ---------------- */
function buildQuickToolbar() {
    const heroEl = document.querySelector('.hero');
    const dateEl = document.getElementById('topbar-date');

    const bar = document.createElement('div');
    bar.className = heroEl ? 'quick-toolbar quick-toolbar-hero' : 'quick-toolbar';
    bar.innerHTML = `
        <button class="qt-btn" id="qt-search" title="Search everything (Ctrl+K)">${icon('search')}</button>
        <button class="qt-btn" id="qt-bell" title="Notifications">${icon('bell')}<span class="qt-dot" id="qt-dot" hidden></span></button>
        <button class="qt-btn" id="qt-theme" title="Toggle dark mode">${icon(isDark() ? 'sun' : 'moon')}</button>
    `;

    if (heroEl) {
        // Contained inside the hero (relative + overflow:hidden), so it
        // scrolls away with the hero instead of floating over content below.
        heroEl.appendChild(bar);
    } else if (dateEl && dateEl.parentElement) {
        // Docked next to the date inside the page's sticky topbar, so it
        // never drifts over panels while scrolling.
        const wrap = document.createElement('div');
        wrap.className = 'topbar-right';
        dateEl.parentElement.insertBefore(wrap, dateEl);
        wrap.appendChild(dateEl);
        wrap.appendChild(bar);
    } else {
        document.body.appendChild(bar);
    }

    document.getElementById('qt-search').addEventListener('click', openPalette);
    document.getElementById('qt-theme').addEventListener('click', toggleDark);
    document.getElementById('qt-bell').addEventListener('click', toggleNotifPanel);
}

/* ---------------- Notifications ---------------- */
function buildNotifData() {
    const email = typeof currentUserEmail === 'function' ? currentUserEmail() : null;
    const books = Store.getBooks();
    const records = Store.syncOverdueStatus();
    const overdue = records.filter(r => r.status === 'overdue');
    const reservedIds = email ? Store.myReservations(email) : [];
    const ready = reservedIds
        .map(id => books.find(b => b.id === id))
        .filter(b => b && b.status === 'available');
    return { overdue, ready, books };
}

function toggleNotifPanel() {
    const existing = document.getElementById('notif-panel');
    if (existing) { existing.remove(); return; }
    const { overdue, ready } = buildNotifData();
    const panel = document.createElement('div');
    panel.id = 'notif-panel';
    panel.className = 'notif-panel';
    const readyHtml = ready.length
        ? ready.map(b => `<a class="notif-row" href="book-detail.html?id=${b.id}">${icon('heartFilled')}<span><strong>${b.title}</strong><br>Ready for pickup</span></a>`).join('')
        : '';
    const overdueHtml = overdue.length
        ? overdue.slice(0, 6).map(r => {
            const book = Store.getBooks().find(b => b.id === r.bookId);
            return `<a class="notif-row" href="records.html">${icon('alert')}<span><strong>${book ? book.title : 'A book'}</strong><br>${r.borrower} — overdue since ${r.dueDate}</span></a>`;
        }).join('')
        : '';
    panel.innerHTML = `
        <div class="notif-head">Notifications</div>
        ${readyHtml || overdueHtml ? readyHtml + overdueHtml : `<div class="notif-empty">${icon('circleCheck')} You're all caught up.</div>`}
    `;
    document.body.appendChild(panel);

    // Anchor under the bell button's actual on-screen position, clamped
    // so it never runs off the right/bottom edge of the viewport.
    const bell = document.getElementById('qt-bell');
    const r = bell.getBoundingClientRect();
    const panelWidth = 320;
    let left = r.right - panelWidth;
    left = Math.max(12, Math.min(left, window.innerWidth - panelWidth - 12));
    panel.style.left = left + 'px';
    panel.style.top = Math.min(r.bottom + 8, window.innerHeight - 60) + 'px';

    setTimeout(() => document.addEventListener('click', closeNotifOnOutside), 0);
}
function closeNotifOnOutside(e) {
    const panel = document.getElementById('notif-panel');
    const bell = document.getElementById('qt-bell');
    if (panel && !panel.contains(e.target) && e.target !== bell && !bell.contains(e.target)) {
        panel.remove();
        document.removeEventListener('click', closeNotifOnOutside);
    }
}
function refreshNotifDot() {
    const { overdue, ready } = buildNotifData();
    const dot = document.getElementById('qt-dot');
    if (dot) dot.hidden = (overdue.length + ready.length) === 0;
}

/* ---------------- Command palette (Ctrl/Cmd+K) ---------------- */
function openPalette() {
    if (document.getElementById('cmdk-overlay')) return;
    const overlay = document.createElement('div');
    overlay.id = 'cmdk-overlay';
    overlay.className = 'cmdk-overlay';
    overlay.innerHTML = `
        <div class="cmdk-box">
            <div class="cmdk-input-row">${icon('search')}<input id="cmdk-input" placeholder="Search books, or jump to a page…" autocomplete="off"></div>
            <div class="cmdk-results" id="cmdk-results"></div>
        </div>`;
    document.body.appendChild(overlay);
    overlay.addEventListener('click', e => { if (e.target === overlay) closePalette(); });
    const input = document.getElementById('cmdk-input');
    input.addEventListener('input', () => renderPaletteResults(input.value));
    input.focus();
    renderPaletteResults('');
}
function closePalette() {
    const overlay = document.getElementById('cmdk-overlay');
    if (overlay) overlay.remove();
}
function renderPaletteResults(query) {
    const q = query.trim().toLowerCase();
    const results = document.getElementById('cmdk-results');
    const books = Store.getBooks();
    const pageMatches = NAV_PAGES.filter(p => !q || p.label.toLowerCase().includes(q));
    const bookMatches = books.filter(b => !q || b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)).slice(0, 6);

    let html = '';
    if (pageMatches.length) {
        html += '<div class="cmdk-group">Pages</div>';
        html += pageMatches.map(p => `<a class="cmdk-row" href="${p.href}">${icon(p.icon)}<span>${p.label}</span></a>`).join('');
    }
    if (bookMatches.length) {
        html += '<div class="cmdk-group">Books</div>';
        html += bookMatches.map(b => `<a class="cmdk-row" href="book-detail.html?id=${b.id}">${icon('book2')}<span>${b.title} <span class="cmdk-sub">— ${b.author}</span></span>${badgeFor(b.status)}</a>`).join('');
    }
    if (!html) html = '<div class="cmdk-empty">No matches.</div>';
    results.innerHTML = html;
}

/* ---------------- Keyboard shortcuts overlay ---------------- */
function openShortcuts() {
    if (document.getElementById('shortcuts-overlay')) return;
    const overlay = document.createElement('div');
    overlay.id = 'shortcuts-overlay';
    overlay.className = 'cmdk-overlay';
    overlay.innerHTML = `
        <div class="cmdk-box shortcuts-box">
            <div class="shortcuts-head">Keyboard shortcuts <button class="qt-btn" id="shortcuts-close">${icon('x')}</button></div>
            <div class="shortcuts-row"><kbd>Ctrl</kbd> + <kbd>K</kbd><span>Open search / command palette</span></div>
            <div class="shortcuts-row"><kbd>Ctrl</kbd> + <kbd>D</kbd><span>Toggle dark mode</span></div>
            <div class="shortcuts-row"><kbd>?</kbd><span>Show this help</span></div>
            <div class="shortcuts-row"><kbd>Esc</kbd><span>Close any open panel</span></div>
        </div>`;
    document.body.appendChild(overlay);
    overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
    document.getElementById('shortcuts-close').addEventListener('click', () => overlay.remove());
}

document.addEventListener('keydown', e => {
    const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') { e.preventDefault(); toggleDark(); return; }
    if (e.key === '?' && !typing) { e.preventDefault(); openShortcuts(); return; }
    if (e.key === 'Escape') { closePalette(); document.getElementById('shortcuts-overlay')?.remove(); document.getElementById('notif-panel')?.remove(); }
});

document.addEventListener('DOMContentLoaded', () => {
    buildQuickToolbar();
    refreshNotifDot();
});
