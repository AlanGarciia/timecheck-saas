import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:4000/api',
  withCredentials: true, // Crucial para que el navegador mande las Cookies HttpOnly solas
});

export default api;