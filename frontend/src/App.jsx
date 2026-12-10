import React, { useEffect, useMemo, useState } from 'react';
import { api, getRuntimeConfig, saveRuntimeConfig } from './api';

const pad = (n) => String(n).padStart(2, '0');
const localDateKey = (value) => {
  const d = new Date(value);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const toInput = (value) => {
  const d = new Date(value);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const dayTitle = (value) => new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date(value));
const timeLabel = (value) => new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' }).format(new Date(value));
const dateTimeLabel = (value) => new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(value));
const initials = (name = '') => name.split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase();
const todayKey = localDateKey(new Date());

const iconPaths = {
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  inbox: '<path d="M4 4h16v13H4z"/><path d="M4 13h4l2 3h4l2-3h4"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.56V21h-4v-.08A1.7 1.7 0 0 0 9 19.37a1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.63 15 1.7 1.7 0 0 0 3.08 14H3v-4h.08A1.7 1.7 0 0 0 4.63 9a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 9 4.63h.01A1.7 1.7 0 0 0 10 3.08V3h4v.08A1.7 1.7 0 0 0 15 4.63a1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.37 9v.01A1.7 1.7 0 0 0 20.92 10H21v4h-.08A1.7 1.7 0 0 0 19.4 15z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chevronLeft: '<path d="m15 18-6-6 6-6"/>',
  chevronRight: '<path d="m9 18 6-6-6-6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  spark: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="m19 17 .8 2.2L22 20l-2.2.8L19 23l-.8-2.2L16 20l2.2-.8z"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 15H6L5 6M10 11v6M14 11v6"/>',
  logout: '<path d="M10 17l5-5-5-5M15 12H3M21 19V5a2 2 0 0 0-2-2h-6"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.15 1.15"/><path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.15-1.15"/>',
  refresh: '<path d="M20 11a8.1 8.1 0 0 0-15.5-2M4 4v5h5M4 13a8.1 8.1 0 0 0 15.5 2M20 20v-5h-5"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/>',
};

function Icon({ name, size = 20 }) {
  return <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: iconPaths[name] || '' }} />;
}

function Button({ children, tone = 'dark', className = '', loading, icon, ...props }) {
  return <button className={`button button--${tone} ${className}`} disabled={loading || props.disabled} {...props}>
    {loading ? <span className="spinner" /> : icon ? <Icon name={icon} size={17} /> : null}<span>{children}</span>
  </button>;
}

function Field({ label, hint, ...props }) {
  return <label className="field"><span>{label}</span><input {...props} />{hint && <small>{hint}</small>}</label>;
}

