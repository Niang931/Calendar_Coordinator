const pause = (ms = 180) => new Promise((resolve) => setTimeout(resolve, ms));
const today = new Date();
const at = (offset, hour, minute = 0) => {
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset, hour, minute);
  return d.toISOString();
};
const id = () => Math.random().toString(36).slice(2, 10);

const seed = {
  users: [
    { id: 'u1', name: 'Khaing Yati Naing', email: 'demo@timeslot.app', password: 'demo123' },
    { id: 'u2', name: 'Maya Chen', email: 'maya@example.com', password: 'demo123' },
    { id: 'u3', name: 'Jon Bell', email: 'jon@example.com', password: 'demo123' },
  ],
  currentUserId: 'u1',
  tasks: [
    { id: 't1', userId: 'u1', title: 'Product planning', start: at(0, 9, 30), end: at(0, 10, 30), notes: 'Prepare Q4 milestones.', source: 'personal' },
    { id: 't2', userId: 'u1', title: 'Focus block', start: at(1, 13), end: at(1, 15), notes: 'No notifications.', source: 'personal' },
    { id: 't3', userId: 'u1', title: 'Design handoff', start: at(3, 11), end: at(3, 11, 45), notes: '', source: 'personal' },
  ],
  groups: [
    { id: 'g1', name: 'Launch crew', code: 'LAUNCH-26', color: '#f1694c', members: [
      { id: 'u1', name: 'Khaing Yati Naing', email: 'demo@timeslot.app' },
      { id: 'u2', name: 'Maya Chen', email: 'maya@example.com' },
      { id: 'u3', name: 'Jon Bell', email: 'jon@example.com' },
    ]},
    { id: 'g2', name: 'Study circle', code: 'STUDY-88', color: '#3978d6', members: [
      { id: 'u1', name: 'Khaing Yati Naing', email: 'demo@timeslot.app' },
      { id: 'u2', name: 'Maya Chen', email: 'maya@example.com' },
    ]},
  ],
  proposals: [
    { id: 'p1', title: 'Launch readiness review', groupId: 'g1', groupName: 'Launch crew', status: 'pending', memberCount: 3, voters: ['u2'], selectedSlotId: null, slots: [
      { id: 's1', start: at(2, 10), end: at(2, 10, 45), votes: 1, voters: ['u2'] },
      { id: 's2', start: at(2, 15), end: at(2, 15, 45), votes: 0, voters: [] },
    ]},
    { id: 'p2', title: 'Weekly study sprint', groupId: 'g2', groupName: 'Study circle', status: 'confirmed', memberCount: 2, voters: ['u1', 'u2'], selectedSlotId: 's3', slots: [
      { id: 's3', start: at(-2, 18), end: at(-2, 19), votes: 2, voters: ['u1', 'u2'] },
    ]},
  ],
};

function load() {
  try { return JSON.parse(localStorage.getItem('timeslot_mock_db')) || structuredClone(seed); }
  catch { return structuredClone(seed); }
}
function save(db) { localStorage.setItem('timeslot_mock_db', JSON.stringify(db)); }
function current(db) { return db.users.find((u) => u.id === db.currentUserId) || db.users[0]; }
function publicUser(user) { const { password, ...safe } = user; return safe; }
function groupForUser(db) { return db.groups.filter((g) => g.members.some((m) => m.id === current(db).id)); }

