/* =========================================================
   Book detail page logic. Runs only on book-detail.html.
   ========================================================= */

function getBookIdFromUrl() {
    const params = new URLSearchParams(window.location.search);
    return parseInt(params.get('id'));
}

function renderDetail() {
    const id = getBookIdFromUrl();
    const books = Store.getBooks();
    const book = books.find(b => b.id === id);
    const content = document.getElementById('detail-content');
    document.getElementById('back-link').innerHTML = icon('arrowLeft') + ' Back to Books';

    if (!book) {
        content.innerHTML = `<div class="empty-state">${icon('bookOff')}This book could not be found. It may have been removed.</div>`;
        return;
    }

    document.getElementById('topbar-title').textContent = book.title;
    const avg = Store.avgRating(book.id);
    const count = Store.ratingCount(book.id);
    const email = currentUserEmail();
    const myRating = Store.myRating(book.id, email);
    const reserved = Store.isReserved(email, book.id);
    const records = Store.syncOverdueStatus();
    const history = records.filter(r => r.bookId === book.id).sort((a, b) => (a.borrowDate < b.borrowDate ? 1 : -1));

    content.innerHTML = `
        <div class="detail-hero">
            ${coverMarkup(book, 'detail-cover', 'L')}
            <div class="detail-info">
                <h1>${book.title}</h1>
                <div class="author">by ${book.author}</div>
                <div>${starRating(avg, count)}</div>
                <div class="detail-tags">
                    ${badgeFor(book.status)}
                    <span class="badge badge-returned">${book.genre}</span>
                    <span class="badge badge-returned">ISBN ${book.isbn}</span>
                </div>
                <p class="blurb">${bookBlurb(book)}</p>
                <div class="toolbar">
                    ${book.status === 'borrowed' ? `<button class="btn btn-forest reserve-btn${reserved ? ' reserved' : ''}" id="reserve-btn">${icon(reserved ? 'heartFilled' : 'heart')} ${reserved ? 'Cancel reservation' : 'Reserve this book'}</button>` : ''}
                </div>
            </div>
        </div>

        <div class="panel" style="margin-bottom:20px;">
            <h3>Rate this book</h3>
            <div class="panel-sub">Your rating helps other members discover great reads</div>
            <div class="stars-input" id="rate-input" style="display:flex;">
                ${[1, 2, 3, 4, 5].map(n => `<button class="star-btn${n <= myRating ? ' filled' : ''}" data-val="${n}">★</button>`).join('')}
            </div>
        </div>

        <div class="panel">
            <h3>Borrow history</h3>
            <div class="panel-sub">${history.length} record${history.length === 1 ? '' : 's'} for this book</div>
            ${history.length ? `
            <table>
                <thead><tr><th>Borrower</th><th>Borrow date</th><th>Due date</th><th>Status</th></tr></thead>
                <tbody>
                    ${history.map(r => `<tr><td>${r.borrower}</td><td>${r.borrowDate}</td><td>${r.dueDate}</td><td>${badgeFor(r.status)}</td></tr>`).join('')}
                </tbody>
            </table>` : `<div class="empty-state">${icon('clipboardOff')}No one has borrowed this book yet.</div>`}
        </div>
    `;

    const reserveBtn = document.getElementById('reserve-btn');
    if (reserveBtn) {
        reserveBtn.addEventListener('click', () => {
            const nowReserved = Store.toggleReservation(email, book.id);
            showToast(nowReserved ? `Reserved "${book.title}". We'll flag it when it's back.` : `Reservation cancelled.`);
            renderDetail();
        });
    }

    document.querySelectorAll('#rate-input .star-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            Store.rateBook(book.id, email, parseInt(btn.dataset.val));
            showToast('Thanks for rating!');
            renderDetail();
        });
    });
}

document.addEventListener('DOMContentLoaded', renderDetail);
