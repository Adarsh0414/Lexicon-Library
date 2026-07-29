/* =========================================================
   Reports page logic. Runs only on reports.html.
   ========================================================= */

document.addEventListener('DOMContentLoaded', () => {
    const books = Store.getBooks();
    const records = Store.getRecords();
    const palette = ['#0B3D3A', '#D9A441', '#2E6F95', '#A93226', '#6B8F71', '#8E6C88', '#C08552', '#4E6E58', '#B23A48', '#3E5C76'];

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
            scales: { x: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#EEEBE0' } }, y: { grid: { display: false } } }
        }
    });

    // ---- Record status breakdown (doughnut) ----
    const statusCounts = { borrowed: 0, overdue: 0, returned: 0 };
    records.forEach(r => { if (statusCounts[r.status] !== undefined) statusCounts[r.status]++; });
    new Chart(document.getElementById('chart-record-status'), {
        type: 'doughnut',
        data: {
            labels: ['Borrowed', 'Overdue', 'Returned'],
            datasets: [{ data: [statusCounts.borrowed, statusCounts.overdue, statusCounts.returned], backgroundColor: ['#D9A441', '#A93226', '#0B3D3A'] }]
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
            scales: { y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#EEEBE0' } }, x: { grid: { display: false } } }
        }
    });
});