function Modal({ title, eyebrow, children, onClose, wide = false }) {
  useEffect(() => {
    const handler = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);
  return <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
    <section className={`modal ${wide ? 'modal--wide' : ''}`} role="dialog" aria-modal="true">
      <div className="modal__head"><div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close">×</button></div>
      {children}
    </section>
  </div>;
}

function Toast({ toast }) {
  if (!toast) return null;
  return <div className={`toast toast--${toast.kind || 'success'}`}><Icon name={toast.kind === 'error' ? 'alert' : 'check'} size={18} />{toast.message}</div>;
}

function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: 'demo@timeslot.app', password: 'demo123' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mock, setMock] = useState(getRuntimeConfig().useMockApi);
  const submit = async (e) => {
    e.preventDefault(); setLoading(true); setError('');
    try {
      saveRuntimeConfig({ ...getRuntimeConfig(), useMockApi: mock });
      if (mode === 'register') {
        await api.register(form); setMode('login'); setError('Account created. Sign in to continue.');
      } else {
        const result = await api.login({ email: form.email, password: form.password });
        localStorage.setItem('timeslot_user', JSON.stringify(result.user)); onAuth(result.user);
      }
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };
  return <main className="auth-shell">
    <section className="auth-brand">
      <div className="brand brand--large"><span className="brand__mark"><i /><i /></span><span>timeslot</span></div>
      <div className="auth-copy">
        <span className="eyebrow eyebrow--lime">Calendar consensus</span>
        <h1>Your time.<br/><em>Aligned.</em></h1>
        <p>Keep your day clear, find the overlap, and let the group decide—without the message ping-pong.</p>
      </div>
      <div className="day-strip" aria-hidden="true">
        <span>09</span><span className="day-strip__block">FOCUS</span><span>12</span><span className="day-strip__window">OPEN</span><span>17</span>
      </div>
    </section>
    <section className="auth-panel">
      <div className="auth-form-wrap">
        <span className="eyebrow">{mode === 'login' ? 'Welcome back' : 'Start coordinating'}</span>
        <h2>{mode === 'login' ? 'Enter your calendar.' : 'Create your account.'}</h2>
        <div className="segmented"><button className={mode === 'login' ? 'active' : ''} onClick={() => { setMode('login'); setError(''); }}>Log in</button><button className={mode === 'register' ? 'active' : ''} onClick={() => { setMode('register'); setError(''); }}>Register</button></div>
        <form onSubmit={submit}>
          {mode === 'register' && <Field label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your full name" required />}
          <Field label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" required />
          <Field label="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} minLength="6" required />
          {error && <div className={`form-note ${error.startsWith('Account') ? 'form-note--ok' : ''}`}>{error}</div>}
          <Button type="submit" loading={loading}>{mode === 'login' ? 'Open my calendar' : 'Create account'}</Button>
        </form>
        <label className="demo-toggle"><input type="checkbox" checked={mock} onChange={(e) => setMock(e.target.checked)} /><span><strong>Use interactive demo data</strong><small>{mock ? 'Demo: demo@timeslot.app / demo123' : `Connect to ${getRuntimeConfig().apiBaseUrl}`}</small></span></label>
      </div>
    </section>
  </main>;
}

function CalendarView({ tasks, onAdd, onEdit }) {
  const [cursor, setCursor] = useState(new Date());
  const [selected, setSelected] = useState(todayKey);
  const year = cursor.getFullYear(), month = cursor.getMonth();
  const cells = useMemo(() => {
    const first = new Date(year, month, 1); const start = new Date(year, month, 1 - first.getDay());
    return Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
  }, [year, month]);
  const selectedTasks = tasks.filter((t) => localDateKey(t.start) === selected).sort((a, b) => new Date(a.start) - new Date(b.start));
  const monthName = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' }).format(cursor);
  return <div className="page-grid page-grid--calendar">
    <section className="calendar-card">
      <header className="section-head calendar-head"><div><span className="eyebrow">Personal calendar</span><h1>{monthName}</h1></div><div className="calendar-controls"><button className="text-button" onClick={() => { const n = new Date(); setCursor(n); setSelected(todayKey); }}>Today</button><button className="icon-button" aria-label="Previous month" onClick={() => setCursor(new Date(year, month - 1, 1))}><Icon name="chevronLeft"/></button><button className="icon-button" aria-label="Next month" onClick={() => setCursor(new Date(year, month + 1, 1))}><Icon name="chevronRight"/></button></div></header>
      <div className="weekdays">{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((d) => <span key={d}>{d}</span>)}</div>
      <div className="month-grid">{cells.map((date) => {
        const key = localDateKey(date); const dayTasks = tasks.filter((t) => localDateKey(t.start) === key).slice(0, 3);
        return <button key={key} className={`day-cell ${date.getMonth() !== month ? 'muted' : ''} ${key === todayKey ? 'today' : ''} ${key === selected ? 'selected' : ''}`} onClick={() => setSelected(key)}>
          <span className="day-number">{date.getDate()}</span><div className="day-events">{dayTasks.map((t) => <span className={`mini-event ${t.source === 'meeting' ? 'mini-event--meeting' : ''}`} key={t.id}>{timeLabel(t.start)} · {t.title}</span>)}</div>
        </button>;
      })}</div>
    </section>
    <aside className="agenda-card">
      <div className="section-head section-head--compact"><div><span className="eyebrow">Selected day</span><h2>{dayTitle(`${selected}T12:00:00`)}</h2></div><button className="round-add" onClick={() => onAdd(selected)} aria-label="Add task"><Icon name="plus"/></button></div>
      <div className="agenda-rule"><span>{selectedTasks.length} {selectedTasks.length === 1 ? 'item' : 'items'}</span></div>
      <div className="agenda-list">{selectedTasks.length ? selectedTasks.map((task) => <button className="agenda-item" key={task.id} onClick={() => onEdit(task)}>
        <span className={`agenda-item__bar ${task.source === 'meeting' ? 'meeting' : ''}`} /><span className="agenda-item__time">{timeLabel(task.start)}<small>{timeLabel(task.end)}</small></span><span className="agenda-item__body"><strong>{task.title}</strong><small>{task.notes || (task.source === 'meeting' ? 'Group meeting' : 'Personal task')}</small></span><Icon name="chevronRight" size={16}/>
      </button>) : <div className="empty-state"><span className="empty-orbit"><Icon name="calendar"/></span><h3>A clear runway.</h3><p>No tasks or meetings on this day.</p><Button tone="outline" icon="plus" onClick={() => onAdd(selected)}>Add a task</Button></div>}</div>
    </aside>
  </div>;
}

function TaskModal({ task, date, onClose, onSave, onDelete }) {
  const base = date ? `${date}T09:00` : toInput(task?.start || new Date());
  const [form, setForm] = useState({ title: task?.title || '', start: task ? toInput(task.start) : base, end: task ? toInput(task.end) : `${(date || todayKey)}T10:00`, notes: task?.notes || '' });
  const [loading, setLoading] = useState(false);
  const submit = async (e) => { e.preventDefault(); setLoading(true); await onSave({ ...form, start: new Date(form.start).toISOString(), end: new Date(form.end).toISOString() }); setLoading(false); };
  return <Modal title={task ? 'Edit calendar item' : 'Add to your day'} eyebrow={task?.source === 'meeting' ? 'Confirmed meeting' : 'Personal task'} onClose={onClose}>
    <form className="modal-form" onSubmit={submit}>
      <Field label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="What are you making time for?" required />
      <div className="field-row"><Field label="Starts" type="datetime-local" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} required /><Field label="Ends" type="datetime-local" value={form.end} min={form.start} onChange={(e) => setForm({ ...form, end: e.target.value })} required /></div>
      <label className="field"><span>Notes</span><textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional details" /></label>
      <div className="modal-actions">{task && task.source !== 'meeting' ? <Button type="button" tone="danger" icon="trash" onClick={() => onDelete(task.id)}>Delete</Button> : <span/>}<Button type="button" tone="ghost" onClick={onClose}>Cancel</Button><Button type="submit" loading={loading}>{task ? 'Save changes' : 'Add task'}</Button></div>
    </form>
  </Modal>;
}