export const mockApi = {
  async register(payload) {
    await pause(); const db = load();
    if (db.users.some((u) => u.email.toLowerCase() === payload.email.toLowerCase())) throw new Error('An account with this email already exists.');
    const user = { id: id(), name: payload.name, email: payload.email, password: payload.password };
    db.users.push(user); db.currentUserId = user.id; save(db);
    return { user: publicUser(user) };
  },
  async login(payload) {
    await pause(); const db = load();
    const user = db.users.find((u) => u.email.toLowerCase() === payload.email.toLowerCase() && u.password === payload.password);
    if (!user) throw new Error('Email or password is incorrect. Try demo@timeslot.app / demo123.');
    db.currentUserId = user.id; save(db); localStorage.setItem('timeslot_token', `mock-${user.id}`);
    return { token: `mock-${user.id}`, access_token: `mock-${user.id}`, user: publicUser(user) };
  },
  async listTasks() { await pause(); const db = load(); return db.tasks.filter((t) => t.userId === current(db).id); },
  async createTask(payload) {
    await pause(); const db = load(); const task = { id: id(), userId: current(db).id, source: 'personal', ...payload };
    db.tasks.push(task); save(db); return task;
  },
  async updateTask(taskId, payload) {
    await pause(); const db = load(); const i = db.tasks.findIndex((t) => t.id === taskId);
    if (i < 0) throw new Error('Task not found.'); db.tasks[i] = { ...db.tasks[i], ...payload }; save(db); return db.tasks[i];
  },
  async deleteTask(taskId) { await pause(); const db = load(); db.tasks = db.tasks.filter((t) => t.id !== taskId); save(db); return { ok: true }; },
  async listGroups() { await pause(); return groupForUser(load()); },
  async createGroup(payload) {
    await pause(); const db = load(); const user = publicUser(current(db));
    const group = { id: id(), name: payload.name, code: `${payload.name.slice(0, 5).toUpperCase()}-${Math.floor(10 + Math.random() * 89)}`, color: '#28a58f', members: [user] };
    db.groups.push(group); save(db); return group;
  },
  async joinGroup(payload) {
    await pause(); const db = load(); const group = db.groups.find((g) => g.code.toLowerCase() === payload.code.toLowerCase());
    if (!group) throw new Error('No group matches that invitation code.'); const user = publicUser(current(db));
    if (!group.members.some((m) => m.id === user.id)) group.members.push(user); save(db); return group;
  },
  async addGroupUser(groupId, payload) {
    await pause(); const db = load(); const group = db.groups.find((g) => g.id === groupId);
    if (!group) throw new Error('Group not found.');
    let user = db.users.find((u) => u.email.toLowerCase() === payload.email.toLowerCase());
    if (!user) { user = { id: id(), name: payload.email.split('@')[0], email: payload.email, password: 'demo123' }; db.users.push(user); }
    if (!group.members.some((m) => m.id === user.id)) group.members.push(publicUser(user)); save(db); return group;
  },
  async checkAvailability(payload) {
    await pause(320); const [y, m, d] = payload.date.split('-').map(Number); const duration = Number(payload.duration_minutes || 45);
    const mk = (hour, minute = 0) => new Date(y, m - 1, d, hour, minute).toISOString();
    return [
      { id: id(), start: mk(9), end: new Date(new Date(mk(9)).getTime() + 90 * 60000).toISOString(), score: 94 },
      { id: id(), start: mk(11, 30), end: new Date(new Date(mk(11, 30)).getTime() + duration * 60000).toISOString(), score: 87 },
      { id: id(), start: mk(15), end: new Date(new Date(mk(15)).getTime() + 120 * 60000).toISOString(), score: 81 },
    ];
  },
  async proposeMeeting(payload) {
    await pause(); const db = load(); const group = db.groups.find((g) => g.id === payload.group_id);
    const proposal = { id: id(), title: payload.title, groupId: group.id, groupName: group.name, status: 'pending', memberCount: group.members.length, voters: [current(db).id], selectedSlotId: null, slots: payload.slots.map((s) => ({ id: id(), ...s, votes: 1, voters: [current(db).id] })) };
    db.proposals.unshift(proposal); save(db); return proposal;
  },
  async listProposals() { await pause(); const db = load(); const ids = groupForUser(db).map((g) => g.id); return db.proposals.filter((p) => ids.includes(p.groupId)); },
  async getProposalStatus(proposalId) { await pause(); const db = load(); return db.proposals.find((p) => p.id === proposalId); },
  async acceptProposal(proposalId, payload) {
    await pause(); const db = load(); const proposal = db.proposals.find((p) => p.id === proposalId); const userId = current(db).id;
    if (!proposal) throw new Error('Proposal not found.');
    proposal.slots.forEach((s) => { s.voters = (s.voters || []).filter((v) => v !== userId); s.votes = s.voters.length; });
    const slot = proposal.slots.find((s) => s.id === payload.slot_id); if (!slot) throw new Error('Timeslot not found.');
    slot.voters.push(userId); slot.votes = slot.voters.length; proposal.voters = [...new Set(proposal.slots.flatMap((s) => s.voters))];
    if (slot.votes > proposal.memberCount / 2 || proposal.voters.length >= proposal.memberCount) {
      const winner = [...proposal.slots].sort((a, b) => b.votes - a.votes)[0]; proposal.status = 'confirmed'; proposal.selectedSlotId = winner.id;
      const group = db.groups.find((g) => g.id === proposal.groupId);
      group.members.forEach((member) => { if (!db.tasks.some((t) => t.meetingId === proposal.id && t.userId === member.id)) db.tasks.push({ id: id(), userId: member.id, title: proposal.title, start: winner.start, end: winner.end, notes: `${proposal.groupName} · confirmed by group vote`, source: 'meeting', meetingId: proposal.id }); });
    }
    save(db); return proposal;
  },
  async counterProposal(proposalId, payload) {
    await pause(); const db = load(); const proposal = db.proposals.find((p) => p.id === proposalId); const userId = current(db).id;
    const slot = { id: id(), start: payload.start, end: payload.end, votes: 1, voters: [userId] }; proposal.slots.push(slot); proposal.voters = [...new Set([...(proposal.voters || []), userId])]; save(db); return proposal;
  },
  async health() { await pause(); return true; },
};
