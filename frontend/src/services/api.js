// const API_BASE = '/api';
const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Request failed');
  }
  return data;
}

export const api = {
  getProperties: (filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v && v !== 'All') params.set(k, v);
    });
    const query = params.toString();
    return request(`/properties${query ? `?${query}` : ''}`);
  },
  getPropertyDetails: (id) => request(`/properties/${id}`),
  createProperty: (payload) =>
    request('/properties', { method: 'POST', body: JSON.stringify(payload) }),
  submitBid: (propertyId, payload) =>
    request(`/properties/${propertyId}/bids`, { method: 'POST', body: JSON.stringify(payload) }),
  bidAction: (propertyId, bidId, payload) =>
    request(`/properties/${propertyId}/bids/${bidId}/action`, { method: 'POST', body: JSON.stringify(payload) }),
  submitReview: (propertyId, payload) =>
    request(`/properties/${propertyId}/reviews`, { method: 'POST', body: JSON.stringify(payload) }),
  getConstructors: () => request('/properties/meta/constructors'),
  getNotifications: (email) =>
    request(`/properties/meta/notifications${email ? `?email=${encodeURIComponent(email)}` : ''}`),
  markNotificationsRead: (email, id = null) =>
    request('/properties/meta/notifications/mark-read', {
      method: 'POST',
      body: JSON.stringify({ email, id })
    }),
  getHistory: (email) => request(`/properties/meta/history${email ? `?email=${encodeURIComponent(email)}` : ''}`),
  login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  register: (payload) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  upgradePremium: (email) =>
    request('/auth/upgrade-premium', { method: 'POST', body: JSON.stringify({ email }) }),
  getPaymentQuote: (payload) =>
    request('/payments/quote', { method: 'POST', body: JSON.stringify(payload) }),
  initiatePayment: (payload) =>
    request('/payments/initiate', { method: 'POST', body: JSON.stringify(payload) }),
  checkoutPayment: (payload) =>
    request('/payments/checkout', { method: 'POST', body: JSON.stringify(payload) }),
  sendChat: (payload) =>
    request('/ai/chat', { method: 'POST', body: JSON.stringify(payload) }),
  generateHouseDesign: (payload) =>
    request('/ai/design-house', { method: 'POST', body: JSON.stringify(payload) }),
  analyzeRoomInterior: (payload) =>
    request('/ai/interior-design', { method: 'POST', body: JSON.stringify(payload) })
};
