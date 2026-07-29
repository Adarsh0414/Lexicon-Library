/* =========================================================
   Shared data store + utilities used by every page.
   Data lives in localStorage so it persists across pages
   and across browser sessions.

   NOTE: if you open these files directly by double-clicking
   (file:// protocol), some browsers (notably Chrome) isolate
   localStorage per file and won't share data between pages.
   For full cross-page persistence, serve the folder with a
   simple local server, e.g. from a terminal in this folder:
       python -m http.server 8000
   then visit http://localhost:8000/index.html
   ========================================================= */

const DEFAULT_BOOKS = [
    { id: 1,  title: "The Alchemist",              author: "Paulo Coelho",         genre: "Fiction",    isbn: "978-0-06-231500-7", status: "available" },
    { id: 2,  title: "Clean Code",                 author: "Robert C. Martin",     genre: "Technology", isbn: "978-0-13-235088-4", status: "borrowed" },
    { id: 3,  title: "Atomic Habits",               author: "James Clear",          genre: "Self-help",  isbn: "978-0-73-521129-2", status: "available" },
    { id: 4,  title: "Sapiens",                     author: "Yuval Noah Harari",     genre: "History",    isbn: "978-0-06-231609-7", status: "borrowed" },
    { id: 5,  title: "A Brief History of Time",     author: "Stephen Hawking",       genre: "Science",    isbn: "978-0-55-338016-3", status: "available" },
    { id: 6,  title: "The Hobbit",                  author: "J.R.R. Tolkien",        genre: "Fantasy",    isbn: "978-0-34-500034-0", status: "borrowed" },
    { id: 7,  title: "Steve Jobs",                  author: "Walter Isaacson",       genre: "Biography",  isbn: "978-1-45-162313-0", status: "available" },
    { id: 8,  title: "The Silent Patient",          author: "Alex Michaelides",      genre: "Mystery",    isbn: "978-1-25-030170-7", status: "borrowed" },
    { id: 9,  title: "Zero to One",                 author: "Peter Thiel",           genre: "Business",   isbn: "978-0-80-413929-8", status: "available" },
    { id: 10, title: "Leaves of Grass",             author: "Walt Whitman",          genre: "Poetry",     isbn: "978-1-42-193337-1", status: "available" },
    { id: 11, title: "Educated",                    author: "Tara Westover",         genre: "Biography",  isbn: "978-0-39-959050-4", status: "borrowed" },
    { id: 12, title: "The Pragmatic Programmer",     author: "David Thomas",          genre: "Technology", isbn: "978-0-13-595705-9", status: "available" },
    { id: 13, title: "Dune",                        author: "Frank Herbert",         genre: "Fantasy",    isbn: "978-0-44-117271-9", status: "available" },
    { id: 14, title: "Thinking, Fast and Slow",      author: "Daniel Kahneman",       genre: "Self-help",  isbn: "978-0-37-453355-7", status: "borrowed" },
    { id: 15, title: "Guns, Germs, and Steel",       author: "Jared Diamond",         genre: "History",    isbn: "978-0-39-331755-8", status: "available" }
];

const DEFAULT_RECORDS = [
    { id: 1,  bookId: 2,  borrower: "Rahul Mehta",    borrowDate: "2026-07-01", dueDate: "2026-07-15", status: "borrowed" },
    { id: 2,  bookId: 4,  borrower: "Ananya Iyer",    borrowDate: "2026-06-20", dueDate: "2026-07-04", status: "overdue" },
    { id: 3,  bookId: 6,  borrower: "Devansh Patel",  borrowDate: "2026-07-10", dueDate: "2026-07-24", status: "borrowed" },
    { id: 4,  bookId: 8,  borrower: "Meera Kulkarni", borrowDate: "2026-07-05", dueDate: "2026-07-19", status: "borrowed" },
    { id: 5,  bookId: 11, borrower: "Arjun Nair",     borrowDate: "2026-06-15", dueDate: "2026-06-29", status: "overdue" },
    { id: 6,  bookId: 14, borrower: "Kavya Reddy",    borrowDate: "2026-07-12", dueDate: "2026-07-26", status: "borrowed" },
    { id: 7,  bookId: 1,  borrower: "Sanjay Gupta",   borrowDate: "2026-05-02", dueDate: "2026-05-16", status: "returned" },
    { id: 8,  bookId: 3,  borrower: "Ishita Sharma",  borrowDate: "2026-05-18", dueDate: "2026-06-01", status: "returned" },
    { id: 9,  bookId: 9,  borrower: "Rohan Verma",    borrowDate: "2026-04-10", dueDate: "2026-04-24", status: "returned" },
    { id: 10, bookId: 12, borrower: "Priya Sharma",   borrowDate: "2026-04-22", dueDate: "2026-05-06", status: "returned" },
    { id: 11, bookId: 5,  borrower: "Nikhil Rao",     borrowDate: "2026-06-01", dueDate: "2026-06-15", status: "returned" },
    { id: 12, bookId: 6,  borrower: "Fatima Sheikh",  borrowDate: "2026-03-11", dueDate: "2026-03-25", status: "returned" }
];

