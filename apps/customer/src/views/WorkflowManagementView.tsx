import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Clock,
  Download,
  FileUp,
  Kanban,
  ListChecks,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Send,
  X,
} from 'lucide-react';
import { customerFetch } from '../auth/pkceClient';
import { CustomerBusinessWorkflowsPanel } from '../components/CustomerBusinessWorkflowsPanel';

const STATUS_BADGES: Record<string, string> = {
  SUBMITTED: 'bg-slate-100 text-slate-700',
  UNDER_ADMIN_REVIEW: 'bg-blue-50 text-[#2563EB]',
  MORE_INFO_REQUIRED: 'bg-amber-50 text-amber-800',
  APPROVED: 'bg-indigo-50 text-indigo-700',
  REJECTED: 'bg-rose-50 text-rose-700',
  ASSIGNED: 'bg-sky-50 text-sky-700',
  IN_PROGRESS: 'bg-blue-100 text-[#1D4ED8]',
  ON_HOLD: 'bg-amber-50 text-amber-700',
  BLOCKED: 'bg-rose-100 text-rose-800',
  UNDER_REVIEW: 'bg-purple-50 text-purple-700',
  COMPLETED: 'bg-emerald-50 text-[#047857]',
};

const PRIORITY_BADGES: Record<string, string> = {
  LOW: 'bg-slate-100 text-slate-700',
  MEDIUM: 'bg-blue-50 text-[#2563EB]',
  HIGH: 'bg-amber-50 text-amber-800',
  URGENT: 'bg-rose-50 text-rose-700',
};

const BOARD_COLUMNS = [
  { key: 'SUBMITTED', label: 'Submitted', statuses: ['SUBMITTED', 'UNDER_ADMIN_REVIEW', 'MORE_INFO_REQUIRED'] },
  { key: 'APPROVED', label: 'Approved / Assigned', statuses: ['APPROVED', 'ASSIGNED'] },
  { key: 'IN_PROGRESS', label: 'In Progress / Hold', statuses: ['IN_PROGRESS', 'ON_HOLD', 'BLOCKED'] },
  { key: 'UNDER_REVIEW', label: 'Under Review', statuses: ['UNDER_REVIEW'] },
  { key: 'COMPLETED', label: 'Completed / Closed', statuses: ['COMPLETED', 'REJECTED'] },
];

