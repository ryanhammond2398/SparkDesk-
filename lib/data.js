export const INITIAL_DATA = {
  clients: [
    { id: 1, name: 'Sarah Mitchell', email: 'smitchell@email.com', phone: '704-555-0101', address: '412 Elm St, Belmont NC', type: 'recurring', frequency: 'Weekly', rate: 150, notes: 'Has 2 dogs, use pet-friendly products' },
    { id: 2, name: 'James Thornton', email: 'jthornton@email.com', phone: '704-555-0102', address: '88 Oakwood Dr, Gastonia NC', type: 'recurring', frequency: 'Biweekly', rate: 200, notes: 'Leave key under mat' },
    { id: 3, name: 'Sandra Kim', email: 'skim@email.com', phone: '704-555-0103', address: '17 Maple Ct, Charlotte NC', type: 'one-time', frequency: 'One-time', rate: 300, notes: 'Move-out clean' },
    { id: 4, name: 'Robert Chang', email: 'rchang@email.com', phone: '704-555-0104', address: '201 Lakeview Blvd, Gastonia NC', type: 'recurring', frequency: 'Weekly', rate: 175, notes: 'Office building, after hours only' },
    { id: 5, name: 'Emily Torres', email: 'etorres@email.com', phone: '704-555-0105', address: '55 Pine Ridge Rd, Belmont NC', type: 'recurring', frequency: 'Monthly', rate: 250, notes: 'Deep clean each visit' },
  ],
  cleaners: [
    { id: 1, name: 'Maria Garcia', email: 'mgarcia@email.com', phone: '704-555-0201', role: 'Lead Cleaner', payType: 'percentage', payRate: 50, status: 'active' },
    { id: 2, name: 'Tasha Williams', email: 'twilliams@email.com', phone: '704-555-0202', role: 'Cleaner', payType: 'hourly', payRate: 18, status: 'active' },
    { id: 3, name: 'Luis Hernandez', email: 'lhernandez@email.com', phone: '704-555-0203', role: 'Cleaner', payType: 'hourly', payRate: 16, status: 'active' },
    { id: 4, name: 'Joy Okafor', email: 'jokafor@email.com', phone: '704-555-0204', role: 'Lead Cleaner', payType: 'percentage', payRate: 45, status: 'active' },
  ],
  jobs: [
    { id: 1, clientId: 1, cleanerIds: [1, 2], date: '2026-06-16', time: '9:00 AM', duration: 2, status: 'completed', amount: 150, notes: '', invoiceId: 1 },
    { id: 2, clientId: 2, cleanerIds: [3], date: '2026-06-16', time: '1:00 PM', duration: 3, status: 'scheduled', amount: 200, notes: '', invoiceId: null },
    { id: 3, clientId: 4, cleanerIds: [1, 3], date: '2026-06-17', time: '6:00 PM', duration: 4, status: 'scheduled', amount: 175, notes: 'After hours access code: 4521', invoiceId: null },
    { id: 4, clientId: 3, cleanerIds: [1, 2, 4], date: '2026-06-15', time: '8:00 AM', duration: 6, status: 'completed', amount: 300, notes: 'Move-out clean', invoiceId: 2 },
    { id: 5, clientId: 5, cleanerIds: [4], date: '2026-06-18', time: '10:00 AM', duration: 4, status: 'scheduled', amount: 250, notes: '', invoiceId: null },
  ],
  invoices: [
    { id: 1, clientId: 1, jobId: 1, amount: 150, status: 'paid', dateSent: '2026-06-16', datePaid: '2026-06-16', dueDate: '2026-06-23' },
    { id: 2, clientId: 3, jobId: 4, amount: 300, status: 'unpaid', dateSent: '2026-06-15', datePaid: null, dueDate: '2026-06-22' },
  ],
  expenses: [
    { id: 1, description: 'Cleaning supplies - Costco', amount: 87.50, date: '2026-06-10', category: 'Supplies' },
    { id: 2, description: 'Vacuum repair', amount: 45.00, date: '2026-06-08', category: 'Equipment' },
    { id: 3, description: 'Gas - June week 1', amount: 62.00, date: '2026-06-07', category: 'Mileage' },
    { id: 4, description: 'Microfiber cloths x20', amount: 28.00, date: '2026-06-12', category: 'Supplies' },
  ],
  currentMonth: 'June 2026',
}

export const fmt = (n) => (n || 0).toLocaleString('en-US', { style: 'currency', currency: 'USD' })
