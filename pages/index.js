import { useState, useRef, useEffect } from 'react'
import Head from 'next/head'
import { INITIAL_DATA, fmt } from '../lib/data'

const NAV = [
  { id: 'dashboard', icon: '📊', label: 'Dashboard' },
  { id: 'jobs', icon: '🧹', label: 'Jobs' },
  { id: 'clients', icon: '👤', label: 'Clients' },
  { id: 'cleaners', icon: '👥', label: 'Cleaners' },
  { id: 'invoices', icon: '🧾', label: 'Invoices' },
  { id: 'expenses', icon: '💸', label: 'Expenses' },
  { id: 'reports', icon: '📈', label: 'Reports' },
  { id: 'ai', icon: '✨', label: 'AI Assistant' },
]

const JOB_STATUS_COLORS = { scheduled: 'blue', completed: 'green', cancelled: 'red', 'in-progress': 'yellow' }
const EXPENSE_CATEGORIES = ['Supplies', 'Equipment', 'Mileage', 'Marketing', 'Insurance', 'Other']
const AI_SUGGESTIONS = [
  'Write a quote for a 4-bedroom deep clean',
  'Draft a follow-up email for unpaid invoice',
  'How can I grow my cleaning business?',
  'Write a late payment reminder for Sandra Kim',
  'What should I charge for a move-out clean?',
]

