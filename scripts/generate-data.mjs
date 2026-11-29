import fs from 'node:fs'
import path from 'node:path'
import { jsPDF } from 'jspdf'

const root = process.cwd()
const dataDir = path.join(root, 'src', 'data')
const samplesDir = path.join(root, 'public', 'samples')
fs.mkdirSync(dataDir, { recursive: true })
fs.mkdirSync(samplesDir, { recursive: true })

// 40 vendors distributed cleanly across the 4 mismatch reasons:
// - Vendor filed nil 3B: 9 vendors, ₹11,80,000
// - Vendor filed late: 14 vendors, ₹12,30,000
// - Not in GSTR-2B: 11 vendors, ₹9,40,000
// - Our booking error: 6 vendors, ₹4,70,000
// Total: 40 vendors, 63 invoices, ₹38,20,000
// Actions: Defend ₹24,10,000 | Reverse ITC ₹9,60,000 | Chase vendor ₹4,50,000 (12 vendors)

const vendorSpecs = [
  // --- FIRST 10 VISIBLE ROWS (EXACT ORDER FROM SCREEN 3) ---
  {
    vendor_name: 'Shree Ganesh Forgings Pvt Ltd',
    vendor_gstin: '27AAHCS2214K1Z3',
    reasonGroup: 'nil3b',
    gstr1_status: 'FILED',
    gstr1_filed_date: '2024-07-11',
    gstr3b_status: 'NIL',
    tax_paid: false,
    subsequent_drc03_paid: false,
    reminders_sent: 0,
    response_pending: false,
    status_label: 'GSTR-1 filed · GSTR-3B nil for Jun 2024',
    invoices: [
      { invoice_no: 'SGF/24-25/1182', invoice_date: '12 Jun 2024', return_period: 'Jun 2024', itc_claimed: 486200 },
    ],
  },
  {
    vendor_name: 'Deccan Precision Castings LLP',
    vendor_gstin: '27AAJFD7781Q1Z9',
    reasonGroup: 'late',
    gstr1_status: 'FILED_LATE',
    gstr1_filed_date: '2025-03-18',
    gstr3b_status: 'FILED_LATE',
    tax_paid: true,
    status_label: 'GSTR-1 filed 18 Mar 2025 · tax paid',
    invoices: [
      { invoice_no: 'DPC/1043', invoice_date: '03 Aug 2024', return_period: 'Aug 2024', itc_claimed: 392450 },
    ],
  },
  {
    vendor_name: 'Om Sai Rubber Moulders',
    vendor_gstin: '27ABEPO5532L1ZT',
    reasonGroup: 'not2b',
    gstr1_status: 'NOT_FILED',
    gstr1_filed_date: null,
    gstr3b_status: 'NOT_FILED',
    tax_paid: false,
    reported_in_later_gstr1: false,
    reminders_sent: 1,
    response_pending: true,
    status_label: 'No GSTR-1 for Sep 2024 yet',
    invoices: [
      { invoice_no: 'OSRM-552', invoice_date: '21 Sep 2024', return_period: 'Sep 2024', itc_claimed: 174300 },
    ],
  },
  {
    vendor_name: 'Vishwakarma Auto Electricals',
    vendor_gstin: '06AAFCV3318H1Z2',
    reasonGroup: 'late',
    gstr1_status: 'FILED_LATE',
    gstr1_filed_date: '2025-01-11',
    gstr3b_status: 'FILED_LATE',
    tax_paid: true,
    status_label: 'GSTR-1 filed 11 Jan 2025 · tax paid',
    invoices: [
      { invoice_no: 'VAE/2024/2291', invoice_date: '15 Oct 2024', return_period: 'Oct 2024', itc_claimed: 261000 },
    ],
  },
  {
    vendor_name: 'Patil Engineering Works',
    vendor_gstin: '27AAQFP6620D1Z5',
    reasonGroup: 'booking_typo',
    gstr1_status: 'FILED',
    gstr1_filed_date: '2024-12-10',
    gstr3b_status: 'FILED',
    tax_paid: true,
    status_label: 'In 2B as PEW/24-25/77 · typo in our books',
    invoices: [
      {
        invoice_no: 'PEW/24-25/077',
        invoice_date: '09 Nov 2024',
        return_period: 'Nov 2024',
        itc_claimed: 112800,
        g2b_invoice_no: 'PEW/24-25/77',
        g2b_note: 'In 2B as PEW/24-25/77 · typo in our books',
      },
    ],
  },
  {
    vendor_name: 'Jai Hind Steel Traders',
    vendor_gstin: '27AAGCJ9045B1ZW',
    reasonGroup: 'nil3b',
    gstr1_status: 'FILED',
    gstr1_filed_date: '2024-12-11',
    gstr3b_status: 'NIL',
    tax_paid: false,
    subsequent_drc03_paid: false,
    reminders_sent: 2,
    response_pending: true,
    status_label: 'GSTR-3B nil · 2 reminders sent',
    invoices: [
      { invoice_no: 'JHST/3381', invoice_date: '28 Nov 2024', return_period: 'Nov 2024', itc_claimed: 105600 },
    ],
  },
  {
    vendor_name: 'Coimbatore Bearing Supplies Pvt Ltd',
    vendor_gstin: '33AADCC4417R1Z8',
    reasonGroup: 'not2b',
    gstr1_status: 'FILED_LATER',
    gstr1_filed_date: '2025-05-10',
    gstr3b_status: 'FILED',
    tax_paid: true,
    reported_in_later_gstr1: true,
    status_label: 'Reported in GSTR-1 of Apr 2025',
    invoices: [
      { invoice_no: 'CBS/INV/9912', invoice_date: '06 Dec 2024', return_period: 'Dec 2024', itc_claimed: 218900 },
    ],
  },
  {
    vendor_name: 'Mahalaxmi Packaging Industries',
    vendor_gstin: '27AAMFM2290E1Z4',
    reasonGroup: 'nil3b',
    gstr1_status: 'FILED',
    gstr1_filed_date: '2025-02-11',
    gstr3b_status: 'NIL',
    tax_paid: false,
    subsequent_drc03_paid: false,
    reminders_sent: 0,
    response_pending: false,
    status_label: 'GSTR-1 filed · GSTR-3B nil for Jan 2025',
    invoices: [
      { invoice_no: 'MPI/1876', invoice_date: '17 Jan 2025', return_period: 'Jan 2025', itc_claimed: 68400 },
    ],
  },
  {
    vendor_name: 'Sahyadri Fasteners Pvt Ltd',
    vendor_gstin: '27AAECS8871P1Z1',
    reasonGroup: 'late',
    gstr1_status: 'FILED_LATE',
    gstr1_filed_date: '2025-05-02',
    gstr3b_status: 'FILED_LATE',
    tax_paid: true,
    status_label: 'GSTR-1 filed 2 May 2025 · tax paid',
    invoices: [
      { invoice_no: 'SF/24-25/4410', invoice_date: '04 Feb 2025', return_period: 'Feb 2025', itc_claimed: 146250 },
    ],
  },
  {
    vendor_name: 'Rajkot Auto Pressings',
    vendor_gstin: '24AAKFR5509N1ZB',
    reasonGroup: 'booking_dup',
    gstr1_status: 'FILED',
    gstr1_filed_date: '2025-04-11',
    gstr3b_status: 'FILED',
    tax_paid: true,
    status_label: 'Booked twice in our ERP',
    invoices: [
      {
        invoice_no: 'RAP/2025/118',
        invoice_date: '22 Mar 2025',
        return_period: 'Mar 2025',
        itc_claimed: 94800,
        is_duplicate_booking: true,
      },
    ],
  },

  // --- REMAINING 6 VENDORS IN "Vendor filed nil 3B" (total 9 vendors, ₹11,80,000) ---
  // Currently nil3b sum = 486200 + 105600 + 68400 = 660200. Need 519800:
  // Reverse ITC: 310600 (2 vendors) | Chase vendor: 100100 (3 vendors) | Defend DRC-03: 109100 (1 vendor)
  {
    vendor_name: 'Narmada Alloy Foundries',
    vendor_gstin: '24AABCN4412D1Z9',
    reasonGroup: 'nil3b',
    gstr1_status: 'FILED',
    gstr1_filed_date: '2024-09-11',
    gstr3b_status: 'NIL',
    tax_paid: false,
    subsequent_drc03_paid: false,
    reminders_sent: 0,
    response_pending: false,
    status_label: 'GSTR-1 filed · GSTR-3B nil for Aug 2024',
    invoices: [
      { invoice_no: 'NAF/24-25/412', invoice_date: '14 Aug 2024', return_period: 'Aug 2024', itc_claimed: 112400 },
      { invoice_no: 'NAF/24-25/455', invoice_date: '27 Aug 2024', return_period: 'Aug 2024', itc_claimed: 84200 },
    ],
  },
  {
    vendor_name: 'Kaveri Industrial Coatings',
    vendor_gstin: '29AAECK7723M1Z6',
    reasonGroup: 'nil3b',
    gstr1_status: 'FILED',
    gstr1_filed_date: '2024-11-11',
    gstr3b_status: 'NIL',
    tax_paid: false,
    subsequent_drc03_paid: false,
    reminders_sent: 0,
    response_pending: false,
    status_label: 'GSTR-1 filed · GSTR-3B nil for Oct 2024',
    invoices: [
      { invoice_no: 'KIC/24/908', invoice_date: '19 Oct 2024', return_period: 'Oct 2024', itc_claimed: 114000 },
    ],
  },
  {
    vendor_name: 'Solapur Tooling & Dies',
    vendor_gstin: '27AADCS8834E1Z2',
    reasonGroup: 'nil3b',
    gstr1_status: 'FILED',
    gstr1_filed_date: '2024-10-11',
    gstr3b_status: 'NIL',
    tax_paid: false,
    subsequent_drc03_paid: false,
    reminders_sent: 1,
    response_pending: true,
    status_label: 'GSTR-3B nil · 1 reminder sent',
    invoices: [
      { invoice_no: 'STD/24-25/190', invoice_date: '05 Sep 2024', return_period: 'Sep 2024', itc_claimed: 38500 },
    ],
  },
  {
    vendor_name: 'Pimpri Hydraulics Pvt Ltd',
    vendor_gstin: '27AABCP3391K1Z8',
    reasonGroup: 'nil3b',
    gstr1_status: 'FILED',
    gstr1_filed_date: '2025-01-11',
    gstr3b_status: 'NIL',
    tax_paid: false,
    subsequent_drc03_paid: false,
    reminders_sent: 2,
    response_pending: true,
    status_label: 'GSTR-3B nil · 2 reminders sent',
    invoices: [
      { invoice_no: 'PHPL/24/712', invoice_date: '11 Dec 2024', return_period: 'Dec 2024', itc_claimed: 34600 },
    ],
  },
  {
    vendor_name: 'Navsari Gasket Enterprises',
    vendor_gstin: '24AAFCN6621H1Z5',
    reasonGroup: 'nil3b',
    gstr1_status: 'FILED',
    gstr1_filed_date: '2025-02-11',
    gstr3b_status: 'NIL',
    tax_paid: false,
    subsequent_drc03_paid: false,
    reminders_sent: 1,
    response_pending: true,
    status_label: 'GSTR-3B nil · 1 reminder sent',
    invoices: [
      { invoice_no: 'NGE/25/104', invoice_date: '23 Jan 2025', return_period: 'Jan 2025', itc_claimed: 27000 },
    ],
  },
  {
    vendor_name: 'Bhosari Precision Gears',
    vendor_gstin: '27AABCB9182Q1Z4',
    reasonGroup: 'nil3b',
    gstr1_status: 'FILED',
    gstr1_filed_date: '2024-08-11',
    gstr3b_status: 'NIL',
    tax_paid: true,
    subsequent_drc03_paid: true,
    reminders_sent: 1,
    response_pending: false,
    status_label: 'GSTR-3B nil · later paid via DRC-03',
    invoices: [
      { invoice_no: 'BPG/24-25/318', invoice_date: '14 Jul 2024', return_period: 'Jul 2024', itc_claimed: 61200 },
      { invoice_no: 'BPG/24-25/342', invoice_date: '29 Jul 2024', return_period: 'Jul 2024', itc_claimed: 47900 },
    ],
  },

  // --- REMAINING 11 VENDORS IN "Vendor filed late" (total 14 vendors, ₹12,30,000) ---
  // Existing: 392450 + 261000 + 146250 = 799700. Need 430300 across 11 vendors.
  {
    vendor_name: 'Aurangabad Sheet Metal Works',
    vendor_gstin: '27AABCA5512L1Z7',
    reasonGroup: 'late',
    gstr1_status: 'FILED_LATE',
    gstr1_filed_date: '2025-04-19',
    gstr3b_status: 'FILED_LATE',
    tax_paid: true,
    status_label: 'GSTR-1 filed 19 Apr 2025 · tax paid',
    invoices: [
      { invoice_no: 'ASMW/24/502', invoice_date: '18 May 2024', return_period: 'May 2024', itc_claimed: 31500 },
      { invoice_no: 'ASMW/24/539', invoice_date: '29 May 2024', return_period: 'May 2024', itc_claimed: 24800 },
    ],
  },
  {
    vendor_name: 'Chakan CNC Components',
    vendor_gstin: '27AACCC7189M1Z1',
    reasonGroup: 'late',
    gstr1_status: 'FILED_LATE',
    gstr1_filed_date: '2025-04-22',
    gstr3b_status: 'FILED_LATE',
    tax_paid: true,
    status_label: 'GSTR-1 filed 22 Apr 2025 · tax paid',
    invoices: [
      { invoice_no: 'CCC/24-25/884', invoice_date: '07 Jun 2024', return_period: 'Jun 2024', itc_claimed: 42600 },
      { invoice_no: 'CCC/24-25/910', invoice_date: '22 Jun 2024', return_period: 'Jun 2024', itc_claimed: 19400 },
    ],
  },
  {
    vendor_name: 'Manesar Auto Springs Pvt Ltd',
    vendor_gstin: '06AAECM3490P1Z3',
    reasonGroup: 'late',
    gstr1_status: 'FILED_LATE',
    gstr1_filed_date: '2025-05-06',
    gstr3b_status: 'FILED_LATE',
    tax_paid: true,
    status_label: 'GSTR-1 filed 6 May 2025 · tax paid',
    invoices: [
      { invoice_no: 'MAS/24/1120', invoice_date: '10 Jul 2024', return_period: 'Jul 2024', itc_claimed: 36800 },
      { invoice_no: 'MAS/24/1148', invoice_date: '24 Jul 2024', return_period: 'Jul 2024', itc_claimed: 22400 },
    ],
  },
  {
    vendor_name: 'Hosur Die Casters LLP',
    vendor_gstin: '33AAEFH8812N1Z9',
    reasonGroup: 'late',
    gstr1_status: 'FILED_LATE',
    gstr1_filed_date: '2025-04-28',
    gstr3b_status: 'FILED_LATE',
    tax_paid: true,
    status_label: 'GSTR-1 filed 28 Apr 2025 · tax paid',
    invoices: [
      { invoice_no: 'HDC/24-25/661', invoice_date: '04 Aug 2024', return_period: 'Aug 2024', itc_claimed: 28900 },
      { invoice_no: 'HDC/24-25/695', invoice_date: '19 Aug 2024', return_period: 'Aug 2024', itc_claimed: 17300 },
    ],
  },
  {
    vendor_name: 'Satara Brake Systems',
    vendor_gstin: '27AADCS1209R1Z6',
    reasonGroup: 'late',
    gstr1_status: 'FILED_LATE',
    gstr1_filed_date: '2025-05-09',
    gstr3b_status: 'FILED_LATE',
    tax_paid: true,
    status_label: 'GSTR-1 filed 9 May 2025 · tax paid',
    invoices: [
      { invoice_no: 'SBS/24/304', invoice_date: '12 Sep 2024', return_period: 'Sep 2024', itc_claimed: 33200 },
    ],
  },
  {
    vendor_name: 'Faridabad Stamping Corp',
    vendor_gstin: '06AABCF9023E1Z8',
    reasonGroup: 'late',
    gstr1_status: 'FILED_LATE',
    gstr1_filed_date: '2025-04-25',
    gstr3b_status: 'FILED_LATE',
    tax_paid: true,
    status_label: 'GSTR-1 filed 25 Apr 2025 · tax paid',
    invoices: [
      { invoice_no: 'FSC/24-25/719', invoice_date: '08 Oct 2024', return_period: 'Oct 2024', itc_claimed: 29500 },
      { invoice_no: 'FSC/24-25/742', invoice_date: '21 Oct 2024', return_period: 'Oct 2024', itc_claimed: 16800 },
    ],
  },
  {
    vendor_name: 'Kolhapur Iron & Alloys',
    vendor_gstin: '27AAECK4481G1Z2',
    reasonGroup: 'late',
    gstr1_status: 'FILED_LATE',
    gstr1_filed_date: '2025-05-14',
    gstr3b_status: 'FILED_LATE',
    tax_paid: true,
    status_label: 'GSTR-1 filed 14 May 2025 · tax paid',
    invoices: [
      { invoice_no: 'KIA/24/529', invoice_date: '11 Nov 2024', return_period: 'Nov 2024', itc_claimed: 27400 },
    ],
  },
  {
    vendor_name: 'Belgaum Turned Parts Pvt Ltd',
    vendor_gstin: '29AABCB3371J1Z4',
    reasonGroup: 'late',
    gstr1_status: 'FILED_LATE',
    gstr1_filed_date: '2025-05-16',
    gstr3b_status: 'FILED_LATE',
    tax_paid: true,
    status_label: 'GSTR-1 filed 16 May 2025 · tax paid',
    invoices: [
      { invoice_no: 'BTPL/24/982', invoice_date: '09 Dec 2024', return_period: 'Dec 2024', itc_claimed: 24100 },
    ],
  },
  {
    vendor_name: 'Vadodara Polymer Seals',
    vendor_gstin: '24AAECV6610K1Z5',
    reasonGroup: 'late',
    gstr1_status: 'FILED_LATE',
    gstr1_filed_date: '2025-05-18',
    gstr3b_status: 'FILED_LATE',
    tax_paid: true,
    status_label: 'GSTR-1 filed 18 May 2025 · tax paid',
    invoices: [
      { invoice_no: 'VPS/25/114', invoice_date: '15 Jan 2025', return_period: 'Jan 2025', itc_claimed: 22900 },
    ],
  },
  {
    vendor_name: 'Nashik Wiring Harnesses',
    vendor_gstin: '27AABCN7742B1Z7',
    reasonGroup: 'late',
    gstr1_status: 'FILED_LATE',
    gstr1_filed_date: '2025-05-20',
    gstr3b_status: 'FILED_LATE',
    tax_paid: true,
    status_label: 'GSTR-1 filed 20 May 2025 · tax paid',
    invoices: [
      { invoice_no: 'NWH/25/208', invoice_date: '06 Feb 2025', return_period: 'Feb 2025', itc_claimed: 28400 },
    ],
  },
  {
    vendor_name: 'Peenya Precision Machineries',
    vendor_gstin: '29AADCP2291L1Z0',
    reasonGroup: 'late',
    gstr1_status: 'FILED_LATE',
    gstr1_filed_date: '2025-05-22',
    gstr3b_status: 'FILED_LATE',
    tax_paid: true,
    status_label: 'GSTR-1 filed 22 May 2025 · tax paid',
    invoices: [
      { invoice_no: 'PPM/25/331', invoice_date: '14 Mar 2025', return_period: 'Mar 2025', itc_claimed: 24300 },
    ],
  },

  // --- REMAINING 9 VENDORS IN "Not in GSTR-2B" (total 11 vendors, ₹9,40,000) ---
  // Existing: Om Sai (174300, Chase) + Coimbatore Bearing (218900, Defend) = 393200.
  // Need: 70000 across 7 Chase vendors + 476800 across 2 Defend vendors = 546800.
  {
    vendor_name: 'Chennai Precision Valves Pvt Ltd',
    vendor_gstin: '33AAECC5519Q1Z2',
    reasonGroup: 'not2b',
    gstr1_status: 'FILED_LATER',
    gstr1_filed_date: '2025-05-11',
    gstr3b_status: 'FILED',
    tax_paid: true,
    reported_in_later_gstr1: true,
    status_label: 'Reported in GSTR-1 of Apr 2025',
    invoices: [
      { invoice_no: 'CPVL/24-25/812', invoice_date: '19 Nov 2024', return_period: 'Nov 2024', itc_claimed: 162400 },
      { invoice_no: 'CPVL/24-25/894', invoice_date: '29 Dec 2024', return_period: 'Dec 2024', itc_claimed: 118600 },
    ],
  },
  {
    vendor_name: 'Thane Industrial Lubricants',
    vendor_gstin: '27AABCT9934H1Z6',
    reasonGroup: 'not2b',
    gstr1_status: 'FILED_LATER',
    gstr1_filed_date: '2025-06-10',
    gstr3b_status: 'FILED',
    tax_paid: true,
    reported_in_later_gstr1: true,
    status_label: 'Reported in GSTR-1 of May 2025',
    invoices: [
      { invoice_no: 'TIL/24-25/442', invoice_date: '11 Feb 2025', return_period: 'Feb 2025', itc_claimed: 108400 },
      { invoice_no: 'TIL/24-25/489', invoice_date: '07 Mar 2025', return_period: 'Mar 2025', itc_claimed: 87400 },
    ],
  },
  {
    vendor_name: 'Ranjangaon Plastic Moulds',
    vendor_gstin: '27AAECR3312J1Z8',
    reasonGroup: 'not2b',
    gstr1_status: 'NOT_FILED',
    gstr1_filed_date: null,
    gstr3b_status: 'NOT_FILED',
    tax_paid: false,
    reported_in_later_gstr1: false,
    reminders_sent: 1,
    response_pending: true,
    status_label: 'No GSTR-1 for Aug 2024 yet',
    invoices: [
      { invoice_no: 'RPM/24/118', invoice_date: '16 Aug 2024', return_period: 'Aug 2024', itc_claimed: 12400 },
    ],
  },
  {
    vendor_name: 'Gurgaon Spring & Wire Co',
    vendor_gstin: '06AABCG6629D1Z1',
    reasonGroup: 'not2b',
    gstr1_status: 'NOT_FILED',
    gstr1_filed_date: null,
    gstr3b_status: 'NOT_FILED',
    tax_paid: false,
    reported_in_later_gstr1: false,
    reminders_sent: 2,
    response_pending: true,
    status_label: 'No GSTR-1 for Oct 2024 yet',
    invoices: [
      { invoice_no: 'GSW/24/309', invoice_date: '19 Oct 2024', return_period: 'Oct 2024', itc_claimed: 11200 },
    ],
  },
  {
    vendor_name: 'Talegaon Surface Treatments',
    vendor_gstin: '27AADCT2298K1Z4',
    reasonGroup: 'not2b',
    gstr1_status: 'NOT_FILED',
    gstr1_filed_date: null,
    gstr3b_status: 'NOT_FILED',
    tax_paid: false,
    reported_in_later_gstr1: false,
    reminders_sent: 1,
    response_pending: true,
    status_label: 'No GSTR-1 for Nov 2024 yet',
    invoices: [
      { invoice_no: 'TST/24/415', invoice_date: '25 Nov 2024', return_period: 'Nov 2024', itc_claimed: 9800 },
    ],
  },
  {
    vendor_name: 'Ambad Metal Finishing',
    vendor_gstin: '27AABCA8841E1Z9',
    reasonGroup: 'not2b',
    gstr1_status: 'NOT_FILED',
    gstr1_filed_date: null,
    gstr3b_status: 'NOT_FILED',
    tax_paid: false,
    reported_in_later_gstr1: false,
    reminders_sent: 1,
    response_pending: true,
    status_label: 'No GSTR-1 for Dec 2024 yet',
    invoices: [
      { invoice_no: 'AMF/24/522', invoice_date: '14 Dec 2024', return_period: 'Dec 2024', itc_claimed: 9500 },
    ],
  },
  {
    vendor_name: 'Sanand Precision Tubes',
    vendor_gstin: '24AAECS4412P1Z3',
    reasonGroup: 'not2b',
    gstr1_status: 'NOT_FILED',
    gstr1_filed_date: null,
    gstr3b_status: 'NOT_FILED',
    tax_paid: false,
    reported_in_later_gstr1: false,
    reminders_sent: 2,
    response_pending: true,
    status_label: 'No GSTR-1 for Jan 2025 yet',
    invoices: [
      { invoice_no: 'SPT/25/109', invoice_date: '19 Jan 2025', return_period: 'Jan 2025', itc_claimed: 9100 },
    ],
  },
  {
    vendor_name: 'Bawal Auto Filters',
    vendor_gstin: '06AAFCB7712M1Z6',
    reasonGroup: 'not2b',
    gstr1_status: 'NOT_FILED',
    gstr1_filed_date: null,
    gstr3b_status: 'NOT_FILED',
    tax_paid: false,
    reported_in_later_gstr1: false,
    reminders_sent: 1,
    response_pending: true,
    status_label: 'No GSTR-1 for Feb 2025 yet',
    invoices: [
      { invoice_no: 'BAF/25/214', invoice_date: '12 Feb 2025', return_period: 'Feb 2025', itc_claimed: 9200 },
    ],
  },
  {
    vendor_name: 'Shirwal Castings & Alloys',
    vendor_gstin: '27AADCS6621N1Z5',
    reasonGroup: 'not2b',
    gstr1_status: 'NOT_FILED',
    gstr1_filed_date: null,
    gstr3b_status: 'NOT_FILED',
    tax_paid: false,
    reported_in_later_gstr1: false,
    reminders_sent: 1,
    response_pending: true,
    status_label: 'No GSTR-1 for Mar 2025 yet',
    invoices: [
      { invoice_no: 'SCA/25/301', invoice_date: '18 Mar 2025', return_period: 'Mar 2025', itc_claimed: 8800 },
    ],
  },

  // --- REMAINING 4 VENDORS IN "Our booking error" (total 6 vendors, ₹4,70,000) ---
  // Existing: Patil (112800, Defend) + Rajkot (94800, Reverse) = 207600.
  // Need 262400 across 4 Defend typo/date-mismatch vendors.
  {
    vendor_name: 'Kothrud Sheet Components',
    vendor_gstin: '27AABCK5519L1Z8',
    reasonGroup: 'booking_typo',
    gstr1_status: 'FILED',
    gstr1_filed_date: '2024-07-11',
    gstr3b_status: 'FILED',
    tax_paid: true,
    status_label: 'In 2B as KSC/24-25/88 · prefix typo in our books',
    invoices: [
      {
        invoice_no: 'KSC-24-25-088',
        invoice_date: '21 Jun 2024',
        return_period: 'Jun 2024',
        itc_claimed: 46200,
        g2b_invoice_no: 'KSC/24-25/88',
        g2b_note: 'In 2B as KSC/24-25/88 · prefix typo in our books',
      },
      {
        invoice_no: 'KSC-24-25-102',
        invoice_date: '29 Jun 2024',
        return_period: 'Jun 2024',
        itc_claimed: 31400,
        g2b_invoice_no: 'KSC/24-25/102',
        g2b_note: 'In 2B as KSC/24-25/102 · prefix typo in our books',
      },
    ],
  },
  {
    vendor_name: 'Sriperumbudur Elastomers',
    vendor_gstin: '33AAECS1192Q1Z4',
    reasonGroup: 'booking_typo',
    gstr1_status: 'FILED',
    gstr1_filed_date: '2024-09-11',
    gstr3b_status: 'FILED',
    tax_paid: true,
    status_label: 'In 2B under Aug 2024 · booked in Sep 2024',
    invoices: [
      {
        invoice_no: 'SPE/24/419',
        invoice_date: '02 Sep 2024',
        return_period: 'Sep 2024',
        itc_claimed: 68500,
        g2b_invoice_no: 'SPE/2024/419',
        g2b_note: 'In 2B as SPE/2024/419 · year format mismatch',
      },
    ],
  },
  {
    vendor_name: 'Waluj Tool Room Services',
    vendor_gstin: '27AAECW8821D1Z2',
    reasonGroup: 'booking_typo',
    gstr1_status: 'FILED',
    gstr1_filed_date: '2024-12-11',
    gstr3b_status: 'FILED',
    tax_paid: true,
    status_label: 'In 2B as WTRS/0912 · leading zero mismatch',
    invoices: [
      {
        invoice_no: 'WTRS/912',
        invoice_date: '14 Nov 2024',
        return_period: 'Nov 2024',
        itc_claimed: 41300,
        g2b_invoice_no: 'WTRS/0912',
        g2b_note: 'In 2B as WTRS/0912 · leading zero mismatch',
      },
      {
        invoice_no: 'WTRS/945',
        invoice_date: '26 Nov 2024',
        return_period: 'Nov 2024',
        itc_claimed: 24500,
        g2b_invoice_no: 'WTRS/0945',
        g2b_note: 'In 2B as WTRS/0945 · leading zero mismatch',
      },
    ],
  },
  {
    vendor_name: 'Jamshedpur Alloy Castings',
    vendor_gstin: '20AABCJ4490P1Z7',
    reasonGroup: 'booking_typo',
    gstr1_status: 'FILED',
    gstr1_filed_date: '2025-02-11',
    gstr3b_status: 'FILED',
    tax_paid: true,
    status_label: 'In 2B as JAC/25/0071 · typo in our books',
    invoices: [
      {
        invoice_no: 'JAC/25/71',
        invoice_date: '18 Jan 2025',
        return_period: 'Jan 2025',
        itc_claimed: 50500,
        g2b_invoice_no: 'JAC/25/0071',
        g2b_note: 'In 2B as JAC/25/0071 · typo in our books',
      },
    ],
  },
]