function AvatarStack({ members = [], limit = 4 }) {
  return <div className="avatar-stack">{members.slice(0, limit).map((m, i) => <span key={m.id || m.email || i} title={m.name || m.email}>{initials(m.name || m.email)}</span>)}{members.length > limit && <span>+{members.length - limit}</span>}</div>;
}

function GroupsView({ groups, proposals, onRefresh, onGoInbox, notify }) {
  const [selectedId, setSelectedId] = useState(groups[0]?.id);
  const [dialog, setDialog] = useState(null);
  const selected = groups.find((g) => g.id === selectedId) || groups[0];
  useEffect(() => { if (!groups.find((g) => g.id === selectedId)) setSelectedId(groups[0]?.id); }, [groups, selectedId]);
  return <div className="groups-layout">
    <section className="group-rail">
      <div className="section-head section-head--compact"><div><span className="eyebrow">Your circles</span><h1>Groups</h1></div><button className="round-add" onClick={() => setDialog('create')} aria-label="Create group"><Icon name="plus"/></button></div>
      <div className="group-list">{groups.map((group) => <button key={group.id} className={`group-row ${selected?.id === group.id ? 'active' : ''}`} onClick={() => setSelectedId(group.id)}><span className="group-swatch" style={{ background: group.color || '#28a58f' }}>{initials(group.name)}</span><span><strong>{group.name}</strong><small>{group.members?.length || 0} members</small></span><Icon name="chevronRight" size={17}/></button>)}</div>
      <Button tone="outline" icon="link" onClick={() => setDialog('join')}>Join with a code</Button>
    </section>
    {selected ? <GroupWorkspace group={selected} proposalCount={proposals.filter((p) => p.groupId === selected.id && p.status === 'pending').length} onAdd={() => setDialog('add')} onGoInbox={onGoInbox} notify={notify} onRefresh={onRefresh} /> : <section className="group-workspace empty-state empty-state--large"><span className="empty-orbit"><Icon name="users"/></span><h2>Your first coordination circle</h2><p>Create a group or join one with an invite code.</p><div><Button icon="plus" onClick={() => setDialog('create')}>Create group</Button> <Button tone="outline" onClick={() => setDialog('join')}>Join group</Button></div></section>}
    {dialog && <GroupDialog mode={dialog} group={selected} onClose={() => setDialog(null)} onDone={async () => { setDialog(null); await onRefresh(); }} notify={notify}/>} 
  </div>;
}

