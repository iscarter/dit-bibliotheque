import axios from 'axios';

const BOOK_API = process.env.REACT_APP_BOOK_API || 'http://localhost:8001';
const USER_API = process.env.REACT_APP_USER_API || 'http://localhost:8002';
const LOAN_API = process.env.REACT_APP_LOAN_API || 'http://localhost:8003';

// ─── Books ────────────────────────────────────────────────────
export const bookService = {
  getAll: (params = {}) => axios.get(`${BOOK_API}/books`, { params }),
  getById: (id) => axios.get(`${BOOK_API}/books/${id}`),
  create: (data) => axios.post(`${BOOK_API}/books`, data),
  update: (id, data) => axios.put(`${BOOK_API}/books/${id}`, data),
  delete: (id) => axios.delete(`${BOOK_API}/books/${id}`),
};

// ─── Users ────────────────────────────────────────────────────
export const userService = {
  getAll: (params = {}) => axios.get(`${USER_API}/users`, { params }),
  getById: (id) => axios.get(`${USER_API}/users/${id}`),
  create: (data) => axios.post(`${USER_API}/users`, data),
  update: (id, data) => axios.put(`${USER_API}/users/${id}`, data),
  delete: (id) => axios.delete(`${USER_API}/users/${id}`),
};

// ─── Loans ────────────────────────────────────────────────────
export const loanService = {
  getAll: (params = {}) => axios.get(`${LOAN_API}/loans`, { params }),
  getById: (id) => axios.get(`${LOAN_API}/loans/${id}`),
  create: (data) => axios.post(`${LOAN_API}/loans`, data),
  returnBook: (id) => axios.put(`${LOAN_API}/loans/${id}/return`),
  getOverdue: () => axios.get(`${LOAN_API}/loans/stats/overdue`),
  getSummary: () => axios.get(`${LOAN_API}/loans/stats/summary`),
};