// Let's check invoice count and add extra invoices to existing vendors if < 63 so total === 63!
let currentCount = vendorSpecs.reduce((s, v) => s + v.invoices.length, 0)
console.log('Initial vendor count:', vendorSpecs.length, 'Initial invoice count:', currentCount)

// We want exactly 63 invoices. Let's split single-invoice amounts (in vendors AFTER the first 10) cleanly so total stays exact!
// Wait: let's see how many extra invoices we need: 63 - currentCount
const needed = 63 - currentCount
// Pick multi-line splits among vendors index >= 10 whose invoice > 20000
let splitDone = 0
for (let i = 10; i < vendorSpecs.length && splitDone < needed; i++) {
  const v = vendorSpecs[i]
  const inv = v.invoices[0]
  if (inv.itc_claimed >= 20000 && v.reasonGroup !== 'booking_dup') {
    const part1 = Math.round((inv.itc_claimed * 0.58) / 100) * 100
    const part2 = inv.itc_claimed - part1
    inv.itc_claimed = part1
    const clone = {
      ...inv,
      invoice_no: inv.invoice_no + 'B',
      itc_claimed: part2,
    }
    if (inv.g2b_invoice_no) {
      clone.g2b_invoice_no = inv.g2b_invoice_no + 'B'
    }
    v.invoices.push(clone)
    splitDone++
  }
}

