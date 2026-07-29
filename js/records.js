/* =========================================================
   Borrow Records page logic. Runs only on records.html.
   ========================================================= */

let books = Store.getBooks();
let records = Store.getRecords();

function persist() {
    Store.saveBooks(books);
    Store.saveRecords(records);
}

let editingRecordId = null;

function renderRecords() {
    const query = document.getElementById('record-search').value.trim().toLowerCase();
    const statusFilter = document.getElementById('record-status-filter').value;
    const tbody = document.getElementById('records-tbody');
    const filtered = records.filter(r => {
        const book = books.find(b => b.id === r.bookId);
        const bookTitle = book ? book.title.toLowerCase() : '';
        return (bookTitle.includes(query) || r.borrower.toLowerCase().includes(query)) &&
               (!statusFilter || r.status === statusFilter);
    });
    tbody.innerHTML = filtered.map(r => {
        const book = books.find(b => b.id === r.bookId);
        return `
        <tr>
            <td><strong>${book ? book.title : 'Unknown book'}</strong></td>
            <td>${r.borrower}</td>
            <td>${r.borrowDate}</td>
            <td>${r.dueDate}</td>
            <td>${badgeFor(r.status)}</td>
            <td><div class="row-actions">
                ${r.status !== 'returned' ? `<button class="icon-btn" title="Mark as returned" onclick="returnRecord(${r.id})">${icon('checkbox')}</button>` : ''}
                <button class="icon-btn" title="Edit" onclick="openRecordModal(${r.id})">${icon('edit')}</button>
                <button class="icon-btn danger" title="Delete" onclick="deleteRecord(${r.id})">${icon('trash')}</button>
            </div></td>
        </tr>`;
    }).join('');
    document.getElementById('records-empty').style.display = filtered.length ? 'none' : 'block';
}

function openRecordModal(recordId) {
    editingRecordId = recordId || null;
    const select = document.getElementById('r-book');
    const titleEl = document.getElementById('record-modal-title');
    const saveBtn = document.getElementById('record-save-btn');

    if (editingRecordId) {
        const record = records.find(r => r.id === editingRecordId);
        const currentBook = books.find(b => b.id === record.bookId);
        // allow keeping the currently-assigned book plus any other available ones
        const options = books.filter(b => b.status === 'available' || b.id === record.bookId);
        select.innerHTML = options.map(b => `<option value="${b.id}">${b.title}</option>`).join('');
        select.value = record.bookId;
        document.getElementById('r-borrower').value = record.borrower;
        document.getElementById('r-borrowdate').value = record.borrowDate;
        document.getElementById('r-duedate').value = record.dueDate;
        titleEl.textContent = 'Edit borrow record';
        saveBtn.textContent = 'Save changes';
    } else {
        select.innerHTML = books.filter(b => b.status === 'available').map(b => `<option value="${b.id}">${b.title}</option>`).join('');
        document.getElementById('r-borrower').value = '';
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('r-borrowdate').value = today;
        document.getElementById('r-duedate').value = '';
        titleEl.textContent = 'New borrow record';
        saveBtn.textContent = 'Save record';
        if (!select.options.length) { showToast('No available books to borrow right now.', 'danger'); return; }
    }
    document.getElementById('record-modal').classList.add('active');
}

function saveRecord() {
    const bookId = parseInt(document.getElementById('r-book').value);
    const borrower = document.getElementById('r-borrower').value.trim();
    const borrowDate = document.getElementById('r-borrowdate').value;
    const dueDate = document.getElementById('r-duedate').value;
    if (!borrower || !borrowDate || !dueDate) { showToast('Please fill in all fields.', 'danger'); return; }

    if (editingRecordId) {
        const record = records.find(r => r.id === editingRecordId);
        const oldBookId = record.bookId;
        Object.assign(record, { bookId, borrower, borrowDate, dueDate });
        if (oldBookId !== bookId) {
            const oldBook = books.find(b => b.id === oldBookId);
            if (oldBook) oldBook.status = 'available';
            const newBook = books.find(b => b.id === bookId);
            if (newBook) newBook.status = 'borrowed';
        }
        showToast(`Record for ${borrower} updated.`);
    } else {
        const newId = records.length ? Math.max(...records.map(r => r.id)) + 1 : 1;
        records.push({ id: newId, bookId, borrower, borrowDate, dueDate, status: 'borrowed' });
        const book = books.find(b => b.id === bookId);
        if (book) book.status = 'borrowed';
        showToast(`Borrow record created for ${borrower}.`);
    }

    persist();
    closeModal('record-modal');
    renderRecords();
    editingRecordId = null;
}

function returnRecord(id) {
    const record = records.find(r => r.id === id);
    if (!record) return;
    record.status = 'returned';
    const book = books.find(b => b.id === record.bookId);
    if (book) book.status = 'available';
    persist();
    renderRecords();
    showToast(`Marked as returned for ${record.borrower}.`);
}

function deleteRecord(id) {
    records = records.filter(r => r.id !== id);
    persist();
    renderRecords();
    showToast('Borrow record deleted.', 'danger');
}

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('search-icon-slot').insertAdjacentHTML('afterbegin', icon('search'));
    document.getElementById('add-record-btn').insertAdjacentHTML('afterbegin', icon('plus'));
    document.getElementById('records-empty').insertAdjacentHTML('afterbegin', icon('clipboardOff'));

    renderRecords();

    document.getElementById('record-search').addEventListener('input', renderRecords);
    document.getElementById('record-status-filter').addEventListener('change', renderRecords);
});
