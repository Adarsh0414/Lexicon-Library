/* =========================================================
   Borrow Records page logic. Runs only on records.html.
   ========================================================= */

let books = Store.getBooks();
let records = Store.syncOverdueStatus();
let selectedRecordIds = new Set();

function persist() {
    Store.saveBooks(books);
    Store.saveRecords(records);
}

let editingRecordId = null;

function getFilteredRecords() {
    const query = document.getElementById('record-search').value.trim().toLowerCase();
    const statusFilter = document.getElementById('record-status-filter').value;
    return records.filter(r => {
        const book = books.find(b => b.id === r.bookId);
        const bookTitle = book ? book.title.toLowerCase() : '';
        return (bookTitle.includes(query) || r.borrower.toLowerCase().includes(query)) &&
               (!statusFilter || r.status === statusFilter);
    });
}

function renderRecords() {
    const filtered = getFilteredRecords();
    const tbody = document.getElementById('records-tbody');
    tbody.innerHTML = filtered.map(r => {
        const book = books.find(b => b.id === r.bookId);
        return `
        <tr>
            <td class="checkbox-col"><input type="checkbox" class="record-check" data-id="${r.id}" ${selectedRecordIds.has(r.id) ? 'checked' : ''}></td>
            <td><strong>${book ? book.title : 'Unknown book'}</strong></td>
            <td>${r.borrower}</td>
            <td>${r.borrowDate}</td>
            <td>${r.dueDate}</td>
            <td>${badgeFor(r.status)}${r.status === 'overdue' ? ` <span class="rating-count">₹${fineFor(r)} fine</span>` : ''}</td>
            <td><div class="row-actions">
                ${r.status !== 'returned' ? `<button class="icon-btn" title="Mark as returned" onclick="returnRecord(${r.id})">${icon('checkbox')}</button>` : ''}
                <button class="icon-btn" title="Print receipt" onclick="printReceipt(${r.id})">${icon('printer')}</button>
                <button class="icon-btn" title="Edit" onclick="openRecordModal(${r.id})">${icon('edit')}</button>
                <button class="icon-btn danger" title="Delete" onclick="deleteRecord(${r.id})">${icon('trash')}</button>
            </div></td>
        </tr>`;
    }).join('');
    document.getElementById('records-empty').style.display = filtered.length ? 'none' : 'block';

    document.querySelectorAll('.record-check').forEach(cb => {
        cb.addEventListener('change', () => {
            const id = parseInt(cb.dataset.id);
            if (cb.checked) selectedRecordIds.add(id); else selectedRecordIds.delete(id);
            updateBulkBar();
        });
    });
    document.getElementById('records-select-all').checked = filtered.length > 0 && filtered.every(r => selectedRecordIds.has(r.id));
    updateBulkBar();
}

function updateBulkBar() {
    const bar = document.getElementById('bulk-bar');
    bar.classList.toggle('active', selectedRecordIds.size > 0);
    document.getElementById('bulk-count').textContent = selectedRecordIds.size;
}

function openRecordModal(recordId) {
    editingRecordId = recordId || null;
    const select = document.getElementById('r-book');
    const titleEl = document.getElementById('record-modal-title');
    const saveBtn = document.getElementById('record-save-btn');

    if (editingRecordId) {
        const record = records.find(r => r.id === editingRecordId);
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
    selectedRecordIds.delete(id);
    persist();
    renderRecords();
    showToast('Borrow record deleted.', 'danger');
}

function bulkReturn() {
    let n = 0;
    records.forEach(r => {
        if (selectedRecordIds.has(r.id) && r.status !== 'returned') {
            r.status = 'returned';
            const book = books.find(b => b.id === r.bookId);
            if (book) book.status = 'available';
            n++;
        }
    });
    selectedRecordIds.clear();
    persist();
    renderRecords();
    showToast(`${n} record${n === 1 ? '' : 's'} marked as returned.`);
}

function bulkDeleteRecords() {
    const n = selectedRecordIds.size;
    records = records.filter(r => !selectedRecordIds.has(r.id));
    selectedRecordIds.clear();
    persist();
    renderRecords();
    showToast(`${n} record${n === 1 ? '' : 's'} deleted.`, 'danger');
}

function printReceipt(id) {
    const record = records.find(r => r.id === id);
    const book = books.find(b => b.id === record.bookId);
    document.getElementById('receipt-date').textContent = new Date().toLocaleDateString();
    document.getElementById('receipt-body').innerHTML = `
        <div class="receipt-row"><strong>Book</strong><span>${book ? book.title : 'Unknown'}</span></div>
        <div class="receipt-row"><strong>Author</strong><span>${book ? book.author : '—'}</span></div>
        <div class="receipt-row"><strong>Borrower</strong><span>${record.borrower}</span></div>
        <div class="receipt-row"><strong>Borrow date</strong><span>${record.borrowDate}</span></div>
        <div class="receipt-row"><strong>Due date</strong><span>${record.dueDate}</span></div>
        <div class="receipt-row"><strong>Status</strong><span>${record.status}</span></div>
        ${record.status === 'overdue' ? `<div class="receipt-row"><strong>Fine due</strong><span>₹${fineFor(record)}</span></div>` : ''}
    `;
    document.body.classList.add('printing-receipt');
    window.print();
}
window.addEventListener('afterprint', () => document.body.classList.remove('printing-receipt'));

function exportRecordsCSV() {
    const filtered = getFilteredRecords();
    const rows = filtered.map(r => {
        const book = books.find(b => b.id === r.bookId);
        return [book ? book.title : 'Unknown', r.borrower, r.borrowDate, r.dueDate, r.status, r.status === 'overdue' ? fineFor(r) : 0];
    });
    exportCSV('borrow-records.csv', ['Book', 'Borrower', 'Borrow Date', 'Due Date', 'Status', 'Fine (₹)'], rows);
    showToast('Records exported to CSV.');
}

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('search-icon-slot').insertAdjacentHTML('afterbegin', icon('search'));
    document.getElementById('add-record-btn').insertAdjacentHTML('afterbegin', icon('plus'));
    document.getElementById('records-empty').insertAdjacentHTML('afterbegin', icon('clipboardOff'));
    document.getElementById('export-records-btn').innerHTML = icon('download') + ' Export CSV';

    renderRecords();

    document.getElementById('record-search').addEventListener('input', renderRecords);
    document.getElementById('record-status-filter').addEventListener('change', renderRecords);
    document.getElementById('export-records-btn').addEventListener('click', exportRecordsCSV);
    document.getElementById('records-select-all').addEventListener('change', e => {
        getFilteredRecords().forEach(r => e.target.checked ? selectedRecordIds.add(r.id) : selectedRecordIds.delete(r.id));
        renderRecords();
    });
    document.getElementById('bulk-clear-btn').addEventListener('click', () => { selectedRecordIds.clear(); renderRecords(); });
    document.getElementById('bulk-return-btn').addEventListener('click', bulkReturn);
    document.getElementById('bulk-delete-btn').addEventListener('click', () => {
        if (confirm(`Delete ${selectedRecordIds.size} selected record(s)?`)) bulkDeleteRecords();
    });
});