const purchaseRegister = []
const gstr2b = []
const vendorFilings = []

let invSeq = 1
for (const v of vendorSpecs) {
  vendorFilings.push({
    vendor_gstin: v.vendor_gstin,
    vendor_name: v.vendor_name,
    gstr1_status: v.gstr1_status,
    gstr1_filed_date: v.gstr1_filed_date || null,
    gstr3b_status: v.gstr3b_status,
    tax_paid: Boolean(v.tax_paid),
    reported_in_later_gstr1: Boolean(v.reported_in_later_gstr1),
    subsequent_drc03_paid: Boolean(v.subsequent_drc03_paid),
    reminders_sent: v.reminders_sent || 0,
    response_pending: Boolean(v.response_pending),
    status_label: v.status_label,
  })

  for (const inv of v.invoices) {
    const taxable = Math.round((inv.itc_claimed / 0.18) * 100) / 100
    purchaseRegister.push({
      id: `PR-${String(invSeq).padStart(3, '0')}`,
      buyer_gstin: '27AAKCV4821M1Z6',
      fy: '2024-25',
      vendor_name: v.vendor_name,
      vendor_gstin: v.vendor_gstin,
      invoice_no: inv.invoice_no,
      invoice_date: inv.invoice_date,
      return_period: inv.return_period,
      taxable_value: taxable,
      itc_claimed: inv.itc_claimed,
      is_duplicate_booking: Boolean(inv.is_duplicate_booking),
    })

    // Populate gstr2b.json cleanly:
    // For FY 2024-25 GSTR-2B, all 63 discrepant invoices have itc_available_fy2425 = 0
    // (or appear under typo invoice number / later-period 2B).
    if (inv.g2b_invoice_no) {
      gstr2b.push({
        vendor_gstin: v.vendor_gstin,
        invoice_no: inv.g2b_invoice_no,
        matched_pr_invoice_no: inv.invoice_no,
        itc_available_fy2425: 0,
        itc_available_later: inv.itc_claimed,
        filing_period: inv.return_period,
        note: inv.g2b_note,
      })
    } else if (v.reasonGroup === 'late' || v.reported_in_later_gstr1) {
      gstr2b.push({
        vendor_gstin: v.vendor_gstin,
        invoice_no: inv.invoice_no,
        matched_pr_invoice_no: inv.invoice_no,
        itc_available_fy2425: 0,
        itc_available_later: inv.itc_claimed,
        filing_period: 'Apr 2025',
        note: v.status_label,
      })
    }

    invSeq++
  }
}

