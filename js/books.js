/* =========================================================
   Books page logic. Runs only on books.html.
   ========================================================= */

let books = Store.getBooks();
let records = Store.getRecords();
let selectedBookIds = new Set();
let bookView = localStorage.getItem('lms-book-view') || 'table';

function persist() {
    Store.saveBooks(books);
    Store.saveRecords(records);
}

function populateGenreOptions() {
    const modalSelect = document.getElementById('f-genre');
    modalSelect.innerHTML = GENRES.map(g => `<option>${g}</option>`).join('');

    const genresInUse = [...new Set(books.map(b => b.genre))].sort();
    const filterSelect = document.getElementById('book-genre-filter');
    const current = filterSelect.value;
    filterSelect.innerHTML = '<option value="">All genres</option>' + genresInUse.map(g => `<option value="${g}">${g}</option>`).join('');
    filterSelect.value = current;
}

let editingBookId = null;

function getFiltered() {
    const query = document.getElementById('book-search').value.trim().toLowerCase();
    const genreFilter = document.getElementById('book-genre-filter').value;
    return books.filter(b =>
        (b.title.toLowerCase().includes(query) || b.author.toLowerCase().includes(query)) &&
        (!genreFilter || b.genre === genreFilter)
    );
}

function renderBooks() {
    const filtered = getFiltered();
    renderBooksTable(filtered);
    renderBooksGrid(filtered);
    document.getElementById('books-empty').style.display = filtered.length ? 'none' : 'block';
    updateBulkBar();
}

function renderBooksTable(filtered) {
    const tbody = document.getElementById('books-tbody');
    tbody.innerHTML = filtered.map(b => {
        const avg = Store.avgRating(b.id);
        const count = Store.ratingCount(b.id);
        return `
        <tr>
            <td class="checkbox-col"><input type="checkbox" class="book-check" data-id="${b.id}" ${selectedBookIds.has(b.id) ? 'checked' : ''}></td>
            <td><div class="book-title-cell">${coverMarkup(b, 'table-cover')}<a href="book-detail.html?id=${b.id}"><strong>${b.title}</strong></a></div></td>
            <td>${b.author}</td>
            <td>${b.genre}</td>
            <td>${starRating(avg, count)}</td>
            <td>${badgeFor(b.status)}</td>
            <td><div class="row-actions">
                <button class="icon-btn" title="Edit" onclick="openBookModal(${b.id})">${icon('edit')}</button>
                <button class="icon-btn danger" title="Delete" onclick="deleteBook(${b.id})">${icon('trash')}</button>
            </div></td>
        </tr>
    `;
    }).join('');

    document.querySelectorAll('.book-check').forEach(cb => {
        cb.addEventListener('change', () => {
            const id = parseInt(cb.dataset.id);
            if (cb.checked) selectedBookIds.add(id); else selectedBookIds.delete(id);
            updateBulkBar();
        });
    });
    const selectAll = document.getElementById('books-select-all');
    selectAll.checked = filtered.length > 0 && filtered.every(b => selectedBookIds.has(b.id));
}

function renderBooksGrid(filtered) {
    const grid = document.getElementById('books-grid-view');
    grid.innerHTML = filtered.map(b => {
        const avg = Store.avgRating(b.id);
        return `
        <a class="book-card" href="book-detail.html?id=${b.id}">
            ${coverMarkup(b, 'cover')}
            <div class="body">
                <div class="book-card-title">${b.title}</div>
                <div class="book-meta">${b.author}</div>
                <div class="book-meta">${b.genre}</div>
                <div class="book-card-foot">${starRating(avg)} ${badgeFor(b.status)}</div>
            </div>
        </a>`;
    }).join('');
}

function updateBulkBar() {
    const bar = document.getElementById('bulk-bar');
    bar.classList.toggle('active', selectedBookIds.size > 0);
    document.getElementById('bulk-count').textContent = selectedBookIds.size;
}

function setBookView(view) {
    bookView = view;
    localStorage.setItem('lms-book-view', view);
    document.getElementById('books-table-view').style.display = view === 'table' ? 'block' : 'none';
    document.getElementById('books-grid-view').style.display = view === 'grid' ? 'grid' : 'none';
    document.getElementById('view-table-btn').classList.toggle('active', view === 'table');
    document.getElementById('view-grid-btn').classList.toggle('active', view === 'grid');
}

