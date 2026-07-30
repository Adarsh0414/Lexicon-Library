/* =========================================================
   Dashboard page logic: stat cards, 3 charts and the
   recent activity feed. Runs only on index.html.
   ========================================================= */

function animateCount(el, target) {
    const duration = 700;
    const start = performance.now();
    function step(now) {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.round(eased * target);
        if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
}

document.addEventListener('DOMContentLoaded', () => {
    const books = Store.getBooks();
    const records = Store.syncOverdueStatus();
    const dark = document.documentElement.classList.contains('dark');
    const gridColor = dark ? 'rgba(255,255,255,0.08)' : '#EEEBE0';
    const brand = dark ? '#2FA292' : '#0B3D3A'; // brighter teal in dark mode so it never blends into the panel
    const panelColor = dark ? '#142520' : '#FFFFFF'; // arc border matches the card so slices stay cleanly separated

    // ---- stat card icons ----
    document.getElementById('icon-total').innerHTML = icon('books');
    document.getElementById('icon-available').innerHTML = icon('circleCheck');
    document.getElementById('icon-borrowed').innerHTML = icon('clock');
    document.getElementById('icon-overdue').innerHTML = icon('alert');

    // ---- stat numbers (animated count-up) ----
    animateCount(document.getElementById('stat-total'), books.length);
    animateCount(document.getElementById('stat-available'), books.filter(b => b.status === 'available').length);
    animateCount(document.getElementById('stat-borrowed'), books.filter(b => b.status === 'borrowed').length);
    animateCount(document.getElementById('stat-overdue'), records.filter(r => r.status === 'overdue').length);

    // ---- Books by genre (bar) ----
    const genreCounts = {};
    books.forEach(b => genreCounts[b.genre] = (genreCounts[b.genre] || 0) + 1);
    new Chart(document.getElementById('chart-genre'), {
        type: 'bar',
        data: {
            labels: Object.keys(genreCounts),
            datasets: [{ label: 'Books', data: Object.values(genreCounts), backgroundColor: brand, borderRadius: 5, maxBarThickness: 34 }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: gridColor } }, x: { grid: { display: false } } }
        }
    });

    // ---- Book status (pie) ----
    const available = books.filter(b => b.status === 'available').length;
    const borrowed = books.filter(b => b.status === 'borrowed').length;
    new Chart(document.getElementById('chart-status'), {
        type: 'pie',
        data: { labels: ['Available', 'Borrowed'], datasets: [{ data: [available, borrowed], backgroundColor: [brand, '#D9A441'], borderColor: panelColor, borderWidth: 3 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { boxWidth: 12 } } } }
    });

    // ---- Borrow trend (line) ----
    const monthCounts = {};
    records.forEach(r => {
        const m = r.borrowDate.slice(0, 7);
        monthCounts[m] = (monthCounts[m] || 0) + 1;
    });
    const sortedMonths = Object.keys(monthCounts).sort();
    const monthLabels = sortedMonths.map(m => {
        const [y, mo] = m.split('-');
        return new Date(y, mo - 1).toLocaleString(undefined, { month: 'short', year: '2-digit' });
    });
    new Chart(document.getElementById('chart-trend'), {
        type: 'line',
        data: {
            labels: monthLabels,
            datasets: [{
                label: 'Borrows', data: sortedMonths.map(m => monthCounts[m]),
                borderColor: '#D9A441', backgroundColor: 'rgba(217,164,65,0.15)',
                fill: true, tension: 0.35, pointBackgroundColor: brand, pointRadius: 4
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: gridColor } }, x: { grid: { display: false } } }
        }
    });

    // ---- Recent activity ----
    const sorted = [...records].sort((a, b) => new Date(b.borrowDate) - new Date(a.borrowDate)).slice(0, 6);
    const list = document.getElementById('activity-list');
    list.innerHTML = sorted.map(r => {
        const book = books.find(b => b.id === r.bookId);
        const isReturned = r.status === 'returned';
        return `
        <li>
            <div class="a-icon" style="background:${isReturned ? '#E1F0EA' : '#FCEFDC'}; color:${isReturned ? '#146C43' : '#B8862E'};">
                ${icon(isReturned ? 'undo' : 'upload')}
            </div>
            <div class="a-text"><b>${r.borrower}</b> ${isReturned ? 'returned' : 'borrowed'} <b>${book ? book.title : 'a book'}</b></div>
            <div class="a-time">${r.borrowDate}</div>
        </li>`;
    }).join('');
});