fs.writeFileSync(path.join(dataDir, 'purchase_register.json'), JSON.stringify(purchaseRegister, null, 2))
fs.writeFileSync(path.join(dataDir, 'gstr2b.json'), JSON.stringify(gstr2b, null, 2))
fs.writeFileSync(path.join(dataDir, 'vendor_filings.json'), JSON.stringify(vendorFilings, null, 2))

console.log('Generated invoices:', purchaseRegister.length, 'vendors:', vendorFilings.length, 'gstr2b rows:', gstr2b.length)

// Generate /public/samples/asmt10_sample.pdf matching Screen 2
const doc = new jsPDF({ unit: 'pt', format: 'a4' })
const W = doc.internal.pageSize.getWidth()

// Page 1 — matches Screen 2 layout
doc.setFont('helvetica', 'bold')
doc.setFontSize(13)
doc.text('FORM GST ASMT-10', W / 2, 72, { align: 'center' })
doc.setFont('helvetica', 'normal')
doc.setFontSize(10)
doc.text('[See rule 99(1)]', W / 2, 90, { align: 'center' })
doc.setFont('helvetica', 'bold')
doc.setFontSize(10.5)
doc.text('Notice for intimating discrepancies in the return after scrutiny', W / 2, 108, { align: 'center' })

doc.setFont('helvetica', 'normal')
doc.setFontSize(10)
doc.text('Reference No.: ZD271126004418X', 56, 146)
doc.text('Date: 04/11/2026', W - 56, 146, { align: 'right' })