function openBookModal(bookId) {
    editingBookId = bookId || null;
    const titleEl = document.getElementById('book-modal-title');
    const saveBtn = document.getElementById('book-save-btn');

    if (editingBookId) {
        const book = books.find(b => b.id === editingBookId);
        titleEl.textContent = 'Edit book';
        saveBtn.textContent = 'Save changes';
        document.getElementById('f-title').value = book.title;
        document.getElementById('f-author').value = book.author;
        document.getElementById('f-genre').value = book.genre;
        document.getElementById('f-isbn').value = book.isbn;
        document.getElementById('f-cover').value = book.cover || '';
    } else {
        titleEl.textContent = 'Add a book';
        saveBtn.textContent = 'Save book';
        document.getElementById('f-title').value = '';
        document.getElementById('f-author').value = '';
        document.getElementById('f-isbn').value = '';
        document.getElementById('f-cover').value = '';
    }
    updateCoverPreview();
    document.getElementById('book-modal').classList.add('active');
}

function updateCoverPreview() {
    const book = {
        title: document.getElementById('f-title').value.trim() || '?',
        isbn: document.getElementById('f-isbn').value.trim(),
        cover: document.getElementById('f-cover').value.trim()
    };
    document.getElementById('cover-preview-row').innerHTML =
        `<span class="preview-label">Preview:</span>${coverMarkup(book, 'table-cover')}`;
}

function saveBook() {
    const title = document.getElementById('f-title').value.trim();
    const author = document.getElementById('f-author').value.trim();
    const genre = document.getElementById('f-genre').value;
    const isbn = document.getElementById('f-isbn').value.trim() || '—';
    const cover = document.getElementById('f-cover').value.trim();
    if (!title || !author) { showToast('Please enter at least a title and author.', 'danger'); return; }

    if (editingBookId) {
        const book = books.find(b => b.id === editingBookId);
        Object.assign(book, { title, author, genre, isbn });
        if (cover) book.cover = cover; else delete book.cover;
        showToast(`"${title}" updated.`);
    } else {
        const newId = books.length ? Math.max(...books.map(b => b.id)) + 1 : 1;
        const newBook = { id: newId, title, author, genre, isbn, status: 'available' };
        if (cover) newBook.cover = cover;
        books.push(newBook);
        showToast(`"${title}" added to the collection.`);
    }

    persist();
    closeModal('book-modal');
    populateGenreOptions();
    renderBooks();
    editingBookId = null;
}

function deleteBook(id) {
    const book = books.find(b => b.id === id);
    books = books.filter(b => b.id !== id);
    records = records.filter(r => r.bookId !== id);
    selectedBookIds.delete(id);
    persist();
    populateGenreOptions();
    renderBooks();
    showToast(`"${book ? book.title : 'Book'}" removed.`, 'danger');
}

function bulkDeleteBooks() {
    const n = selectedBookIds.size;
    if (!n) return;
    books = books.filter(b => !selectedBookIds.has(b.id));
    records = records.filter(r => !selectedBookIds.has(r.bookId));
    selectedBookIds.clear();
    persist();
    populateGenreOptions();
    renderBooks();
    showToast(`${n} book${n === 1 ? '' : 's'} removed.`, 'danger');
}

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('search-icon-slot').insertAdjacentHTML('afterbegin', icon('search'));
    document.getElementById('add-book-btn').insertAdjacentHTML('afterbegin', icon('plus'));
    document.getElementById('books-empty').insertAdjacentHTML('afterbegin', icon('bookOff'));
    document.getElementById('view-table-btn').innerHTML = icon('list');
    document.getElementById('view-grid-btn').innerHTML = icon('grid');

    populateGenreOptions();
    setBookView(bookView);
    renderBooks();

    document.getElementById('book-search').addEventListener('input', renderBooks);
    document.getElementById('book-genre-filter').addEventListener('change', renderBooks);
    document.getElementById('view-table-btn').addEventListener('click', () => setBookView('table'));
    document.getElementById('view-grid-btn').addEventListener('click', () => setBookView('grid'));
    document.getElementById('books-select-all').addEventListener('change', e => {
        getFiltered().forEach(b => e.target.checked ? selectedBookIds.add(b.id) : selectedBookIds.delete(b.id));
        renderBooks();
    });
    document.getElementById('bulk-clear-btn').addEventListener('click', () => { selectedBookIds.clear(); renderBooks(); });
    document.getElementById('bulk-delete-btn').addEventListener('click', () => {
        if (confirm(`Delete ${selectedBookIds.size} selected book(s)? This also removes their borrow records.`)) bulkDeleteBooks();
    });
    ['f-title', 'f-isbn', 'f-cover'].forEach(id => document.getElementById(id).addEventListener('input', updateCoverPreview));
});