function GroupWorkspace({ group, proposalCount, onAdd, onGoInbox, notify, onRefresh }) {
  const [date, setDate] = useState(todayKey);
  const [duration, setDuration] = useState(45);
  const [title, setTitle] = useState('');
  const [windows, setWindows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [proposing, setProposing] = useState(null);
  const check = async () => { setLoading(true); try { setWindows(await api.checkAvailability({ group_id: group.id, date, duration_minutes: duration })); } catch (e) { notify(e.message, 'error'); } finally { setLoading(false); } };
  const propose = async (window) => {
    if (!title.trim()) { notify('Give the meeting a title first.', 'error'); return; }
    setProposing(window.id); try { await api.proposeMeeting({ group_id: group.id, title, slots: [{ start: window.start, end: window.end }] }); notify('Timeslot sent to the group.'); setWindows([]); setTitle(''); await onRefresh(); } catch (e) { notify(e.message, 'error'); } finally { setProposing(null); }
  };
  return <section className="group-workspace">
    <header className="workspace-head"><div className="workspace-title"><span className="group-swatch group-swatch--large" style={{ background: group.color || '#28a58f' }}>{initials(group.name)}</span><div><span className="eyebrow">Group workspace</span><h1>{group.name}</h1></div></div><div className="member-summary"><AvatarStack members={group.members}/><button className="text-button" onClick={onAdd}>+ Add member</button></div></header>
    <div className="group-meta"><div><span>Invite code</span><strong>{group.code || '—'}</strong></div><div><span>Members</span><strong>{group.members?.length || 0}</strong></div><button onClick={onGoInbox}><span>Pending votes</span><strong>{proposalCount}</strong><Icon name="chevronRight" size={18}/></button></div>
    <div className="availability-card">
      <div className="availability-copy"><span className="eyebrow eyebrow--lime">Overlap finder</span><h2>Find the quiet in everyone's day.</h2><p>Choose a date and duration. Timeslot checks the group's calendars and returns the strongest open windows.</p></div>
      <div className="availability-form"><Field label="Meeting title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Sprint planning" /><div className="field-row"><Field label="Date" type="date" min={todayKey} value={date} onChange={(e) => setDate(e.target.value)} /><label className="field"><span>Duration</span><select value={duration} onChange={(e) => setDuration(Number(e.target.value))}><option value="30">30 minutes</option><option value="45">45 minutes</option><option value="60">1 hour</option><option value="90">1.5 hours</option></select></label></div><Button icon="spark" loading={loading} onClick={check}>Check open windows</Button></div>
    </div>
    {windows.length > 0 && <section className="window-results"><div className="section-head section-head--compact"><div><span className="eyebrow">Best matches</span><h2>{dayTitle(`${date}T12:00:00`)}</h2></div><span className="result-count">{windows.length} open</span></div><div className="window-list">{windows.map((window, i) => <article className="window-row" key={window.id || i}><div className="window-rank">0{i + 1}</div><div className="window-time"><strong>{timeLabel(window.start)} – {timeLabel(window.end)}</strong><span>{Math.round((new Date(window.end)-new Date(window.start))/60000)} minutes uninterrupted</span></div><div className="fit-meter"><span style={{ width: `${window.score || 80}%` }} /><small>{window.score || 80}% fit</small></div><Button tone={i === 0 ? 'lime' : 'outline'} loading={proposing === window.id} onClick={() => propose(window)}>Propose</Button></article>)}</div></section>}
  </section>;
}

function GroupDialog({ mode, group, onClose, onDone, notify }) {
  const [value, setValue] = useState(''); const [loading, setLoading] = useState(false);
  const config = mode === 'create' ? { eyebrow: 'New circle', title: 'Create a group', label: 'Group name', placeholder: 'e.g. Launch crew', action: 'Create group' } : mode === 'join' ? { eyebrow: 'Invitation', title: 'Join a group', label: 'Invite code', placeholder: 'e.g. LAUNCH-26', action: 'Join group' } : { eyebrow: group?.name, title: 'Add a member', label: 'Member email', placeholder: 'teammate@example.com', action: 'Add member' };
  const submit = async (e) => { e.preventDefault(); setLoading(true); try { if (mode === 'create') await api.createGroup({ name: value }); else if (mode === 'join') await api.joinGroup({ code: value }); else await api.addGroupUser(group.id, { email: value }); notify(`${config.action} complete.`); onDone(); } catch (err) { notify(err.message, 'error'); } finally { setLoading(false); } };
  return <Modal eyebrow={config.eyebrow} title={config.title} onClose={onClose}><form className="modal-form" onSubmit={submit}><Field label={config.label} type={mode === 'add' ? 'email' : 'text'} value={value} onChange={(e) => setValue(e.target.value)} placeholder={config.placeholder} required /><div className="modal-actions"><span/><Button type="button" tone="ghost" onClick={onClose}>Cancel</Button><Button type="submit" loading={loading}>{config.action}</Button></div></form></Modal>;
}

function InboxView({ proposals, onRefresh, notify }) {
  const [counter, setCounter] = useState(null);
  const pending = proposals.filter((p) => p.status === 'pending');
  const decided = proposals.filter((p) => p.status !== 'pending');
  const vote = async (proposal, slot) => { try { const updated = await api.acceptProposal(proposal.id, { slot_id: slot.id }); notify(updated.status === 'confirmed' ? 'Majority reached — meeting added to every calendar.' : 'Your vote was recorded.'); await onRefresh(); } catch (e) { notify(e.message, 'error'); } };
  return <section className="inbox-page">
    <header className="section-head"><div><span className="eyebrow">Meeting requests</span><h1>Consensus inbox</h1><p>Choose a proposed window or put a better one on the table.</p></div><Button tone="outline" icon="refresh" onClick={onRefresh}>Refresh status</Button></header>
    <div className="inbox-summary"><div><strong>{pending.length}</strong><span>Awaiting your vote</span></div><div><strong>{decided.filter((p) => p.status === 'confirmed').length}</strong><span>Confirmed</span></div><div className="majority-note"><Icon name="spark"/><span>A meeting locks automatically as soon as one timeslot holds the majority.</span></div></div>
    <div className="proposal-list">{pending.length ? pending.map((proposal) => <article className="proposal-card" key={proposal.id}>
      <header><div><span className="status-pill">Vote open</span><h2>{proposal.title}</h2><p>{proposal.groupName}</p></div><div className="vote-progress"><strong>{proposal.voters?.length || 0}/{proposal.memberCount}</strong><span>members voted</span></div></header>
      <div className="slot-list">{proposal.slots.map((slot) => <div className="slot-option" key={slot.id}><div className="slot-date"><span>{new Intl.DateTimeFormat('en', { month: 'short' }).format(new Date(slot.start))}</span><strong>{new Date(slot.start).getDate()}</strong></div><div className="slot-details"><strong>{timeLabel(slot.start)} – {timeLabel(slot.end)}</strong><span>{new Intl.DateTimeFormat('en', { weekday: 'long' }).format(new Date(slot.start))}</span></div><div className="votes"><span>{slot.votes || 0} vote{slot.votes === 1 ? '' : 's'}</span><i><b style={{ width: `${Math.min(100, ((slot.votes || 0) / proposal.memberCount) * 100)}%` }}/></i></div><Button tone="lime" onClick={() => vote(proposal, slot)}>Vote for this</Button></div>)}</div>
      <button className="counter-link" onClick={() => setCounter(proposal)}><Icon name="plus" size={16}/> None work? Propose another time</button>
    </article>) : <div className="empty-state empty-state--wide"><span className="empty-orbit"><Icon name="check"/></span><h2>You're all caught up.</h2><p>No meeting requests need your decision.</p></div>}</div>
    {decided.length > 0 && <section className="decided-section"><div className="section-head section-head--compact"><div><span className="eyebrow">Resolved</span><h2>Recent decisions</h2></div></div>{decided.map((p) => { const slot = p.slots.find((s) => s.id === p.selectedSlotId) || p.slots[0]; return <div className="decision-row" key={p.id}><span className={`decision-icon ${p.status}`}><Icon name="check" size={16}/></span><div><strong>{p.title}</strong><span>{p.groupName}</span></div><time>{slot ? dateTimeLabel(slot.start) : p.status}</time><span className="status-pill status-pill--confirmed">{p.status}</span></div>; })}</section>}
    {counter && <CounterModal proposal={counter} onClose={() => setCounter(null)} onDone={async () => { setCounter(null); notify('New timeslot proposed.'); await onRefresh(); }} notify={notify}/>} 
  </section>;
}

function CounterModal({ proposal, onClose, onDone, notify }) {
  const startDefault = new Date(Date.now() + 86400000); startDefault.setHours(14,0,0,0);
  const [start, setStart] = useState(toInput(startDefault)); const [end, setEnd] = useState(toInput(new Date(startDefault.getTime() + 45 * 60000))); const [loading, setLoading] = useState(false);
  const submit = async (e) => { e.preventDefault(); setLoading(true); try { await api.counterProposal(proposal.id, { start: new Date(start).toISOString(), end: new Date(end).toISOString() }); onDone(); } catch (err) { notify(err.message, 'error'); } finally { setLoading(false); } };
  return <Modal eyebrow={proposal.groupName} title="Propose another window" onClose={onClose}><form className="modal-form" onSubmit={submit}><div className="field-row"><Field label="Starts" type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} required/><Field label="Ends" type="datetime-local" value={end} min={start} onChange={(e) => setEnd(e.target.value)} required/></div><div className="modal-actions"><span/><Button type="button" tone="ghost" onClick={onClose}>Cancel</Button><Button type="submit" loading={loading}>Add timeslot</Button></div></form></Modal>;
}

function SettingsView({ user, onSignOut, notify }) {
  const current = getRuntimeConfig(); const [url, setUrl] = useState(current.apiBaseUrl); const [mock, setMock] = useState(current.useMockApi); const [testing, setTesting] = useState(false);
  const save = () => { saveRuntimeConfig({ apiBaseUrl: url, useMockApi: mock }); notify('Connection settings saved. Sign in again to reload data.'); };
  const test = async () => { saveRuntimeConfig({ apiBaseUrl: url, useMockApi: mock }); setTesting(true); try { await api.health(); notify(mock ? 'Interactive demo is ready.' : 'FastAPI server responded.'); } catch { notify('Could not reach the FastAPI server. Check the URL and CORS settings.', 'error'); } finally { setTesting(false); } };
  return <section className="settings-page"><header className="section-head"><div><span className="eyebrow">Workspace</span><h1>Settings</h1><p>Point the frontend at your FastAPI server or explore with local demo data.</p></div></header><div className="settings-grid"><section className="settings-card"><span className="eyebrow">Profile</span><div className="profile-block"><span className="profile-avatar">{initials(user.name || user.email)}</span><div><h2>{user.name || 'Timeslot user'}</h2><p>{user.email}</p></div></div><Button tone="outline" icon="logout" onClick={onSignOut}>Sign out</Button></section><section className="settings-card settings-card--connection"><span className="eyebrow">API connection</span><h2>FastAPI endpoint</h2><Field label="Base URL" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="http://localhost:8000" hint="Do not include a trailing slash."/><label className="switch-row"><span><strong>Interactive demo mode</strong><small>Keep all data in this browser. No server required.</small></span><input type="checkbox" checked={mock} onChange={(e) => setMock(e.target.checked)}/></label><div className="settings-actions"><Button tone="outline" loading={testing} onClick={test}>Test connection</Button><Button onClick={save}>Save settings</Button></div></section><section className="settings-card settings-card--contract"><span className="eyebrow">Integration note</span><h2>One adapter, easy to align.</h2><p>Endpoint paths and response normalization live in <code>src/api.js</code>. If your router prefixes or Pydantic field names differ, update that file without touching the UI.</p><div className="contract-list"><span><b>Auth</b> register · login</span><span><b>Groups</b> create · join · add user</span><span><b>Tasks</b> create · get · modify · delete</span><span><b>Availability</b> check · propose · accept · status</span></div></section></div></section>;
}

function App() {
  const [user, setUser] = useState(() => { try { return localStorage.getItem('timeslot_token') ? JSON.parse(localStorage.getItem('timeslot_user')) : null; } catch { return null; } });
  const [view, setView] = useState('calendar'); const [tasks, setTasks] = useState([]); const [groups, setGroups] = useState([]); const [proposals, setProposals] = useState([]); const [busy, setBusy] = useState(false); const [taskDialog, setTaskDialog] = useState(null); const [toast, setToast] = useState(null);
  const notify = (message, kind = 'success') => { setToast({ message, kind }); window.clearTimeout(window.__timeslotToast); window.__timeslotToast = window.setTimeout(() => setToast(null), 3400); };
  const loadAll = async () => { if (!user) return; setBusy(true); try { const [nextTasks, nextGroups, nextProposals] = await Promise.all([api.listTasks(), api.listGroups(), api.listProposals()]); setTasks(nextTasks); setGroups(nextGroups); setProposals(nextProposals); } catch (e) { notify(e.message, 'error'); } finally { setBusy(false); } };
  useEffect(() => { loadAll(); }, [user]);
  const saveTask = async (payload) => { try { if (taskDialog.task) await api.updateTask(taskDialog.task.id, payload); else await api.createTask(payload); setTaskDialog(null); notify(taskDialog.task ? 'Calendar item updated.' : 'Task added to your calendar.'); await loadAll(); } catch (e) { notify(e.message, 'error'); } };
  const deleteTask = async (id) => { try { await api.deleteTask(id); setTaskDialog(null); notify('Task removed.'); await loadAll(); } catch (e) { notify(e.message, 'error'); } };
  const signOut = () => { localStorage.removeItem('timeslot_token'); localStorage.removeItem('timeslot_user'); setUser(null); };
  if (!user) return <><AuthScreen onAuth={setUser}/><Toast toast={toast}/></>;
  const pendingCount = proposals.filter((p) => p.status === 'pending').length;
  const nav = [{ id: 'calendar', label: 'Calendar', icon: 'calendar' }, { id: 'groups', label: 'Groups', icon: 'users' }, { id: 'inbox', label: 'Requests', icon: 'inbox', count: pendingCount }, { id: 'settings', label: 'Settings', icon: 'settings' }];
  return <div className="app-shell">
    <aside className="sidebar"><div className="brand"><span className="brand__mark"><i/><i/></span><span>timeslot</span></div><nav>{nav.map((item) => <button key={item.id} className={view === item.id ? 'active' : ''} onClick={() => setView(item.id)}><Icon name={item.icon}/><span>{item.label}</span>{item.count > 0 && <b>{item.count}</b>}</button>)}</nav><div className="sidebar-foot"><span className="profile-avatar profile-avatar--small">{initials(user.name || user.email)}</span><div><strong>{user.name || user.email}</strong><small>{getRuntimeConfig().useMockApi ? 'Interactive demo' : 'Live workspace'}</small></div><button onClick={signOut} aria-label="Sign out"><Icon name="logout" size={18}/></button></div></aside>
    <main className="main"><div className="mobile-top"><div className="brand"><span className="brand__mark"><i/><i/></span><span>timeslot</span></div><span className="profile-avatar profile-avatar--small">{initials(user.name || user.email)}</span></div>{busy && <div className="loading-line"/>}{view === 'calendar' && <CalendarView tasks={tasks} onAdd={(date) => setTaskDialog({ date })} onEdit={(task) => setTaskDialog({ task })}/>} {view === 'groups' && <GroupsView groups={groups} proposals={proposals} onRefresh={loadAll} onGoInbox={() => setView('inbox')} notify={notify}/>} {view === 'inbox' && <InboxView proposals={proposals} onRefresh={loadAll} notify={notify}/>} {view === 'settings' && <SettingsView user={user} onSignOut={signOut} notify={notify}/>}</main>
    <nav className="mobile-nav">{nav.slice(0, 4).map((item) => <button key={item.id} className={view === item.id ? 'active' : ''} onClick={() => setView(item.id)}><Icon name={item.icon}/><span>{item.label}</span>{item.count > 0 && <b>{item.count}</b>}</button>)}</nav>
    {taskDialog && <TaskModal task={taskDialog.task} date={taskDialog.date} onClose={() => setTaskDialog(null)} onSave={saveTask} onDelete={deleteTask}/>}<Toast toast={toast}/>
  </div>;
}

export default App;