// Blue DIN highlight box matching Screen 2
doc.setFillColor(239, 246, 255)
doc.setDrawColor(147, 197, 253)
doc.roundedRect(56, 162, W - 112, 28, 4, 4, 'FD')
doc.setTextColor(29, 78, 216)
doc.setFont('courier', 'bold')
doc.setFontSize(10)
doc.text('DIN: CBIC-DIN 20261164MH0000418273', 68, 180)

doc.setTextColor(15, 23, 42)
doc.setFont('helvetica', 'normal')
doc.setFontSize(10)
doc.text('To:', 56, 214)
doc.setFont('helvetica', 'bold')
doc.text('Vardhan Autotech Ltd', 76, 214)
doc.setFont('helvetica', 'normal')
doc.text('GSTIN: 27AAKCV4821M1Z6', 56, 230)
doc.text('Tax period: April 2024 - March 2025 (FY 2024-25)', 56, 246)
doc.text('Section 61 of the CGST / MGST Act, 2017 - Scrutiny of returns', 56, 262)

doc.text(
  'This is to inform that during scrutiny of the return for the above period, the following discrepancies were noticed:',
  56,
  290,
  { maxWidth: W - 112 }
)

// Table matching Screen 2
const tableTop = 322
const col1 = 56
const col2 = 104
const col3 = W - 180
const tableW = W - 112

