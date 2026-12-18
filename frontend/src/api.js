import { mockApi } from './mockApi';

const cfg = () => ({
  apiBaseUrl: localStorage.getItem('timeslot_api_url') || window.TIMESLOT_CONFIG?.apiBaseUrl || 'http://localhost:8000',
  // useMockApi: localStorage.getItem('timeslot_mock') !== null
  //   ? localStorage.getItem('timeslot_mock') === 'true'
  //   : window.TIMESLOT_CONFIG?.useMockApi !== false,
  useMockApi: false, // Always use real API for now
});

export const ENDPOINTS = {
  register: '/user/register',
  login: '/user/login',
  tasks: '/tasks',
  task: (id) => `/tasks/${id}`,
  groups: '/groups',
  createGroup: '/groups/create',
  joinGroup: '/groups/join-group',
  addGroupUser: (groupId) => `/groups/${groupId}/users`,
  checkAvailability: '/avail/get-avail',
  proposeMeeting: '/avail/propose-meeting',
  proposals: '/avail/status',
  proposalStatus: (id) => `/avail/status/${id}`,
  acceptProposal: (id) => `/avail/${id}/accept`,
  counterProposal: (id) => `/avail/${id}/propose`,
};

const authHeader = () => {
  const token = localStorage.getItem('timeslot_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

async function request(path, options = {}) {
  const { apiBaseUrl } = cfg();
  const response = await fetch(`${apiBaseUrl.replace(/\/$/, '')}${path}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...authHeader(),
      ...(options.headers || {}),
    },
  });

  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!response.ok) {
    const detail = data?.detail || data?.message || `Request failed (${response.status})`;
    throw new Error(Array.isArray(detail) ? detail.map((e) => e.msg).join(', ') : detail);
  }
  return data;
}

const unwrap = (data, keys = []) => {
  if (Array.isArray(data)) return data;
  for (const key of keys) if (Array.isArray(data?.[key])) return data[key];
  return data;
};

const normalizeTask = (t) => ({
  ...t,
  id: t.id ?? t.task_id,
  title: t.title ?? t.name ?? 'Untitled task',
  start: t.start ?? t.start_time ?? t.starts_at,
  end: t.end ?? t.end_time ?? t.ends_at,
  notes: t.notes ?? t.description ?? '',
  source: t.source ?? (t.meeting_id ? 'meeting' : 'personal'),
});

const normalizeGroup = (g) => ({
  ...g,
  id: g.id ?? g.group_id,
  name: g.name ?? g.group_name ?? 'Untitled group',
  code: g.code ?? g.join_code,
  members: g.members ?? g.users ?? [],
});

const normalizeProposal = (p) => ({
  ...p,
  id: p.id ?? p.proposal_id ?? p.meeting_id,
  title: p.title ?? p.name ?? 'Group meeting',
  groupId: p.groupId ?? p.group_id,
  groupName: p.groupName ?? p.group_name ?? p.group?.name,
  status: p.status ?? 'pending',
  slots: (p.slots ?? p.timeslots ?? p.options ?? []).map((s, index) => ({
    ...s,
    id: s.id ?? s.slot_id ?? String(index),
    start: s.start ?? s.start_time,
    end: s.end ?? s.end_time,
    votes: s.votes ?? s.vote_count ?? 0,
  })),
  voters: p.voters ?? p.responses ?? [],
  memberCount: p.memberCount ?? p.member_count ?? p.total_members ?? p.group?.members?.length ?? 0,
  selectedSlotId: p.selectedSlotId ?? p.selected_slot_id,
});

const realApi = {
  async register(payload) {
    const body = {
      username: payload.name,
      password: payload.password,
      email: payload.email,
    };
    return request(ENDPOINTS.register, { method: 'POST', body: JSON.stringify(body) });
  },
  async login(payload) {
    const data = await request(ENDPOINTS.login, { method: 'POST', body: JSON.stringify(payload) });
    const token = data?.access_token ?? data?.token ?? data?.jwt;
    if (!token) throw new Error('Login succeeded but no access token was returned.');
    localStorage.setItem('timeslot_token', token);
    return { ...data, token, user: data.user ?? data.profile ?? { email: payload.email, name: payload.email.split('@')[0] } };
  },
  async listTasks() {
    const data = unwrap(await request(ENDPOINTS.tasks), ['tasks', 'items']);
    return (data || []).map(normalizeTask);
  },
  async createTask(payload) {
    const body = {
    title: payload.title,
    start_time: payload.start,
    end_time: payload.end,
    description: payload.notes,
  };

  const response = await request(ENDPOINTS.tasks, {
    method: 'POST',
    body: JSON.stringify(body),
  });

  console.log('Create task response:', response);

  return normalizeTask(response);
  },
  async updateTask(id, payload) {
    return normalizeTask(await request(ENDPOINTS.task(id), { method: 'PUT', body: JSON.stringify(payload) }));
  },
  async deleteTask(id) {
    return request(ENDPOINTS.task(id), { method: 'DELETE' });
  },
  async listGroups() {
    const data = unwrap(await request(ENDPOINTS.groups), ['groups', 'items']);
    return (data || []).map(normalizeGroup);
  },
  async createGroup(payload) {
    return normalizeGroup(await request(ENDPOINTS.createGroup, { method: 'POST', body: JSON.stringify(payload) }));
  },
  async joinGroup(payload) {
    return normalizeGroup(await request(ENDPOINTS.joinGroup, { method: 'POST', body: JSON.stringify(payload) }));
  },
  async addGroupUser(groupId, payload) {
    return normalizeGroup(await request(ENDPOINTS.addGroupUser(groupId), { method: 'POST', body: JSON.stringify(payload) }));
  },
  async checkAvailability(payload) {
    const data = unwrap(await request(ENDPOINTS.checkAvailability, { method: 'POST', body: JSON.stringify(payload) }), ['windows', 'available_periods', 'slots']);
    return data || [];
  },
  async proposeMeeting(payload) {
    return normalizeProposal(await request(ENDPOINTS.proposeMeeting, { method: 'POST', body: JSON.stringify(payload) }));
  },
  async listProposals() {
    const data = unwrap(await request(ENDPOINTS.proposals), ['proposals', 'meetings', 'items']);
    return (data || []).map(normalizeProposal);
  },
  async getProposalStatus(id) {
    return normalizeProposal(await request(ENDPOINTS.proposalStatus(id)));
  },
  async acceptProposal(id, payload) {
    return normalizeProposal(await request(ENDPOINTS.acceptProposal(id), { method: 'POST', body: JSON.stringify(payload) }));
  },
  async counterProposal(id, payload) {
    return normalizeProposal(await request(ENDPOINTS.counterProposal(id), { method: 'POST', body: JSON.stringify(payload) }));
  },
  async health() {
    const { apiBaseUrl } = cfg();
    const response = await fetch(`${apiBaseUrl.replace(/\/$/, '')}/docs`, { method: 'HEAD' });
    return response.ok;
  },
};

// export const api = new Proxy({}, {
//   get(_target, prop) {
//     return cfg().useMockApi ? mockApi[prop] : realApi[prop];
//   },
// });
export const api = realApi;

export const getRuntimeConfig = cfg;
export const saveRuntimeConfig = ({ apiBaseUrl, useMockApi }) => {
  localStorage.setItem('timeslot_api_url', apiBaseUrl);
  localStorage.setItem('timeslot_mock', String(useMockApi));
};
