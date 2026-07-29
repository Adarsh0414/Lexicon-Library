/* =========================================================
   Books page logic. Runs only on books.html.
   ========================================================= */

let books = Store.getBooks();
let records = Store.getRecords();

function persist() {
    Store.saveBooks(books);
    Store.saveRecords(records);
}

function populateGenreOptions() {
    // Modal "genre" select
    const modalSelect = document.getElementById('f-genre');
    modalSelect.innerHTML = GENRES.map(g => `<option>${g}</option>`).join('');

    // Filter dropdown (from genres actually present in the collection)
    const genresInUse = [...new Set(books.map(b => b.genre))].sort();
    const filterSelect = document.getElementById('book-genre-filter');
    const current = filterSelect.value;
    filterSelect.innerHTML = '<option value="">All genres</option>' + genresInUse.map(g => `<option value="${g}">${g}</option>`).join('');
    filterSelect.value = current;
}

let editingBookId = null;

function renderBooks() {
    const query = document.getElementById('book-search').value.trim().toLowerCase();
    const genreFilter = document.getElementById('book-genre-filter').value;
    const tbody = document.getElementById('books-tbody');
    const filtered = books.filter(b =>
        (b.title.toLowerCase().includes(query) || b.author.toLowerCase().includes(query)) &&
        (!genreFilter || b.genre === genreFilter)
    );
    tbody.innerHTML = filtered.map(b => `
        <tr>
            <td><strong>${b.title}</strong></td>
            <td>${b.author}</td>
            <td>${b.genre}</td>
            <td>${b.isbn}</td>
            <td>${badgeFor(b.status)}</td>
            <td><div class="row-actions">
                <button class="icon-btn" title="Edit" onclick="openBookModal(${b.id})">${icon('edit')}</button>
                <button class="icon-btn danger" title="Delete" onclick="deleteBook(${b.id})">${icon('trash')}</button>
            </div></td>
        </tr>
    `).join('');
    document.getElementById('books-empty').style.display = filtered.length ? 'none' : 'block';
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
    } else {
        titleEl.textContent = 'Add a book';
        saveBtn.textContent = 'Save book';
        document.getElementById('f-title').value = '';
        document.getElementById('f-author').value = '';
        document.getElementById('f-isbn').value = '';
    }
    document.getElementById('book-modal').classList.add('active');
}

function saveBook() {
    const title = document.getElementById('f-title').value.trim();
    const author = document.getElementById('f-author').value.trim();
    const genre = document.getElementById('f-genre').value;
    const isbn = document.getElementById('f-isbn').value.trim() || '—';
    if (!title || !author) { showToast('Please enter at least a title and author.', 'danger'); return; }

    if (editingBookId) {
        const book = books.find(b => b.id === editingBookId);
        Object.assign(book, { title, author, genre, isbn });
        showToast(`"${title}" updated.`);
    } else {
        const newId = books.length ? Math.max(...books.map(b => b.id)) + 1 : 1;
        books.push({ id: newId, title, author, genre, isbn, status: 'available' });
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
    persist();
    populateGenreOptions();
    renderBooks();
    showToast(`"${book ? book.title : 'Book'}" removed.`, 'danger');
}

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('search-icon-slot').insertAdjacentHTML('afterbegin', icon('search'));
    document.getElementById('add-book-btn').insertAdjacentHTML('afterbegin', icon('plus'));
    document.getElementById('books-empty').insertAdjacentHTML('afterbegin', icon('bookOff'));

    populateGenreOptions();
    renderBooks();

    document.getElementById('book-search').addEventListener('input', renderBooks);
    document.getElementById('book-genre-filter').addEventListener('change', renderBooks);
});