doc.setFillColor(248, 250, 252)
doc.setDrawColor(203, 213, 225)
doc.rect(col1, tableTop, tableW, 26, 'FD')
doc.setFont('helvetica', 'bold')
doc.setFontSize(9.5)
doc.text('Sr.', col1 + 10, tableTop + 17)
doc.text('Description', col2 + 10, tableTop + 17)
doc.text('Amount (Rs.)', W - 66, tableTop + 17, { align: 'right' })

const rows = [
  ['1', 'ITC availed in GSTR-3B', '4,12,58,300', false],
  ['2', 'ITC as per GSTR-2B', '3,74,38,300', false],
  ['3', 'Excess ITC availed', '38,20,000', true],
]

rows.forEach((r, idx) => {
  const y = tableTop + 26 + idx * 26
  doc.setDrawColor(226, 232, 240)
  doc.rect(col1, y, tableW, 26, 'S')
  doc.setFont('helvetica', r[3] ? 'bold' : 'normal')
  doc.text(r[0], col1 + 10, y + 17)
  doc.text(r[1], col2 + 10, y + 17)
  doc.text(r[2], W - 66, y + 17, { align: 'right' })
})

doc.setFont('helvetica', 'normal')
doc.setFontSize(10)
doc.text(
  'You are hereby directed to explain the reasons for the aforesaid discrepancies in Form GST ASMT-11 by 04/12/2026, showing the difference invoice by invoice and vendor by vendor. If any ITC is not eligible, reverse it via Form DRC-03 with interest under Section 50. If no explanation is received by the said date, it will be presumed that you have nothing to say and proceedings under the Act will be initiated.',
  56,
  442,
  { maxWidth: W - 112, lineHeightFactor: 1.5 }
)

