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
    },

    // ---- Ratings: { [bookId]: { [email]: 1-5 } } ----
    getRatings() {
        const raw = localStorage.getItem('lms-ratings');
        return raw ? JSON.parse(raw) : {};
    },
    rateBook(bookId, email, value) {
        const ratings = this.getRatings();
        if (!ratings[bookId]) ratings[bookId] = {};
        ratings[bookId][email] = value;
        localStorage.setItem('lms-ratings', JSON.stringify(ratings));
    },
    avgRating(bookId) {
        const ratings = this.getRatings()[bookId];
        if (!ratings) return 0;
        const vals = Object.values(ratings);
        return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
    },
    ratingCount(bookId) {
        const ratings = this.getRatings()[bookId];
        return ratings ? Object.keys(ratings).length : 0;
    },
    myRating(bookId, email) {
        const ratings = this.getRatings()[bookId];
        return ratings && ratings[email] ? ratings[email] : 0;
    },

    // ---- Reservations: { [email]: [bookId, ...] } ----
    getReservations() {
        const raw = localStorage.getItem('lms-reservations');
        return raw ? JSON.parse(raw) : {};
    },
    saveReservations(data) {
        localStorage.setItem('lms-reservations', JSON.stringify(data));
    },
    isReserved(email, bookId) {
        const data = this.getReservations();
        return !!(data[email] && data[email].includes(bookId));
    },
    toggleReservation(email, bookId) {
        const data = this.getReservations();
        if (!data[email]) data[email] = [];
        const idx = data[email].indexOf(bookId);
        if (idx === -1) { data[email].push(bookId); } else { data[email].splice(idx, 1); }
        this.saveReservations(data);
        return data[email].includes(bookId);
    },
    myReservations(email) {
        const data = this.getReservations();
        return data[email] || [];
    },

    // ---- Keep "overdue" in sync with the calendar on every load ----
    syncOverdueStatus() {
        const records = this.getRecords();
        const today = new Date().toISOString().split('T')[0];
        let changed = false;
        records.forEach(r => {
            if (r.status === 'borrowed' && r.dueDate && r.dueDate < today) { r.status = 'overdue'; changed = true; }
        });
        if (changed) this.saveRecords(records);
        return records;
    }
};

// ---- Real cover art, looked up by ISBN (falls back to the generated
// gradient cover below if the ISBN has no image on file) ----
function bookCoverUrl(isbn, size) {
    const clean = (isbn || '').replace(/[^0-9Xx]/g, '');
    if (!clean) return null;
    return `https://covers.openlibrary.org/b/isbn/${clean}-${size || 'M'}.jpg?default=false`;
}

// ---- Full cover element for a book: real image on top, generated
// gradient + initials underneath as the fallback if the image 404s ----
function coverMarkup(book, className, size) {
    const cover = bookCover(book.title);
    const url = book.cover || bookCoverUrl(book.isbn, size);
    return `<div class="${className}" style="${cover.style}">
        <span class="cover-fallback-text">${cover.initials}</span>
        ${url ? `<img src="${url}" alt="" loading="lazy" onerror="this.remove()">` : ''}
    </div>`;
}


// ---- Deterministic "generated cover" for a book (no image assets needed) ----
function bookCover(title) {
    let hash = 0;
    for (let i = 0; i < title.length; i++) hash = title.charCodeAt(i) + ((hash << 5) - hash);
    const h1 = Math.abs(hash) % 360;
    const h2 = (h1 + 42) % 360;
    const initials = title.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
    return {
        style: `background: linear-gradient(150deg, hsl(${h1} 45% 30%), hsl(${h2} 55% 45%));`,
        initials
    };
}

// ---- Star rating markup ----
function starRating(avg, count) {
    let out = '<span class="stars" aria-label="' + avg.toFixed(1) + ' out of 5">';
    for (let i = 1; i <= 5; i++) out += `<span class="star${i <= Math.round(avg) ? ' filled' : ''}">★</span>`;
    out += '</span>';
    if (typeof count === 'number') out += ` <span class="rating-count">${count ? '(' + count + ')' : 'No ratings yet'}</span>`;
    return out;
}

// ---- A short, deterministic placeholder blurb so every book has "something" ----
function bookBlurb(book) {
    const templates = {
        Fiction: `A gripping work of fiction that follows ${book.author}'s signature storytelling, exploring the kind of characters and choices that stay with you long after the last page.`,
        Technology: `A practical, widely-referenced guide from ${book.author} on writing better software and thinking more clearly about the craft of engineering.`,
        'Self-help': `${book.author} distills years of research and lived experience into clear, actionable ideas for building better habits and a better life.`,
        History: `${book.author} traces a sweeping arc of human history, connecting events and ideas across centuries into one compelling narrative.`,
        Science: `${book.author} makes complex scientific ideas accessible, blending rigor with genuine curiosity about how the universe works.`,
        Fantasy: `An immersive world built by ${book.author}, full of memorable characters and a story that rewards close reading.`,
        Biography: `An intimate portrait of a remarkable life, told by ${book.author} with care, detail and honesty.`,
        Mystery: `A tightly-plotted mystery from ${book.author} that keeps readers guessing until the very last chapter.`,
        Business: `${book.author} shares hard-won lessons on strategy and execution, aimed at anyone building something new.`,
        Poetry: `A collection of verse by ${book.author}, rich in imagery and rhythm, best read slowly.`
    };
    return templates[book.genre] || `A well-regarded title by ${book.author} in the ${book.genre} genre.`;
}

// ---- Simple client-side CSV export ----
function exportCSV(filename, headers, rows) {
    const escape = v => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const csv = [headers.map(escape).join(','), ...rows.map(row => row.map(escape).join(','))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
}

// ---- Overdue fines: flat rate per day late ----
const FINE_RATE_PER_DAY = 10; // ₹10/day
function fineFor(record) {
    if (record.status !== 'overdue' || !record.dueDate) return 0;
    const days = Math.max(0, Math.floor((Date.now() - new Date(record.dueDate).getTime()) / 86400000));
    return days * FINE_RATE_PER_DAY;
}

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
