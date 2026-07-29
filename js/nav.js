/* =========================================================
   Renders the sidebar brand + nav links on every page and
   highlights whichever page is currently active, based on
   the current file name. Keeping this in one place means
   the nav only needs to be maintained in a single file.
   ========================================================= */

const NAV_ITEMS = [
    { href: 'index.html',   label: 'Dashboard',      icon: 'dashboard' },
    { href: 'books.html',   label: 'Books',           icon: 'book2' },
    { href: 'records.html', label: 'Borrow Records',  icon: 'clipboard' },
    { href: 'reports.html', label: 'Reports',         icon: 'chart' }
];

function currentPage() {
    const path = window.location.pathname.split('/').pop();
    return path === '' ? 'index.html' : path;
}

function renderNav() {
    const brandSlot = document.getElementById('brand-slot');
    const navSlot = document.getElementById('nav-slot');
    if (brandSlot) brandSlot.innerHTML = icon('books') + ' Library Mgmt';

    if (navSlot) {
        const current = currentPage();
        navSlot.innerHTML = NAV_ITEMS.map(item => {
            const active = item.href === current ? ' active' : '';
            return `<a href="${item.href}" class="${active.trim()}">${icon(item.icon)} ${item.label}</a>`;
        }).join('');
    }

    const userSlot = document.getElementById('sidebar-user-slot');
    if (userSlot && typeof currentUserEmail === 'function') {
        const email = currentUserEmail() || '';
        const user = (typeof Store !== 'undefined' && email) ? Store.findUserByEmail(email) : null;
        const displayName = user ? user.name : email;
        const role = user ? user.role : 'Member';
        const initial = displayName ? displayName.charAt(0).toUpperCase() : '?';
        userSlot.innerHTML = `
            <a class="u-link" href="profile.html" title="View profile">
                <div class="avatar">${initial}</div>
                <div class="u-info">
                    <div class="u-email">${displayName}</div>
                    <div class="u-role">${role}</div>
                </div>
            </a>
            <button title="Log out" onclick="logout()">${icon('logout')}</button>
        `;
    }
}

document.addEventListener('DOMContentLoaded', renderNav);