doc.setFont('helvetica', 'bold')
doc.text('Superintendent', W - 56, 560, { align: 'right' })
doc.setFont('helvetica', 'normal')
doc.text('Range-IV, Pune-I Commissionerate', W - 56, 576, { align: 'right' })

doc.setFontSize(8.5)
doc.setTextColor(100, 116, 139)
doc.text('Page 1 of 3 · Sample generated for GST Notice Copilot prototype (no real GSTIN or PII)', W / 2, 800, { align: 'center' })

// Page 2
doc.addPage()
doc.setTextColor(15, 23, 42)
doc.setFont('helvetica', 'bold')
doc.setFontSize(12)
doc.text('ANNEXURE TO FORM GST ASMT-10', 56, 72)
doc.setFont('helvetica', 'normal')
doc.setFontSize(10)
doc.text('Reference No.: ZD271126004418X   |   GSTIN: 27AAKCV4821M1Z6   |   FY 2024-25', 56, 94)
doc.text(
  '1. Discrepancy Computation Summary:\n' +
    '   - Table 4A(5) of Form GSTR-3B (All other ITC claimed for April 2024 - March 2025): Rs. 4,12,58,300\n' +
    '   - Auto-populated eligible ITC as per Form GSTR-2B (April 2024 - March 2025): Rs. 3,74,38,300\n' +
    '   - Net Excess ITC noticed under Section 61 read with Rule 99(1): Rs. 38,20,000\n\n' +
    '2. Required Documents for Reply in Form GST ASMT-11:\n' +
    '   (a) Complete invoice-wise and supplier-wise reconciliation statement explaining Rs. 38,20,000.\n' +
    '   (b) Copies of Form GSTR-1 / GSTR-3B proof where suppliers filed returns belatedly.\n' +
    '   (c) Copy of Form GST DRC-03 challan & ARN along with applicable interest u/s 50 for ineligible ITC.\n' +
    '   (d) Copies of supplier undertakings/certificates for invoices pending reflection in GSTR-2B.',
  56,
  130,
  { maxWidth: W - 112, lineHeightFactor: 1.55 }
)
doc.setFontSize(8.5)
doc.setTextColor(100, 116, 139)
doc.text('Page 2 of 3 · Range-IV, Pune-I Commissionerate', W / 2, 800, { align: 'center' })

