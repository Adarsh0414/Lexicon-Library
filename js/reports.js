/* =========================================================
   Reports page logic. Runs only on reports.html.
   ========================================================= */

document.addEventListener('DOMContentLoaded', () => {
    const books = Store.getBooks();
    const records = Store.syncOverdueStatus();
    const dark = document.documentElement.classList.contains('dark');
    const brand = dark ? '#2FA292' : '#0B3D3A'; // brighter teal in dark mode so it never blends into the panel
    const panelColor = dark ? '#142520' : '#FFFFFF';
    const palette = [brand, '#D9A441', '#2E6F95', '#A93226', '#6B8F71', '#8E6C88', '#C08552', '#4E6E58', '#B23A48', '#3E5C76'];
    const gridColor = dark ? 'rgba(255,255,255,0.08)' : '#EEEBE0';

    // ---- Overdue fines ----
    const overdue = records.filter(r => r.status === 'overdue');
    const finesTbody = document.getElementById('fines-tbody');
    let total = 0;
    finesTbody.innerHTML = overdue.map(r => {
        const book = books.find(b => b.id === r.bookId);
        const days = Math.max(0, Math.floor((Date.now() - new Date(r.dueDate).getTime()) / 86400000));
        const fine = fineFor(r);
        total += fine;
        return `<tr><td>${book ? book.title : 'Unknown'}</td><td>${r.borrower}</td><td>${r.dueDate}</td><td>${days}</td><td>₹${fine}</td></tr>`;
    }).join('');
    document.getElementById('fines-table').style.display = overdue.length ? 'table' : 'none';
    document.getElementById('fines-empty').style.display = overdue.length ? 'none' : 'block';
    document.getElementById('fines-total').textContent = '₹' + total;
    document.getElementById('export-fines-btn').innerHTML = icon('download') + ' Export CSV';
    document.getElementById('export-fines-btn').addEventListener('click', () => {
        const rows = overdue.map(r => {
            const book = books.find(b => b.id === r.bookId);
            const days = Math.max(0, Math.floor((Date.now() - new Date(r.dueDate).getTime()) / 86400000));
            return [book ? book.title : 'Unknown', r.borrower, r.dueDate, days, fineFor(r)];
        });
        exportCSV('overdue-fines.csv', ['Book', 'Borrower', 'Due Date', 'Days Late', 'Fine (₹)'], rows);
        showToast('Fines exported to CSV.');
    });

    // ---- Top borrowed books (horizontal bar) ----
    const borrowCountByBook = {};
    records.forEach(r => borrowCountByBook[r.bookId] = (borrowCountByBook[r.bookId] || 0) + 1);
    const topEntries = Object.entries(borrowCountByBook)
        .map(([bookId, count]) => ({ book: books.find(b => b.id == bookId), count }))
        .filter(e => e.book)
        .sort((a, b) => b.count - a.count)
        .slice(0, 7);

    new Chart(document.getElementById('chart-top-books'), {
        type: 'bar',
        data: {
            labels: topEntries.map(e => e.book.title),
            datasets: [{ label: 'Times borrowed', data: topEntries.map(e => e.count), backgroundColor: '#2E6F95', borderRadius: 5 }]
        },
        options: {
            indexAxis: 'y', responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { x: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: gridColor } }, y: { grid: { display: false } } }
        }
    });

    // ---- Record status breakdown (doughnut) ----
    const statusCounts = { borrowed: 0, overdue: 0, returned: 0 };
    records.forEach(r => { if (statusCounts[r.status] !== undefined) statusCounts[r.status]++; });
    new Chart(document.getElementById('chart-record-status'), {
        type: 'doughnut',
        data: {
            labels: ['Borrowed', 'Overdue', 'Returned'],
            datasets: [{ data: [statusCounts.borrowed, statusCounts.overdue, statusCounts.returned], backgroundColor: ['#D9A441', '#A93226', brand], borderColor: panelColor, borderWidth: 3 }]
        },
        options: { responsive: true, maintainAspectRatio: false, cutout: '62%', plugins: { legend: { position: 'bottom', labels: { boxWidth: 12 } } } }
    });

    // ---- Genre popularity (bar) ----
    const genrePopularity = {};
    records.forEach(r => {
        const book = books.find(b => b.id === r.bookId);
        if (book) genrePopularity[book.genre] = (genrePopularity[book.genre] || 0) + 1;
    });
    new Chart(document.getElementById('chart-genre-popularity'), {
        type: 'bar',
        data: {
            labels: Object.keys(genrePopularity),
            datasets: [{ label: 'Times borrowed', data: Object.values(genrePopularity), backgroundColor: palette, borderRadius: 5, maxBarThickness: 42 }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: gridColor } }, x: { grid: { display: false } } }
        }
    });
});