export default function SparkDesk() {
  const [page, setPage] = useState('dashboard')
  const [data, setData] = useState(INITIAL_DATA)
  const [modal, setModal] = useState(null)
  const [selectedClient, setSelectedClient] = useState(null)
  const [selectedJob, setSelectedJob] = useState(null)
  const [aiMessages, setAiMessages] = useState([
    { role: 'assistant', text: "Hi! I'm your SparkDesk assistant. I can help you write quotes, draft client emails, handle complaints, and answer any questions about running your cleaning business. What do you need?" }
  ])
  const [aiInput, setAiInput] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const messagesEndRef = useRef(null)

  const [jobForm, setJobForm] = useState({ clientId: '', cleanerIds: [], date: '', time: '', duration: '', amount: '', notes: '' })
  const [clientForm, setClientForm] = useState({ name: '', email: '', phone: '', address: '', type: 'recurring', frequency: 'Weekly', rate: '', notes: '' })
  const [cleanerForm, setCleanerForm] = useState({ name: '', email: '', phone: '', role: 'Cleaner', payType: 'hourly', payRate: '' })
  const [expenseForm, setExpenseForm] = useState({ description: '', amount: '', date: '', category: 'Supplies' })
  const [invoiceForm, setInvoiceForm] = useState({ clientId: '', jobId: '', amount: '', dueDate: '' })

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [aiMessages])

  const getClient = (id) => data.clients.find(c => c.id === parseInt(id))
  const getCleaner = (id) => data.cleaners.find(c => c.id === parseInt(id))

  const todayJobs = data.jobs.filter(j => j.date === new Date().toISOString().split('T')[0] || j.date === '2026-06-16')
  const completedJobs = data.jobs.filter(j => j.status === 'completed')
  const totalRevenue = completedJobs.reduce((s, j) => s + j.amount, 0)
  const totalExpenses = data.expenses.reduce((s, e) => s + e.amount, 0)
  const unpaidInvoices = data.invoices.filter(i => i.status === 'unpaid')
  const unpaidTotal = unpaidInvoices.reduce((s, i) => s + i.amount, 0)
  const scheduledJobs = data.jobs.filter(j => j.status === 'scheduled')

  const cleanerPay = data.cleaners.map(cleaner => {
    const cleanerJobs = completedJobs.filter(j => j.cleanerIds.includes(cleaner.id))
    let totalPay = 0
    if (cleaner.payType === 'percentage') {
      totalPay = cleanerJobs.reduce((s, j) => s + (j.amount * cleaner.payRate / 100), 0)
    } else {
      totalPay = cleanerJobs.reduce((s, j) => s + (j.duration * cleaner.payRate), 0)
    }
    return { ...cleaner, totalPay, jobCount: cleanerJobs.length }
  })

  const callAI = async (userMsg) => {
    const ctx = `Cleaning business stats: ${data.clients.length} clients, ${data.cleaners.length} cleaners, ${data.jobs.length} jobs this month. Revenue: ${fmt(totalRevenue)}. Expenses: ${fmt(totalExpenses)}. Unpaid invoices: ${fmt(unpaidTotal)}. Scheduled jobs: ${scheduledJobs.length}.`
    setAiMessages(m => [...m, { role: 'user', text: userMsg }])
    setAiLoading(true)
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: userMsg,
          systemPrompt: `You are SparkDesk AI, a helpful assistant for cleaning business owners. Be practical and specific. Write in plain conversational text only — no markdown, no asterisks, no bullet dashes, no tables. Just clear natural paragraphs. Business context: ${ctx}`
        })
      })
      const json = await res.json()
      setAiMessages(m => [...m, { role: 'assistant', text: json.text || 'Sorry, something went wrong.' }])
    } catch {
      setAiMessages(m => [...m, { role: 'assistant', text: 'Connection error. Please try again.' }])
    }
    setAiLoading(false)
  }

  const sendAI = () => { if (!aiInput.trim() || aiLoading) return; callAI(aiInput); setAiInput('') }

  const generateInvoicePDF = async (invoice) => {
    const client = getClient(invoice.clientId)
    const { jsPDF } = await import('jspdf')
    const doc = new jsPDF()
    doc.setFillColor(34, 197, 94); doc.rect(0, 0, 210, 40, 'F')
    doc.setTextColor(255, 255, 255); doc.setFontSize(22); doc.setFont('helvetica', 'bold')
    doc.text('SparkDesk', 20, 18)
    doc.setFontSize(11); doc.setFont('helvetica', 'normal')
    doc.text('Cleaning Services Invoice', 20, 28)
    doc.setTextColor(0, 0, 0); doc.setFontSize(11)
    doc.text(`Invoice #${invoice.id}`, 20, 52)
    doc.text(`Client: ${client?.name}`, 20, 60)
    doc.text(`Date Sent: ${invoice.dateSent}`, 20, 68)
    doc.text(`Due Date: ${invoice.dueDate}`, 20, 76)
    doc.line(20, 82, 190, 82)
    doc.setFont('helvetica', 'bold'); doc.setFontSize(14)
    doc.text('Amount Due:', 20, 96)
    doc.setTextColor(34, 197, 94); doc.setFontSize(20)
    doc.text(fmt(invoice.amount), 80, 96)
    doc.setTextColor(0, 0, 0); doc.setFontSize(10); doc.setFont('helvetica', 'normal')
    doc.text('Thank you for your business!', 20, 116)
    doc.save(`invoice-${invoice.id}-${client?.name?.replace(/\s+/g, '-')}.pdf`)
  }

  const addItem = (key, item) => setData(d => ({ ...d, [key]: [...d[key], { ...item, id: Date.now() }] }))

  const markJobComplete = (jobId) => {
    setData(d => ({ ...d, jobs: d.jobs.map(j => j.id === jobId ? { ...j, status: 'completed' } : j) }))
  }

  const markInvoicePaid = (invoiceId) => {
    setData(d => ({ ...d, invoices: d.invoices.map(i => i.id === invoiceId ? { ...i, status: 'paid', datePaid: new Date().toISOString().split('T')[0] } : i) }))
  }

  return (
    <>
      <Head>
        <title>SparkDesk — Cleaning Business Management</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <div className="app-layout">
        <aside className="sidebar">
          <div className="sidebar-logo">
            <div className="logo-mark">
              <div className="logo-icon">✨</div>
              <div className="logo-text">Spark<span>Desk</span></div>
            </div>
            <div className="logo-sub">Cleaning Business Manager</div>
          </div>
          <nav className="sidebar-nav">
            <div className="nav-section">
              <div className="nav-section-label">Menu</div>
              {NAV.map(n => (
                <button key={n.id} className={`nav-item${page === n.id ? ' active' : ''}`} onClick={() => setPage(n.id)}>
                  <span className="nav-icon">{n.icon}</span>{n.label}
                  {n.id === 'invoices' && unpaidInvoices.length > 0 && <span className="badge red" style={{ marginLeft: 'auto', fontSize: 10, padding: '1px 6px' }}>{unpaidInvoices.length}</span>}
                  {n.id === 'jobs' && scheduledJobs.length > 0 && <span className="badge blue" style={{ marginLeft: 'auto', fontSize: 10, padding: '1px 6px' }}>{scheduledJobs.length}</span>}
                </button>
              ))}
            </div>
          </nav>
          <div className="sidebar-footer">
            <div className="user-pill">
              <div className="user-avatar">RH</div>
              <div>
                <div className="user-name">Ryan Hammond</div>
                <div className="user-plan">✦ Pro Plan</div>
              </div>
            </div>
          </div>
        </aside>

        <div className="main-content">
          <div className="topbar">
            <div className="topbar-title">{NAV.find(n => n.id === page)?.icon} {NAV.find(n => n.id === page)?.label}</div>
            <div className="topbar-actions">
              <span className="topbar-month">{data.currentMonth}</span>
              {page === 'jobs' && <button className="primary sm" onClick={() => setModal('job')}>+ Schedule Job</button>}
              {page === 'clients' && <button className="primary sm" onClick={() => setModal('client')}>+ Add Client</button>}
              {page === 'cleaners' && <button className="primary sm" onClick={() => setModal('cleaner')}>+ Add Cleaner</button>}
              {page === 'expenses' && <button className="primary sm" onClick={() => setModal('expense')}>+ Add Expense</button>}
              {page === 'invoices' && <button className="primary sm" onClick={() => setModal('invoice')}>+ Create Invoice</button>}
            </div>
          </div>

          {/* DASHBOARD */}
          {page === 'dashboard' && (
            <div className="page">
              <div className="page-header">
                <div className="page-title">Good morning, Ryan 👋</div>
                <div className="page-sub">{data.currentMonth} — here's your business at a glance</div>
              </div>
              <div className="stats-grid">
                <div className="stat-card"><div className="stat-label">💰 Revenue</div><div className="stat-value text-green">{fmt(totalRevenue)}</div><div className="stat-change up">{completedJobs.length} jobs completed</div></div>
                <div className="stat-card"><div className="stat-label">📅 Scheduled Jobs</div><div className="stat-value">{scheduledJobs.length}</div><div className="stat-change">upcoming this month</div></div>
                <div className="stat-card"><div className="stat-label">🧾 Unpaid Invoices</div><div className="stat-value text-red">{fmt(unpaidTotal)}</div><div className="stat-change down">{unpaidInvoices.length} outstanding</div></div>
                <div className="stat-card"><div className="stat-label">📈 Net Profit</div><div className="stat-value text-green">{fmt(totalRevenue - totalExpenses)}</div><div className="stat-change">after expenses</div></div>
              </div>

              {unpaidInvoices.length > 0 && (
                <div style={{ marginBottom: '1.5rem' }}>
                  <div className="alert yellow"><span>🧾 {unpaidInvoices.length} unpaid invoice{unpaidInvoices.length > 1 ? 's' : ''} totaling {fmt(unpaidTotal)}</span><button className="sm" onClick={() => setPage('invoices')}>View →</button></div>
                </div>
              )}

              <div className="grid-2">
                <div className="card">
                  <div className="card-header"><span className="card-title">Today's Jobs</span><button className="ghost sm" onClick={() => setPage('jobs')}>View all →</button></div>
                  {todayJobs.length === 0 ? (
                    <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text2)', fontSize: 13 }}>No jobs scheduled today</div>
                  ) : (
                    <div className="table-wrap"><table><thead><tr><th>Client</th><th>Time</th><th>Amount</th><th>Status</th></tr></thead><tbody>
                      {todayJobs.map(j => <tr key={j.id}>
                        <td><strong>{getClient(j.clientId)?.name}</strong></td>
                        <td>{j.time}</td>
                        <td>{fmt(j.amount)}</td>
                        <td><span className={`badge ${JOB_STATUS_COLORS[j.status]}`}>{j.status}</span></td>
                      </tr>)}
                    </tbody></table></div>
                  )}
                </div>
                <div className="card">
                  <div className="card-header"><span className="card-title">Top Clients</span><button className="ghost sm" onClick={() => setPage('clients')}>View all →</button></div>
                  <div className="table-wrap"><table><thead><tr><th>Client</th><th>Type</th><th>Rate</th></tr></thead><tbody>
                    {data.clients.slice(0, 5).map(c => <tr key={c.id}>
                      <td><strong>{c.name}</strong></td>
                      <td><span className={`badge ${c.type === 'recurring' ? 'green' : 'blue'}`}>{c.type}</span></td>
                      <td>{fmt(c.rate)}</td>
                    </tr>)}
                  </tbody></table></div>
                </div>
              </div>
            </div>
          )}

          {/* JOBS */}
          {page === 'jobs' && (
            <div className="page">
              <div className="page-header"><div className="page-title">Jobs</div><div className="page-sub">{data.jobs.length} total · {scheduledJobs.length} scheduled · {completedJobs.length} completed</div></div>
              <div className="card"><div className="table-wrap"><table>
                <thead><tr><th>Client</th><th>Date</th><th>Time</th><th>Duration</th><th>Cleaners</th><th>Amount</th><th>Status</th><th></th></tr></thead>
                <tbody>{[...data.jobs].sort((a, b) => new Date(b.date) - new Date(a.date)).map(j => <tr key={j.id}>
                  <td><strong>{getClient(j.clientId)?.name}</strong>{j.notes && <div style={{ fontSize: 11, color: 'var(--text2)' }}>{j.notes}</div>}</td>
                  <td style={{ fontSize: 12 }}>{j.date}</td>
                  <td>{j.time}</td>
                  <td>{j.duration}h</td>
                  <td style={{ fontSize: 12 }}>{j.cleanerIds.map(id => getCleaner(id)?.name?.split(' ')[0]).join(', ')}</td>
                  <td>{fmt(j.amount)}</td>
                  <td><span className={`badge ${JOB_STATUS_COLORS[j.status]}`}>{j.status}</span></td>
                  <td>{j.status === 'scheduled' && <button className="sm success" onClick={() => markJobComplete(j.id)}>Complete</button>}</td>
                </tr>)}</tbody>
              </table></div></div>
            </div>
          )}

          {/* CLIENTS */}
          {page === 'clients' && (
            <div className="page">
              <div className="page-header"><div className="page-title">Clients</div><div className="page-sub">{data.clients.length} total · {data.clients.filter(c => c.type === 'recurring').length} recurring</div></div>
              <div className="card"><div className="table-wrap"><table>
                <thead><tr><th>Name</th><th>Contact</th><th>Address</th><th>Type</th><th>Frequency</th><th>Rate</th><th>Notes</th></tr></thead>
                <tbody>{data.clients.map(c => <tr key={c.id}>
                  <td><strong>{c.name}</strong></td>
                  <td style={{ fontSize: 12 }}>{c.email}<br />{c.phone}</td>
                  <td style={{ fontSize: 12 }}>{c.address}</td>
                  <td><span className={`badge ${c.type === 'recurring' ? 'green' : 'blue'}`}>{c.type}</span></td>
                  <td>{c.frequency}</td>
                  <td>{fmt(c.rate)}</td>
                  <td style={{ fontSize: 12, color: 'var(--text2)' }}>{c.notes}</td>
                </tr>)}</tbody>
              </table></div></div>
            </div>
          )}

          {/* CLEANERS */}
          {page === 'cleaners' && (
            <div className="page">
              <div className="page-header"><div className="page-title">Cleaners</div><div className="page-sub">{data.cleaners.length} staff members</div></div>
              <div className="card" style={{ marginBottom: '1rem' }}>
                <div className="card-header"><span className="card-title">Staff & Payroll</span></div>
                <div className="table-wrap"><table>
                  <thead><tr><th>Name</th><th>Role</th><th>Pay Type</th><th>Rate</th><th>Jobs This Month</th><th>Estimated Pay</th></tr></thead>
                  <tbody>{cleanerPay.map(c => <tr key={c.id}>
                    <td><strong>{c.name}</strong><div style={{ fontSize: 11, color: 'var(--text2)' }}>{c.email} · {c.phone}</div></td>
                    <td>{c.role}</td>
                    <td><span className="badge gray">{c.payType}</span></td>
                    <td>{c.payType === 'percentage' ? `${c.payRate}%` : `${fmt(c.payRate)}/hr`}</td>
                    <td>{c.jobCount}</td>
                    <td className="text-green"><strong>{fmt(c.totalPay)}</strong></td>
                  </tr>)}</tbody>
                </table></div>
              </div>
              <div className="stat-card" style={{ maxWidth: 300 }}>
                <div className="stat-label">Total Payroll This Month</div>
                <div className="stat-value text-green">{fmt(cleanerPay.reduce((s, c) => s + c.totalPay, 0))}</div>
              </div>
            </div>
          )}

          {/* INVOICES */}
          {page === 'invoices' && (
            <div className="page">
              <div className="page-header"><div className="page-title">Invoices</div><div className="page-sub">{data.invoices.length} total · {unpaidInvoices.length} unpaid · {fmt(unpaidTotal)} outstanding</div></div>
              <div className="card"><div className="table-wrap"><table>
                <thead><tr><th>Invoice</th><th>Client</th><th>Amount</th><th>Sent</th><th>Due</th><th>Status</th><th></th></tr></thead>
                <tbody>{data.invoices.map(i => <tr key={i.id}>
                  <td><strong>#{i.id}</strong></td>
                  <td>{getClient(i.clientId)?.name}</td>
                  <td>{fmt(i.amount)}</td>
                  <td style={{ fontSize: 12 }}>{i.dateSent}</td>
                  <td style={{ fontSize: 12 }}>{i.dueDate}</td>
                  <td><span className={`badge ${i.status === 'paid' ? 'green' : 'red'}`}>{i.status}</span></td>
                  <td style={{ display: 'flex', gap: 6 }}>
                    <button className="sm" onClick={() => generateInvoicePDF(i)}>⬇ PDF</button>
                    {i.status === 'unpaid' && <button className="sm success" onClick={() => markInvoicePaid(i.id)}>Mark Paid</button>}
                  </td>
                </tr>)}</tbody>
              </table></div></div>
            </div>
          )}

          {/* EXPENSES */}
          {page === 'expenses' && (
            <div className="page">
              <div className="page-header"><div className="page-title">Expenses</div><div className="page-sub">Total: {fmt(totalExpenses)} · {data.expenses.length} transactions</div></div>
              <div className="card"><div className="table-wrap"><table>
                <thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Amount</th></tr></thead>
                <tbody>{[...data.expenses].sort((a, b) => new Date(b.date) - new Date(a.date)).map(e => <tr key={e.id}>
                  <td style={{ fontSize: 12 }}>{e.date}</td>
                  <td>{e.description}</td>
                  <td><span className="badge gray">{e.category}</span></td>
                  <td className="text-red font-mono">−{fmt(e.amount)}</td>
                </tr>)}</tbody>
              </table></div></div>
            </div>
          )}

          {/* REPORTS */}
          {page === 'reports' && (
            <div className="page">
              <div className="page-header"><div className="page-title">Reports</div><div className="page-sub">{data.currentMonth} business summary</div></div>
              <div className="stats-grid">
                <div className="stat-card"><div className="stat-label">Gross Revenue</div><div className="stat-value text-green">{fmt(totalRevenue)}</div></div>
                <div className="stat-card"><div className="stat-label">Total Expenses</div><div className="stat-value text-red">{fmt(totalExpenses)}</div></div>
                <div className="stat-card"><div className="stat-label">Payroll</div><div className="stat-value">{fmt(cleanerPay.reduce((s, c) => s + c.totalPay, 0))}</div></div>
                <div className="stat-card"><div className="stat-label">Net Profit</div><div className="stat-value text-green">{fmt(totalRevenue - totalExpenses)}</div></div>
              </div>
              <div className="grid-2">
                <div className="card">
                  <div className="card-header"><span className="card-title">Profit & Loss</span></div>
                  <div className="card-body">
                    {[
                      { label: 'Gross Revenue', val: totalRevenue, pos: true, bold: false },
                      { label: 'Supplies & Expenses', val: -totalExpenses, pos: false, bold: false },
                      { label: 'Staff Payroll', val: -cleanerPay.reduce((s, c) => s + c.totalPay, 0), pos: false, bold: false },
                      { label: 'Net Profit', val: totalRevenue - totalExpenses - cleanerPay.reduce((s, c) => s + c.totalPay, 0), pos: true, bold: true },
                    ].map((r, i) => <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 0', borderBottom: '1px solid var(--border)', fontSize: r.bold ? 14 : 13, fontWeight: r.bold ? 700 : 400 }}>
                      <span>{r.label}</span>
                      <span style={{ color: r.val >= 0 ? 'var(--green)' : 'var(--red)' }}>{r.val < 0 ? `−${fmt(Math.abs(r.val))}` : fmt(r.val)}</span>
                    </div>)}
                  </div>
                </div>
                <div className="card">
                  <div className="card-header"><span className="card-title">Staff Performance</span></div>
                  <div className="card-body">
                    {cleanerPay.map(c => <div key={c.id} style={{ marginBottom: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                        <span>{c.name}</span>
                        <span className="text-green">{fmt(c.totalPay)}</span>
                      </div>
                      <div className="progress-bar"><div className="progress-fill" style={{ width: `${Math.min((c.totalPay / Math.max(...cleanerPay.map(x => x.totalPay))) * 100, 100)}%` }} /></div>
                      <div style={{ fontSize: 11, color: 'var(--text2)', marginTop: 3 }}>{c.jobCount} jobs · {c.payType === 'percentage' ? `${c.payRate}% of job` : `${fmt(c.payRate)}/hr`}</div>
                    </div>)}
                  </div>
                </div>
              </div>
              <div className="card" style={{ marginTop: '1rem' }}>
                <div className="card-header">
                  <span className="card-title">Revenue by Client</span>
                  <button className="primary sm" onClick={() => {
                    const rows = data.clients.map(c => {
                      const clientJobs = completedJobs.filter(j => j.clientId === c.id)
                      return `${c.name},${c.type},${clientJobs.length},${clientJobs.reduce((s, j) => s + j.amount, 0)}`
                    })
                    const csv = ['Client,Type,Jobs,Revenue', ...rows].join('\n')
                    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `revenue-${data.currentMonth.replace(/\s+/g, '-')}.csv`; a.click()
                  }}>⬇ Export CSV</button>
                </div>
                <div className="table-wrap"><table>
                  <thead><tr><th>Client</th><th>Type</th><th>Jobs</th><th>Revenue</th></tr></thead>
                  <tbody>{data.clients.map(c => {
                    const clientJobs = completedJobs.filter(j => j.clientId === c.id)
                    const revenue = clientJobs.reduce((s, j) => s + j.amount, 0)
                    return <tr key={c.id}><td><strong>{c.name}</strong></td><td><span className={`badge ${c.type === 'recurring' ? 'green' : 'blue'}`}>{c.type}</span></td><td>{clientJobs.length}</td><td className="text-green">{fmt(revenue)}</td></tr>
                  })}</tbody>
                </table></div>
              </div>
            </div>
          )}

          {/* AI */}
          {page === 'ai' && (
            <div className="ai-panel">
              <div className="ai-suggestions">
                {AI_SUGGESTIONS.map((s, i) => <button key={i} className="ai-suggestion" onClick={() => callAI(s)}>{s}</button>)}
              </div>
              <div className="ai-messages">
                {aiMessages.map((m, i) => <div key={i} className={`ai-msg ${m.role}`}><div className="ai-avatar">{m.role === 'assistant' ? '✨' : '👤'}</div><div className="ai-bubble">{m.text}</div></div>)}
                {aiLoading && <div className="ai-msg assistant"><div className="ai-avatar">✨</div><div className="ai-bubble" style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span className="spinner dark" /> Thinking...</div></div>}
                <div ref={messagesEndRef} />
              </div>
              <div className="ai-input-bar">
                <input className="ai-input" type="text" placeholder="Ask anything about your cleaning business..." value={aiInput} onChange={e => setAiInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendAI()} />
                <button className="primary" onClick={sendAI} disabled={aiLoading || !aiInput.trim()}>Send</button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* JOB MODAL */}
      {modal === 'job' && <div className="modal-overlay" onClick={() => setModal(null)}><div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header"><span className="modal-title">Schedule Job</span><button className="ghost sm" onClick={() => setModal(null)}>✕</button></div>
        <div className="modal-body">
          <div className="form-group"><label className="form-label">Client</label><select value={jobForm.clientId} onChange={e => setJobForm(f => ({ ...f, clientId: e.target.value }))}><option value="">Select client...</option>{data.clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Date</label><input type="date" value={jobForm.date} onChange={e => setJobForm(f => ({ ...f, date: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Time</label><input type="time" value={jobForm.time} onChange={e => setJobForm(f => ({ ...f, time: e.target.value }))} /></div>
          </div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Duration (hours)</label><input type="number" value={jobForm.duration} onChange={e => setJobForm(f => ({ ...f, duration: e.target.value }))} placeholder="2" /></div>
            <div className="form-group"><label className="form-label">Amount ($)</label><input type="number" value={jobForm.amount} onChange={e => setJobForm(f => ({ ...f, amount: e.target.value }))} placeholder="150" /></div>
          </div>
          <div className="form-group"><label className="form-label">Assign Cleaners</label><select multiple value={jobForm.cleanerIds} onChange={e => setJobForm(f => ({ ...f, cleanerIds: [...e.target.selectedOptions].map(o => parseInt(o.value)) }))} style={{ height: 90 }}>{data.cleaners.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select><div style={{ fontSize: 11, color: 'var(--text2)', marginTop: 4 }}>Hold Ctrl/Cmd to select multiple</div></div>
          <div className="form-group"><label className="form-label">Notes</label><input type="text" value={jobForm.notes} onChange={e => setJobForm(f => ({ ...f, notes: e.target.value }))} placeholder="Any special instructions..." /></div>
        </div>
        <div className="modal-footer">
          <button onClick={() => setModal(null)}>Cancel</button>
          <button className="primary" onClick={() => { addItem('jobs', { ...jobForm, clientId: parseInt(jobForm.clientId), amount: parseFloat(jobForm.amount) || 0, duration: parseFloat(jobForm.duration) || 0, status: 'scheduled', invoiceId: null }); setModal(null); setJobForm({ clientId: '', cleanerIds: [], date: '', time: '', duration: '', amount: '', notes: '' }) }}>Schedule Job</button>
        </div>
      </div></div>}

      {/* CLIENT MODAL */}
      {modal === 'client' && <div className="modal-overlay" onClick={() => setModal(null)}><div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header"><span className="modal-title">Add Client</span><button className="ghost sm" onClick={() => setModal(null)}>✕</button></div>
        <div className="modal-body">
          <div className="form-group"><label className="form-label">Full Name</label><input type="text" value={clientForm.name} onChange={e => setClientForm(f => ({ ...f, name: e.target.value }))} placeholder="Jane Smith" /></div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Email</label><input type="email" value={clientForm.email} onChange={e => setClientForm(f => ({ ...f, email: e.target.value }))} placeholder="jane@email.com" /></div>
            <div className="form-group"><label className="form-label">Phone</label><input type="text" value={clientForm.phone} onChange={e => setClientForm(f => ({ ...f, phone: e.target.value }))} placeholder="704-555-0000" /></div>
          </div>
          <div className="form-group"><label className="form-label">Address</label><input type="text" value={clientForm.address} onChange={e => setClientForm(f => ({ ...f, address: e.target.value }))} placeholder="123 Main St, City NC" /></div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Client Type</label><select value={clientForm.type} onChange={e => setClientForm(f => ({ ...f, type: e.target.value }))}><option value="recurring">Recurring</option><option value="one-time">One-time</option></select></div>
            <div className="form-group"><label className="form-label">Frequency</label><select value={clientForm.frequency} onChange={e => setClientForm(f => ({ ...f, frequency: e.target.value }))}><option>Weekly</option><option>Biweekly</option><option>Monthly</option><option>One-time</option></select></div>
          </div>
          <div className="form-group"><label className="form-label">Rate ($)</label><input type="number" value={clientForm.rate} onChange={e => setClientForm(f => ({ ...f, rate: e.target.value }))} placeholder="150" /></div>
          <div className="form-group"><label className="form-label">Notes</label><input type="text" value={clientForm.notes} onChange={e => setClientForm(f => ({ ...f, notes: e.target.value }))} placeholder="Special instructions, access info, preferences..." /></div>
        </div>
        <div className="modal-footer">
          <button onClick={() => setModal(null)}>Cancel</button>
          <button className="primary" onClick={() => { addItem('clients', { ...clientForm, rate: parseFloat(clientForm.rate) || 0 }); setModal(null); setClientForm({ name: '', email: '', phone: '', address: '', type: 'recurring', frequency: 'Weekly', rate: '', notes: '' }) }}>Add Client</button>
        </div>
      </div></div>}

      {/* CLEANER MODAL */}
      {modal === 'cleaner' && <div className="modal-overlay" onClick={() => setModal(null)}><div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header"><span className="modal-title">Add Cleaner</span><button className="ghost sm" onClick={() => setModal(null)}>✕</button></div>
        <div className="modal-body">
          <div className="form-group"><label className="form-label">Full Name</label><input type="text" value={cleanerForm.name} onChange={e => setCleanerForm(f => ({ ...f, name: e.target.value }))} placeholder="Maria Garcia" /></div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Email</label><input type="email" value={cleanerForm.email} onChange={e => setCleanerForm(f => ({ ...f, email: e.target.value }))} placeholder="maria@email.com" /></div>
            <div className="form-group"><label className="form-label">Phone</label><input type="text" value={cleanerForm.phone} onChange={e => setCleanerForm(f => ({ ...f, phone: e.target.value }))} placeholder="704-555-0000" /></div>
          </div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Role</label><select value={cleanerForm.role} onChange={e => setCleanerForm(f => ({ ...f, role: e.target.value }))}><option>Cleaner</option><option>Lead Cleaner</option><option>Supervisor</option></select></div>
            <div className="form-group"><label className="form-label">Pay Type</label><select value={cleanerForm.payType} onChange={e => setCleanerForm(f => ({ ...f, payType: e.target.value }))}><option value="hourly">Hourly</option><option value="percentage">% of Job</option></select></div>
          </div>
          <div className="form-group"><label className="form-label">{cleanerForm.payType === 'hourly' ? 'Hourly Rate ($)' : 'Percentage of Job (%)'}</label><input type="number" value={cleanerForm.payRate} onChange={e => setCleanerForm(f => ({ ...f, payRate: e.target.value }))} placeholder={cleanerForm.payType === 'hourly' ? '18' : '50'} /></div>
        </div>
        <div className="modal-footer">
          <button onClick={() => setModal(null)}>Cancel</button>
          <button className="primary" onClick={() => { addItem('cleaners', { ...cleanerForm, payRate: parseFloat(cleanerForm.payRate) || 0, status: 'active' }); setModal(null); setCleanerForm({ name: '', email: '', phone: '', role: 'Cleaner', payType: 'hourly', payRate: '' }) }}>Add Cleaner</button>
        </div>
      </div></div>}

      {/* EXPENSE MODAL */}
      {modal === 'expense' && <div className="modal-overlay" onClick={() => setModal(null)}><div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header"><span className="modal-title">Add Expense</span><button className="ghost sm" onClick={() => setModal(null)}>✕</button></div>
        <div className="modal-body">
          <div className="form-group"><label className="form-label">Description</label><input type="text" value={expenseForm.description} onChange={e => setExpenseForm(f => ({ ...f, description: e.target.value }))} placeholder="What did you buy?" /></div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Amount ($)</label><input type="number" value={expenseForm.amount} onChange={e => setExpenseForm(f => ({ ...f, amount: e.target.value }))} placeholder="0.00" /></div>
            <div className="form-group"><label className="form-label">Date</label><input type="date" value={expenseForm.date} onChange={e => setExpenseForm(f => ({ ...f, date: e.target.value }))} /></div>
          </div>
          <div className="form-group"><label className="form-label">Category</label><select value={expenseForm.category} onChange={e => setExpenseForm(f => ({ ...f, category: e.target.value }))}>{EXPENSE_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></div>
        </div>
        <div className="modal-footer">
          <button onClick={() => setModal(null)}>Cancel</button>
          <button className="primary" onClick={() => { addItem('expenses', { ...expenseForm, amount: parseFloat(expenseForm.amount) || 0 }); setModal(null); setExpenseForm({ description: '', amount: '', date: '', category: 'Supplies' }) }}>Add Expense</button>
        </div>
      </div></div>}

      {/* INVOICE MODAL */}
      {modal === 'invoice' && <div className="modal-overlay" onClick={() => setModal(null)}><div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header"><span className="modal-title">Create Invoice</span><button className="ghost sm" onClick={() => setModal(null)}>✕</button></div>
        <div className="modal-body">
          <div className="form-group"><label className="form-label">Client</label><select value={invoiceForm.clientId} onChange={e => setInvoiceForm(f => ({ ...f, clientId: e.target.value }))}><option value="">Select client...</option>{data.clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Amount ($)</label><input type="number" value={invoiceForm.amount} onChange={e => setInvoiceForm(f => ({ ...f, amount: e.target.value }))} placeholder="0.00" /></div>
            <div className="form-group"><label className="form-label">Due Date</label><input type="date" value={invoiceForm.dueDate} onChange={e => setInvoiceForm(f => ({ ...f, dueDate: e.target.value }))} /></div>
          </div>
        </div>
        <div className="modal-footer">
          <button onClick={() => setModal(null)}>Cancel</button>
          <button className="primary" onClick={() => { addItem('invoices', { ...invoiceForm, clientId: parseInt(invoiceForm.clientId), amount: parseFloat(invoiceForm.amount) || 0, status: 'unpaid', dateSent: new Date().toISOString().split('T')[0], datePaid: null, jobId: null }); setModal(null); setInvoiceForm({ clientId: '', jobId: '', amount: '', dueDate: '' }) }}>Create Invoice</button>
        </div>
      </div></div>}
    </>
  )
}