const GENRES = ["Fiction", "Technology", "Self-help", "History", "Science", "Fantasy", "Biography", "Mystery", "Business", "Poetry"];

// Pre-registered demo account so the login screen works out of the box.
// Login is passwordless (email + emailed OTP) — see js/auth.js — so the
// only thing that matters here is that this email is a known account.
// New accounts are added to this same list via the sign-up page.
const DEFAULT_USERS = [
    { email: 'admin@library.com', name: 'Admin User', role: 'Administrator', phone: '', joinedAt: '2026-01-01' }
];

const Store = {
    getBooks() {
        const raw = localStorage.getItem('lms-books');
        return raw ? JSON.parse(raw) : structuredClone(DEFAULT_BOOKS);
    },
    saveBooks(books) {
        localStorage.setItem('lms-books', JSON.stringify(books));
    },
    getRecords() {
        const raw = localStorage.getItem('lms-records');
        return raw ? JSON.parse(raw) : structuredClone(DEFAULT_RECORDS);
    },
    saveRecords(records) {
        localStorage.setItem('lms-records', JSON.stringify(records));
    },
    getUsers() {
        const raw = localStorage.getItem('lms-users');
        return raw ? JSON.parse(raw) : structuredClone(DEFAULT_USERS);
    },
    saveUsers(users) {
        localStorage.setItem('lms-users', JSON.stringify(users));
    },
    findUserByEmail(email) {
        const clean = (email || '').trim().toLowerCase();
        return this.getUsers().find(u => u.email.toLowerCase() === clean) || null;
    },
    addUser(user) {
        const users = this.getUsers();
        users.push(user);
        this.saveUsers(users);
        return user;
    },
    updateUser(email, updates) {
        const clean = (email || '').trim().toLowerCase();
        const users = this.getUsers();
        const idx = users.findIndex(u => u.email.toLowerCase() === clean);
        if (idx === -1) return null;
        users[idx] = { ...users[idx], ...updates };
        this.saveUsers(users);
        return users[idx];
    },
    reset() {
        localStorage.removeItem('lms-books');
        localStorage.removeItem('lms-records');
        localStorage.removeItem('lms-users');
    }
};

function badgeFor(status) {
    const map = {
        available: ['Available', 'badge-available'],
        borrowed: ['Borrowed', 'badge-borrowed'],
        overdue: ['Overdue', 'badge-overdue'],
        returned: ['Returned', 'badge-returned']
    };
    const [label, cls] = map[status] || ['Unknown', 'badge-returned'];
    return '<span class="badge ' + cls + '">' + label + '</span>';
}

function showToast(message, type) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast' + (type === 'danger' ? ' danger' : '');
    toast.innerHTML = icon(type === 'danger' ? 'trash' : 'circleCheck') + ' <span>' + message + '</span>';
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(30px)';
        toast.style.transition = 'all 0.3s ease';
    }, 2400);
    setTimeout(() => toast.remove(), 2800);
}

function closeModal(id) {
    document.getElementById(id).classList.remove('active');
}

document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', e => {
            if (e.target === overlay) overlay.classList.remove('active');
        });
    });
    const dateEl = document.getElementById('topbar-date');
    if (dateEl) {
        dateEl.textContent = new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    }
});