// Page 3
doc.addPage()
doc.setTextColor(15, 23, 42)
doc.setFont('helvetica', 'bold')
doc.setFontSize(12)
doc.text('STATUTORY NOTES & SUBMISSION INSTRUCTIONS', 56, 72)
doc.setFont('helvetica', 'normal')
doc.setFontSize(10)
doc.text(
  '1. Reply shall be filed electronically on the GST Common Portal in Form GST ASMT-11 on or before 04/12/2026.\n' +
    '2. Voluntary payment of tax and interest, if any, may be made through Form GST DRC-03 citing Section 61 scrutiny reference ZD271126004418X.\n' +
    '3. Verify the Document Identification Number (CBIC-DIN 20261164MH0000418273) on the CBIC Verify DIN portal before responding.\n' +
    '4. Failure to submit a satisfactory reply within 30 days may lead to initiation of proceedings under Section 65, 66, 67, 73, or 74 of the CGST Act, 2017.',
  56,
  112,
  { maxWidth: W - 112, lineHeightFactor: 1.6 }
)
doc.setFontSize(8.5)
doc.setTextColor(100, 116, 139)
doc.text('Page 3 of 3 · Range-IV, Pune-I Commissionerate', W / 2, 800, { align: 'center' })

const pdfBytes = Buffer.from(doc.output('arraybuffer'))
fs.writeFileSync(path.join(samplesDir, 'asmt10_sample.pdf'), pdfBytes)
console.log('Generated sample PDF:', path.join(samplesDir, 'asmt10_sample.pdf'), pdfBytes.length, 'bytes')