export function WorkflowManagementView({
  activeRoute,
  onNavigate,
}: {
  activeRoute: string;
  onNavigate: (tab: string) => void;
}) {
  const section = activeRoute.replace(/^workflow\/?/, '') || 'dashboard';
  const [requests, setRequests] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Filters & table pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  // Create form
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Revenue Operations');
  const [priority, setPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'>('MEDIUM');
  const [dueDate, setDueDate] = useState('');
  const [pendingFiles, setPendingFiles] = useState<Array<{ filename: string; mimeType: string; contentBase64: string }>>([]);
  const [submitting, setSubmitting] = useState(false);

  // Detail modal
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<any | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [clarificationText, setClarificationText] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [reqRes, notifRes] = await Promise.all([
        customerFetch('/api/customer?route=workflow-requests'),
        customerFetch('/api/customer?route=workflow-notifications'),
      ]);
      if (reqRes.ok) {
        const j = await reqRes.json();
        setRequests(Array.isArray(j.requests) ? j.requests : []);
      } else {
        const errJ = await reqRes.json().catch(() => ({}));
        setError(errJ.error || 'Failed to load workflow requests.');
      }
      if (notifRes.ok) {
        const nj = await notifRes.json();
        setNotifications(Array.isArray(nj.notifications) ? nj.notifications : []);
      }
    } catch (e: any) {
      setError(e?.message || 'Network error loading workflow workspace.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function openDetail(id: string) {
    setSelectedId(id);
    setLoadingDetail(true);
    setDetail(null);
    try {
      const res = await customerFetch(`/api/customer?route=workflow-request-detail&id=${encodeURIComponent(id)}`);
      if (res.ok) {
        setDetail(await res.json());
      } else {
        const j = await res.json().catch(() => ({}));
        setError(j.error || 'Unable to load request details.');
      }
    } catch {
      setError('Failed to load request details.');
    } finally {
      setLoadingDetail(false);
    }
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>, attachToRequestId?: string) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('Attachment must be 2 MB or smaller.');
      return;
    }
    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    const contentBase64 = btoa(binary);
    const item = { filename: file.name, mimeType: file.type || 'text/plain', contentBase64 };

    if (attachToRequestId) {
      const res = await customerFetch('/api/customer?route=workflow-request-attachment', {
        method: 'POST',
        body: JSON.stringify({ workRequestId: attachToRequestId, ...item }),
      });
      if (res.ok) {
        setNotice(`Attached "${file.name}".`);
        await openDetail(attachToRequestId);
      } else {
        const j = await res.json().catch(() => ({}));
        setError(j.error || 'Failed to upload attachment.');
      }
    } else {
      setPendingFiles((prev) => [...prev, item]);
    }
  }

  async function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      const res = await customerFetch('/api/customer?route=workflow-requests', {
        method: 'POST',
        body: JSON.stringify({ title, description, category, priority, dueDate: dueDate || null }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || 'Failed to submit work request.');
        return;
      }
      const createdId = json.request?.id;
      for (const f of pendingFiles) {
        await customerFetch('/api/customer?route=workflow-request-attachment', {
          method: 'POST',
          body: JSON.stringify({ workRequestId: createdId, ...f }),
        });
      }
      setTitle('');
      setDescription('');
      setDueDate('');
      setPendingFiles([]);
      setNotice(`Work request ${json.request?.requestCode || ''} submitted to ProfitMachines Admin.`);
      await loadAll();
      onNavigate('workflow/worklist');
    } catch {
      setError('Network error submitting work request.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePostComment(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId || !commentText.trim()) return;
    const res = await customerFetch('/api/customer?route=workflow-request-comment', {
      method: 'POST',
      body: JSON.stringify({ workRequestId: selectedId, body: commentText.trim() }),
    });
    if (res.ok) {
      setCommentText('');
      await openDetail(selectedId);
    } else {
      const j = await res.json().catch(() => ({}));
      setError(j.error || 'Failed to post comment.');
    }
  }

  async function handleRespondClarification(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId || !clarificationText.trim()) return;
    const res = await customerFetch('/api/customer?route=workflow-request-respond', {
      method: 'POST',
      body: JSON.stringify({ workRequestId: selectedId, message: clarificationText.trim() }),
    });
    if (res.ok) {
      setClarificationText('');
      setNotice('Clarification submitted; request returned to Admin Review.');
      await openDetail(selectedId);
      await loadAll();
    } else {
      const j = await res.json().catch(() => ({}));
      setError(j.error || 'Failed to submit clarification.');
    }
  }

  async function handleDownloadAttachment(attId: string) {
    const res = await customerFetch(`/api/customer?route=workflow-request-attachment&id=${encodeURIComponent(attId)}`);
    if (!res.ok) {
      setError('Unable to download attachment.');
      return;
    }
    const j = await res.json();
    const att = j.attachment;
    if (!att?.contentBase64) return;
    const link = document.createElement('a');
    link.href = `data:${att.mimeType};base64,${att.contentBase64}`;
    link.download = att.filename;
    link.click();
  }

  async function handleMarkNotificationRead(id: string) {
    await customerFetch('/api/customer?route=workflow-notifications', {
      method: 'POST',
      body: JSON.stringify({ id }),
    });
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  }

  const filteredRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return requests.filter((r) => {
      if (section === 'history' && r.status !== 'COMPLETED' && r.status !== 'REJECTED') return false;
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (priorityFilter !== 'ALL' && r.priority !== priorityFilter) return false;
      if (q && !`${r.requestCode} ${r.title} ${r.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [requests, section, statusFilter, priorityFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredRequests.length / pageSize));
  const pagedRequests = filteredRequests.slice((page - 1) * pageSize, page * pageSize);

  const stats = useMemo(() => {
    const total = requests.length;
    const active = requests.filter((r) => !['COMPLETED', 'REJECTED'].includes(r.status)).length;
    const needsInfo = requests.filter((r) => r.status === 'MORE_INFO_REQUIRED').length;
    const completed = requests.filter((r) => r.status === 'COMPLETED').length;
    const unreadNotifs = notifications.filter((n) => !n.isRead).length;
    return { total, active, needsInfo, completed, unreadNotifs };
  }, [requests, notifications]);

  return (
    <div className="space-y-5">
      {/* Header & Sub-navigation */}
      <section className="rounded-2xl bg-[#020617] px-6 py-4 text-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-block rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#60A5FA]">
              Workflow &amp; Work Management
            </span>
            <h2 className="mt-1 text-xl font-bold">Customer Work Requests &amp; Delivery Tracking</h2>
            <p className="text-xs text-slate-300">
              Submit requirements, upload supporting documents, respond to reviews, and monitor delivery progress.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadAll()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
            <button
              type="button"
              onClick={() => onNavigate('workflow/create')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <Plus className="h-3.5 w-3.5" /> New Request
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {[
            { id: 'workflow/dashboard', label: 'My Dashboard' },
            { id: 'workflow/assigned', label: 'My Assigned Workflows' },
            { id: 'workflow/create', label: 'Create Request' },
            { id: 'workflow/worklist', label: `My Worklist (${requests.length})` },
            { id: 'workflow/board', label: 'Workflow Board' },
            { id: 'workflow/notifications', label: `Notifications (${stats.unreadNotifs})` },
            { id: 'workflow/history', label: 'Work History' },
          ].map((t) => {
            const active = `workflow/${section}` === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onNavigate(t.id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  active ? 'bg-[#2563EB] text-white' : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </section>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span className="flex-1">{error}</span>
          <button type="button" onClick={() => setError(null)} className="text-rose-600 hover:underline">Dismiss</button>
        </div>
      )}
      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
          <span className="flex-1">{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="text-emerald-700 hover:underline">Dismiss</button>
        </div>
      )}

      {/* Assigned Business Workflows */}
      {section === 'assigned' && (
        <CustomerBusinessWorkflowsPanel onNavigate={onNavigate} notifications={notifications} />
      )}

      {/* 1. Dashboard Overview */}
      {section === 'dashboard' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-3 text-xs">
            <div>
              <div className="font-bold text-[#0F172A]">Structured Business Workflows &amp; Outcomes</div>
              <div className="text-[#475569]">View Admin-assigned workflows, complete customer tasks, and track live KPI targets.</div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('workflow/assigned')}
              className="rounded-lg bg-[#2563EB] px-3.5 py-1.5 font-semibold text-white hover:bg-[#1D4ED8]"
            >
              Open My Assigned Workflows →
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-xs">
              <div className="text-xs font-medium text-[#64748B]">Total Requests</div>
              <div className="mt-1 text-2xl font-bold text-[#0F172A]">{stats.total}</div>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-xs">
              <div className="text-xs font-medium text-[#64748B]">Active In Delivery</div>
              <div className="mt-1 text-2xl font-bold text-[#2563EB]">{stats.active}</div>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-xs">
              <div className="text-xs font-medium text-[#64748B]">Clarification Needed</div>
              <div className="mt-1 text-2xl font-bold text-amber-600">{stats.needsInfo}</div>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-xs">
              <div className="text-xs font-medium text-[#64748B]">Completed</div>
              <div className="mt-1 text-2xl font-bold text-[#10B981]">{stats.completed}</div>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0F172A]">Recent Work Requests</h3>
              <button
                type="button"
                onClick={() => onNavigate('workflow/worklist')}
                className="text-xs font-semibold text-[#2563EB] hover:underline"
              >
                View All →
              </button>
            </div>
            {requests.length === 0 ? (
              <p className="text-xs text-[#64748B]">
                No work requests submitted yet. Click &ldquo;New Request&rdquo; to submit your first requirement.
              </p>
            ) : (
              <div className="space-y-2">
                {requests.slice(0, 5).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => void openDetail(r.id)}
                    className="flex w-full items-center justify-between rounded-lg border border-[#E2E8F0] px-4 py-2.5 text-left hover:border-[#2563EB] hover:bg-[#F8FAFC]"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#0F172A]">
                        {r.requestCode} · {r.title}
                      </div>
                      <div className="text-[11px] text-[#64748B]">
                        {r.category} · Due: {r.dueDate || 'Not set'}
                      </div>
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${STATUS_BADGES[r.status] || 'bg-slate-100'}`}>
                      {r.status.replace(/_/g, ' ')}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. Create Work Request */}
      {section === 'create' && (
        <form onSubmit={handleCreateSubmit} className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs space-y-4">
          <h3 className="text-base font-bold text-[#0F172A]">Create New Work Request</h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="block space-y-1 md:col-span-2">
              <span className="text-xs font-semibold text-[#0F172A]">Title *</span>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Build Q1 Regional Lead Attribution Report"
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs text-[#0F172A]"
              />
            </label>
            <label className="block space-y-1 md:col-span-2">
              <span className="text-xs font-semibold text-[#0F172A]">Detailed Description &amp; Requirements *</span>
              <textarea
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe business goals, required metrics, data sources, and acceptance criteria..."
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs text-[#0F172A]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#0F172A]">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs text-[#0F172A]"
              >
                <option>Revenue Operations</option>
                <option>CRM &amp; Pipeline Analytics</option>
                <option>Marketing &amp; Attribution</option>
                <option>Data Integration</option>
                <option>Custom Reporting</option>
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#0F172A]">Priority</span>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as any)}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs text-[#0F172A]"
                >
                  <option value="LOW">LOW</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="URGENT">URGENT</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#0F172A]">Expected Due Date</span>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs text-[#0F172A]"
                />
              </label>
            </div>
          </div>

          <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-4 space-y-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#2563EB]">
              <FileUp className="h-4 w-4" /> Attach Supporting Document (PDF, CSV, XLSX, DOCX, PNG/JPG ≤ 2 MB)
              <input type="file" onChange={(e) => void handleFileSelect(e)} className="hidden" />
            </label>
            {pendingFiles.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {pendingFiles.map((f, idx) => (
                  <span key={idx} className="rounded-full bg-white border border-[#E2E8F0] px-2.5 py-0.5 text-[11px]">
                    {f.filename}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" /> {submitting ? 'Submitting...' : 'Submit to ProfitMachines Admin'}
            </button>
          </div>
        </form>
      )}

      {/* 3. Worklist / History Table */}
      {(section === 'worklist' || section === 'history') && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-[#64748B]" />
                <input
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
                  placeholder="Search requests..."
                  className="rounded-lg border border-[#E2E8F0] py-1.5 pr-3 pl-8 text-xs"
                />
              </div>
              {section === 'worklist' && (
                <select
                  value={statusFilter}
                  onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                  className="rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs"
                >
                  <option value="ALL">All Statuses</option>
                  {Object.keys(STATUS_BADGES).map((s) => (
                    <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                  ))}
                </select>
              )}
              <select
                value={priorityFilter}
                onChange={(e) => { setPriorityFilter(e.target.value); setPage(1); }}
                className="rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs"
              >
                <option value="ALL">All Priorities</option>
                <option value="URGENT">URGENT</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
              </select>
            </div>
            <span className="text-xs text-[#64748B]">{filteredRequests.length} request(s)</span>
          </div>

          <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="min-w-full divide-y divide-[#E2E8F0] text-xs">
              <thead className="bg-[#F8FAFC]">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold">Code</th>
                  <th className="px-3 py-2 text-left font-semibold">Title</th>
                  <th className="px-3 py-2 text-left font-semibold">Category</th>
                  <th className="px-3 py-2 text-left font-semibold">Priority</th>
                  <th className="px-3 py-2 text-left font-semibold">Status</th>
                  <th className="px-3 py-2 text-left font-semibold">Due Date</th>
                  <th className="px-3 py-2 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {pagedRequests.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-center text-[#64748B]">
                      No matching work requests found.
                    </td>
                  </tr>
                ) : (
                  pagedRequests.map((r) => (
                    <tr key={r.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-3 py-2 font-mono font-semibold text-[#0F172A]">{r.requestCode}</td>
                      <td className="px-3 py-2 font-medium text-[#0F172A]">{r.title}</td>
                      <td className="px-3 py-2 text-[#64748B]">{r.category}</td>
                      <td className="px-3 py-2">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${PRIORITY_BADGES[r.priority] || ''}`}>
                          {r.priority}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${STATUS_BADGES[r.status] || ''}`}>
                          {r.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-[#64748B]">{r.dueDate || '—'}</td>
                      <td className="px-3 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => void openDetail(r.id)}
                          className="rounded border border-[#E2E8F0] px-2.5 py-1 text-[11px] font-semibold text-[#2563EB] hover:bg-[#EFF6FF]"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-end gap-2 text-xs">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded border border-[#E2E8F0] px-2.5 py-1 disabled:opacity-40"
              >
                Prev
              </button>
              <span>Page {page} / {totalPages}</span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded border border-[#E2E8F0] px-2.5 py-1 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {/* 4. Kanban Workflow Board */}
      {section === 'board' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3 xl:grid-cols-5">
          {BOARD_COLUMNS.map((col) => {
            const colItems = requests.filter((r) => col.statuses.includes(r.status));
            return (
              <div key={col.key} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-bold text-[#0F172A]">
                  <span className="flex items-center gap-1.5">
                    <Kanban className="h-3.5 w-3.5 text-[#2563EB]" /> {col.label}
                  </span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] border border-[#E2E8F0]">
                    {colItems.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {colItems.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => void openDetail(r.id)}
                      className="block w-full rounded-lg border border-[#E2E8F0] bg-white p-3 text-left shadow-xs hover:border-[#2563EB]"
                    >
                      <div className="flex items-center justify-between text-[10px] text-[#64748B]">
                        <span className="font-mono font-semibold">{r.requestCode}</span>
                        <span className={`rounded px-1.5 py-0.5 font-bold ${PRIORITY_BADGES[r.priority] || ''}`}>
                          {r.priority}
                        </span>
                      </div>
                      <div className="mt-1 text-xs font-semibold text-[#0F172A]">{r.title}</div>
                      <div className="mt-1.5 text-[10px] font-semibold text-[#2563EB]">
                        {r.status.replace(/_/g, ' ')}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 5. Notifications */}
      {section === 'notifications' && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
            <Bell className="h-4 w-4 text-[#2563EB]" /> Workflow Notifications
          </h3>
          {notifications.length === 0 ? (
            <p className="text-xs text-[#64748B]">No workflow notifications yet.</p>
          ) : (
            <div className="space-y-2">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`flex items-start justify-between gap-3 rounded-lg border p-3 text-xs ${
                    n.isRead ? 'border-[#E2E8F0] bg-white' : 'border-blue-200 bg-[#EFF6FF]/60'
                  }`}
                >
                  <div>
                    <div className="font-bold text-[#0F172A]">{n.title}</div>
                    <p className="mt-0.5 text-[#475569]">{n.message}</p>
                    <div className="mt-1 text-[10px] text-[#64748B]">
                      {new Date(n.createdAt).toLocaleString()}
                    </div>
                  </div>
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => void handleMarkNotificationRead(n.id)}
                      className="shrink-0 rounded border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#2563EB]"
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 6. Work Request Details Drawer */}
      {selectedId && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40">
          <div className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#020617] px-5 py-4 text-white">
              <div>
                <div className="text-[11px] font-mono text-[#60A5FA]">{detail?.request?.requestCode || 'Loading...'}</div>
                <h3 className="text-base font-bold">{detail?.request?.title || 'Work Request Details'}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5 text-xs">
              {loadingDetail || !detail?.request ? (
                <p className="text-[#64748B]">Loading work request details...</p>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 font-bold ${STATUS_BADGES[detail.request.status] || ''}`}>
                      {detail.request.status.replace(/_/g, ' ')}
                    </span>
                    <span className={`rounded-full px-2.5 py-0.5 font-bold ${PRIORITY_BADGES[detail.request.priority] || ''}`}>
                      {detail.request.priority}
                    </span>
                    <span className="text-[#64748B]">Category: {detail.request.category}</span>
                    {detail.request.dueDate && <span className="text-[#64748B]">Due: {detail.request.dueDate}</span>}
                  </div>

                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                    <div className="font-bold text-[#0F172A]">Requirements Description</div>
                    <p className="mt-1 whitespace-pre-wrap text-[#334155]">{detail.request.description}</p>
                  </div>

                  {detail.request.rejectionReason && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-900">
                      <strong>Rejection Reason:</strong> {detail.request.rejectionReason}
                    </div>
                  )}

                  {detail.request.status === 'MORE_INFO_REQUIRED' && (
                    <form onSubmit={handleRespondClarification} className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-2">
                      <div className="font-bold text-amber-950">
                        Admin Clarification Request: {detail.request.clarificationNote}
                      </div>
                      <textarea
                        required
                        rows={2}
                        value={clarificationText}
                        onChange={(e) => setClarificationText(e.target.value)}
                        placeholder="Provide the requested clarification..."
                        className="w-full rounded-lg border border-amber-300 bg-white p-2 text-xs"
                      />
                      <button type="submit" className="rounded-lg bg-amber-700 px-3 py-1.5 font-semibold text-white">
                        Submit Clarification &amp; Resubmit
                      </button>
                    </form>
                  )}

                  {/* Attachments */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-[#0F172A]">Attachments ({detail.attachments?.length || 0})</h4>
                      <label className="inline-flex cursor-pointer items-center gap-1 font-semibold text-[#2563EB]">
                        <FileUp className="h-3.5 w-3.5" /> Add File
                        <input type="file" onChange={(e) => void handleFileSelect(e, detail.request.id)} className="hidden" />
                      </label>
                    </div>
                    {detail.attachments?.map((a: any) => (
                      <div key={a.id} className="flex items-center justify-between rounded-lg border border-[#E2E8F0] px-3 py-2">
                        <span>{a.filename} ({Math.ceil((a.sizeBytes || 0) / 1024)} KB)</span>
                        <button
                          type="button"
                          onClick={() => void handleDownloadAttachment(a.id)}
                          className="inline-flex items-center gap-1 font-semibold text-[#2563EB]"
                        >
                          <Download className="h-3.5 w-3.5" /> Download
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Comments */}
                  <div className="space-y-2">
                    <h4 className="flex items-center gap-1.5 font-bold text-[#0F172A]">
                      <MessageSquare className="h-3.5 w-3.5 text-[#2563EB]" /> Comments &amp; Progress Updates
                    </h4>
                    <div className="space-y-2">
                      {(detail.comments || []).map((c: any) => (
                        <div key={c.id} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                          <div className="flex items-center justify-between text-[10px] text-[#64748B]">
                            <span className="font-bold text-[#0F172A]">{c.authorRole}</span>
                            <span>{new Date(c.createdAt).toLocaleString()}</span>
                          </div>
                          <p className="mt-1 text-[#0F172A]">{c.body}</p>
                        </div>
                      ))}
                    </div>
                    <form onSubmit={handlePostComment} className="flex gap-2">
                      <input
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        placeholder="Add a customer-facing comment..."
                        className="flex-1 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs"
                      />
                      <button type="submit" className="rounded-lg bg-[#2563EB] px-3 py-1.5 font-semibold text-white">
                        Post
                      </button>
                    </form>
                  </div>

                  {/* Status Timeline */}
                  <div className="space-y-2">
                    <h4 className="flex items-center gap-1.5 font-bold text-[#0F172A]">
                      <Clock className="h-3.5 w-3.5 text-[#64748B]" /> Status Timeline
                    </h4>
                    <div className="space-y-1.5 border-l-2 border-[#E2E8F0] pl-3">
                      {(detail.history || []).map((h: any) => (
                        <div key={h.id} className="text-[11px]">
                          <span className="font-bold text-[#0F172A]">{h.toStatus.replace(/_/g, ' ')}</span>
                          {h.reason && <span className="text-[#475569]"> — {h.reason}</span>}
                          <div className="text-[10px] text-[#64748B]">
                            {h.actorRole} · {new Date(h.createdAt).toLocaleString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
