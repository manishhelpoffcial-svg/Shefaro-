/**
 * SheFaro Dashboard API Client & State Management
 * Connects frontend to SheFaro backend services (https://api.shefaro.in)
 * Provides persistent local state fallback for offline & prototype readiness.
 */

const API_BASE_URL = 'https://api.shefaro.in/v1';

// Seed Initial Data matching SheFaro user panel specifications
const DEFAULT_USER = {
  id: 'usr_shefaro_9941',
  name: 'Aesthetic Artgallery',
  contactPerson: 'Aesthetic Artgallery Manager',
  email: 'manish.help.offcial@gmail.com',
  phone: '+91 94752 20019',
  company: 'Aesthetic Artgallery India Pvt Ltd',
  gstin: '19AAACA8765A1Z5',
  pan: 'AAACA8765A',
  kycStatus: 'Verified',
  walletBalance: 250.00,
  currency: 'INR',
  accountTier: 'Standard Commercial',
  registeredDate: '12 Jan 2026',
  avatarInitials: 'AE'
};

// Clean system notices container (the 4 deprecated static dashboard notice cards removed)
const DEFAULT_NOTICES = [];

const DEFAULT_SHIPMENTS = [
  {
    id: 'SHP-89201',
    awb: 'SF-DLH-99238120',
    orderId: 'ORD-2026-4410',
    courier: 'Delhivery',
    courierType: 'Surface Standard',
    customer: {
      name: 'Rohan Sharma',
      phone: '+91 98765 43210',
      city: 'Bengaluru',
      state: 'Karnataka',
      pin: '560001',
      address: 'No 45, 2nd Main, Indiranagar'
    },
    sender: {
      name: 'Aesthetic Artgallery',
      phone: '+91 94752 20019',
      city: 'Nadia',
      state: 'West Bengal',
      pin: '741501',
      address: 'Duttapulia, Ranaghat-II'
    },
    package: {
      items: 'Handmade Canvas Painting (24x36)',
      qty: 1,
      weight: 1.8,
      dimensions: { l: 60, w: 10, h: 40 },
      invoiceValue: 4200,
      paymentMethod: 'Prepaid'
    },
    shippingCost: 145.00,
    status: 'Delivered',
    statusCode: 'DELIVERED',
    bookingDate: 'Sep 22, 2026',
    deliveryDate: 'Sep 25, 2026',
    timeline: [
      { status: 'Order Placed & Manifested', time: 'Sep 22, 2026 - 10:30 AM', location: 'Duttapulia Hub, Nadia', done: true },
      { status: 'Picked Up by Delhivery', time: 'Sep 22, 2026 - 03:15 PM', location: 'Ranaghat Hub', done: true },
      { status: 'In Transit (Air Hub Dispatch)', time: 'Sep 23, 2026 - 08:45 AM', location: 'Kolkata Airport Hub', done: true },
      { status: 'Arrived at Destination City', time: 'Sep 24, 2026 - 11:20 PM', location: 'Bengaluru Indiranagar Hub', done: true },
      { status: 'Out for Delivery', time: 'Sep 25, 2026 - 09:10 AM', location: 'Bengaluru Facility', done: true },
      { status: 'Delivered to Consignee', time: 'Sep 25, 2026 - 02:40 PM', location: 'Bengaluru - Signed by Rohan Sharma', done: true }
    ]
  },
  {
    id: 'SHP-89202',
    awb: 'SF-AMZ-77341098',
    orderId: 'ORD-2026-4411',
    courier: 'Amazon',
    courierType: 'Pan-India Express',
    customer: {
      name: 'Pooja Iyer',
      phone: '+91 98210 99887',
      city: 'Mumbai',
      state: 'Maharashtra',
      pin: '400001',
      address: 'Flat 302, Sea Green Apts, Colaba'
    },
    sender: {
      name: 'Aesthetic Artgallery',
      phone: '+91 94752 20019',
      city: 'Nadia',
      state: 'West Bengal',
      pin: '741501',
      address: 'Duttapulia, Ranaghat-II'
    },
    package: {
      items: 'Framed Acrylic Artwork (18x24)',
      qty: 1,
      weight: 1.2,
      dimensions: { l: 50, w: 8, h: 35 },
      invoiceValue: 2850,
      paymentMethod: 'Prepaid'
    },
    shippingCost: 120.00,
    status: 'Delivered',
    statusCode: 'DELIVERED',
    bookingDate: 'Sep 18, 2026',
    deliveryDate: 'Sep 21, 2026',
    timeline: [
      { status: 'Order Placed & Manifested', time: 'Sep 18, 2026 - 11:00 AM', location: 'Duttapulia Hub, Nadia', done: true },
      { status: 'Picked Up by Amazon Logistics', time: 'Sep 18, 2026 - 04:00 PM', location: 'Nadia Sorting Center', done: true },
      { status: 'In Transit', time: 'Sep 19, 2026 - 09:00 AM', location: 'Mumbai Main Gateway Hub', done: true },
      { status: 'Out for Delivery', time: 'Sep 21, 2026 - 08:30 AM', location: 'South Mumbai Hub', done: true },
      { status: 'Delivered', time: 'Sep 21, 2026 - 01:15 PM', location: 'Mumbai - Delivered at Doorstep', done: true }
    ]
  },
  {
    id: 'SHP-89203',
    awb: 'SF-DTDC-55102941',
    orderId: 'ORD-2026-4412',
    courier: 'DTDC',
    courierType: 'Air Express',
    customer: {
      name: 'Aditya Verma',
      phone: '+91 91234 56789',
      city: 'New Delhi',
      state: 'Delhi',
      pin: '110001',
      address: 'B-12, Barakhamba Road, Connaught Place'
    },
    sender: {
      name: 'Aesthetic Artgallery',
      phone: '+91 94752 20019',
      city: 'Nadia',
      state: 'West Bengal',
      pin: '741501',
      address: 'Duttapulia, Ranaghat-II'
    },
    package: {
      items: 'Bronze Table Sculpture',
      qty: 1,
      weight: 2.5,
      dimensions: { l: 25, w: 25, h: 30 },
      invoiceValue: 5600,
      paymentMethod: 'COD',
      codAmount: 5600
    },
    shippingCost: 185.00,
    status: 'In Transit',
    statusCode: 'IN_TRANSIT',
    bookingDate: 'Oct 03, 2026',
    deliveryDate: 'Expected Oct 06, 2026',
    timeline: [
      { status: 'Order Booked & Manifested', time: 'Oct 03, 2026 - 02:15 PM', location: 'Duttapulia, Nadia', done: true },
      { status: 'Picked Up by DTDC Partner', time: 'Oct 03, 2026 - 05:40 PM', location: 'Ranaghat Facility', done: true },
      { status: 'In Transit - Air Freight', time: 'Oct 04, 2026 - 09:10 AM', location: 'IGIA Hub, New Delhi', done: true },
      { status: 'Out for Delivery', time: 'Pending dispatch', location: 'Connaught Place Hub', done: false },
      { status: 'Delivered', time: 'Pending', location: 'Consignee', done: false }
    ]
  },
  {
    id: 'SHP-89204',
    awb: 'SF-SFX-33109284',
    orderId: 'ORD-2026-4413',
    courier: 'Shadowfax',
    courierType: 'Surface Logistics',
    customer: {
      name: 'Meera Nair',
      phone: '+91 94471 22334',
      city: 'Kochi',
      state: 'Kerala',
      pin: '682001',
      address: '14/102 Marine Drive'
    },
    sender: {
      name: 'Aesthetic Artgallery',
      phone: '+91 94752 20019',
      city: 'Nadia',
      state: 'West Bengal',
      pin: '741501',
      address: 'Duttapulia, Ranaghat-II'
    },
    package: {
      items: 'Terracotta Planters Set of 3',
      qty: 3,
      weight: 3.0,
      dimensions: { l: 30, w: 30, h: 25 },
      invoiceValue: 1950,
      paymentMethod: 'COD',
      codAmount: 1950
    },
    shippingCost: 165.00,
    status: 'NDR - Customer Unavailable',
    statusCode: 'NDR',
    ndrReason: 'Customer phone switched off during delivery attempt. Residence door locked.',
    ndrCount: 1,
    bookingDate: 'Oct 01, 2026',
    deliveryDate: 'Attempted Oct 04, 2026',
    timeline: [
      { status: 'Order Placed', time: 'Oct 01, 2026 - 09:00 AM', location: 'Duttapulia, Nadia', done: true },
      { status: 'Picked Up', time: 'Oct 01, 2026 - 03:00 PM', location: 'Nadia Hub', done: true },
      { status: 'In Transit', time: 'Oct 02, 2026 - 11:30 AM', location: 'Kochi Central Hub', done: true },
      { status: 'Out for Delivery', time: 'Oct 04, 2026 - 10:15 AM', location: 'Marine Drive Route', done: true },
      { status: 'Delivery Failed - NDR Triggered', time: 'Oct 04, 2026 - 04:30 PM', location: 'Kochi - Customer unreachable', done: true }
    ]
  },
  {
    id: 'SHP-89205',
    awb: 'PENDING-GEN-01',
    orderId: 'ORD-2026-4414',
    courier: 'eKart',
    courierType: 'E-Commerce Dispatch',
    customer: {
      name: 'Vikram Sengupta',
      phone: '+91 98300 11223',
      city: 'Kolkata',
      state: 'West Bengal',
      pin: '700029',
      address: '18 Lansdowne Road, Kalighat'
    },
    sender: {
      name: 'Aesthetic Artgallery',
      phone: '+91 94752 20019',
      city: 'Nadia',
      state: 'West Bengal',
      pin: '741501',
      address: 'Duttapulia, Ranaghat-II'
    },
    package: {
      items: 'Miniature Folk Art Scroll',
      qty: 1,
      weight: 0.6,
      dimensions: { l: 20, w: 10, h: 5 },
      invoiceValue: 890,
      paymentMethod: 'Prepaid'
    },
    shippingCost: 85.00,
    status: 'Awaiting Pickup Manifest',
    statusCode: 'PENDING_PICKUP',
    bookingDate: 'Oct 05, 2026',
    deliveryDate: 'Expected Oct 07, 2026',
    timeline: [
      { status: 'Order Created', time: 'Oct 05, 2026 - 08:30 AM', location: 'Duttapulia, Nadia', done: true },
      { status: 'Pickup Scheduled with eKart', time: 'Slot: Today 02:00 PM - 05:00 PM', location: 'Duttapulia Warehouse', done: false }
    ]
  }
];

const DEFAULT_ORDERS = [
  {
    id: 'ORD-2026-4410',
    customer: 'Rohan Sharma',
    phone: '+91 98765 43210',
    destination: 'Bengaluru, KA (560001)',
    items: 'Handmade Canvas Painting (24x36)',
    total: 4200,
    paymentMethod: 'Prepaid',
    status: 'Delivered',
    shipmentAwb: 'SF-DLH-99238120',
    date: 'Sep 22, 2026'
  },
  {
    id: 'ORD-2026-4411',
    customer: 'Pooja Iyer',
    phone: '+91 98210 99887',
    destination: 'Mumbai, MH (400001)',
    items: 'Framed Acrylic Artwork (18x24)',
    total: 2850,
    paymentMethod: 'Prepaid',
    status: 'Delivered',
    shipmentAwb: 'SF-AMZ-77341098',
    date: 'Sep 18, 2026'
  },
  {
    id: 'ORD-2026-4412',
    customer: 'Aditya Verma',
    phone: '+91 91234 56789',
    destination: 'New Delhi, DL (110001)',
    items: 'Bronze Table Sculpture',
    total: 5600,
    paymentMethod: 'COD',
    status: 'In Transit',
    shipmentAwb: 'SF-DTDC-55102941',
    date: 'Oct 03, 2026'
  },
  {
    id: 'ORD-2026-4413',
    customer: 'Meera Nair',
    phone: '+91 94471 22334',
    destination: 'Kochi, KL (682001)',
    items: 'Terracotta Planters Set of 3',
    total: 1950,
    paymentMethod: 'COD',
    status: 'NDR Action Required',
    shipmentAwb: 'SF-SFX-33109284',
    date: 'Oct 01, 2026'
  },
  {
    id: 'ORD-2026-4414',
    customer: 'Vikram Sengupta',
    phone: '+91 98300 11223',
    destination: 'Kolkata, WB (700029)',
    items: 'Miniature Folk Art Scroll',
    total: 890,
    paymentMethod: 'Prepaid',
    status: 'Awaiting Pickup',
    shipmentAwb: 'PENDING-GEN-01',
    date: 'Oct 05, 2026'
  }
];

const DEFAULT_INVOICES = [
  {
    id: 'INV-2026-0901',
    invoiceNumber: 'SF/WB/2026/09-082',
    period: 'Sep 16 - Sep 30, 2026',
    date: 'Oct 01, 2026',
    dueDate: 'Oct 10, 2026',
    amount: 265.00,
    status: 'Paid',
    shipmentCount: 2,
    taxGst: 47.70,
    netPayable: 312.70,
    breakdown: [
      { awb: 'SF-DLH-99238120', courier: 'Delhivery', base: 145.00, fuel: 15.00, cod: 0.00, gst: 28.80, total: 188.80 },
      { awb: 'SF-AMZ-77341098', courier: 'Amazon', base: 120.00, fuel: 12.00, cod: 0.00, gst: 23.76, total: 155.76 }
    ]
  },
  {
    id: 'INV-2026-0815',
    invoiceNumber: 'SF/WB/2026/08-114',
    period: 'Aug 01 - Aug 31, 2026',
    date: 'Sep 02, 2026',
    dueDate: 'Sep 12, 2026',
    amount: 410.00,
    status: 'Paid',
    shipmentCount: 3,
    taxGst: 73.80,
    netPayable: 483.80,
    breakdown: []
  }
];

const SAVED_ADDRESSES = [
  {
    id: 'addr_wh1',
    title: 'Primary Gallery Warehouse',
    contactPerson: 'Manish / Dispatch Lead',
    phone: '+91 94752 20019',
    email: 'help@shefaro.in',
    line1: 'Duttapulia Main Road, Ranaghat-II',
    city: 'Nadia',
    state: 'West Bengal',
    pin: '741501',
    isDefault: true
  },
  {
    id: 'addr_wh2',
    title: 'Kolkata Studio & Packaging Hub',
    contactPerson: 'Kolkata Dispatch Office',
    phone: '+91 94752 20019',
    email: 'dispatch@shefaro.in',
    line1: 'Sector V, Salt Lake City, Saltlake Bypass',
    city: 'Kolkata',
    state: 'West Bengal',
    pin: '700091',
    isDefault: false
  }
];

const COURIER_PARTNERS = [
  {
    id: 'delhivery',
    name: 'Delhivery',
    badge: 'Standard & Heavy',
    icon: 'hub',
    serviceType: 'Surface & Express',
    rating: 4.8,
    cutoff: '02:00 PM',
    codSupported: true,
    pickupDays: 'Mon - Sun',
    baseRate500g: 95,
    additionalKg: 45,
    coverage: 'Pan-India 19,000+ Pin codes'
  },
  {
    id: 'amazon',
    name: 'Amazon',
    badge: 'Pan-India Express',
    icon: 'local_shipping',
    serviceType: 'Air & Premium Ground',
    rating: 4.9,
    cutoff: '03:30 PM',
    codSupported: true,
    pickupDays: 'Mon - Sat',
    baseRate500g: 110,
    additionalKg: 50,
    coverage: '18,500+ Pin codes'
  },
  {
    id: 'dtdc',
    name: 'DTDC',
    badge: 'Air & Surface',
    icon: 'flight_takeoff',
    serviceType: 'Priority Air Cargo',
    rating: 4.7,
    cutoff: '01:00 PM',
    codSupported: true,
    pickupDays: 'Mon - Sat',
    baseRate500g: 135,
    additionalKg: 65,
    coverage: '15,000+ Pin codes'
  },
  {
    id: 'shadowfax',
    name: 'Shadowfax',
    badge: 'Hyperlocal & City',
    icon: 'bolt',
    serviceType: 'Rapid Ground',
    rating: 4.5,
    cutoff: '04:00 PM',
    codSupported: true,
    pickupDays: 'Mon - Sun',
    baseRate500g: 85,
    additionalKg: 40,
    coverage: '14,000+ Pin codes'
  },
  {
    id: 'ekart',
    name: 'eKart',
    badge: 'E-Commerce Flow',
    icon: 'inventory_2',
    serviceType: 'Direct Hub Connect',
    rating: 4.7,
    cutoff: '02:30 PM',
    codSupported: true,
    pickupDays: 'Mon - Sat',
    baseRate500g: 105,
    additionalKg: 48,
    coverage: '16,500+ Pin codes'
  },
  {
    id: 'xpressbees',
    name: 'XpressBees',
    badge: 'Rapid Dispatch',
    icon: 'electric_moped',
    serviceType: 'Surface Express',
    rating: 4.6,
    cutoff: '03:00 PM',
    codSupported: true,
    pickupDays: 'Mon - Sun',
    baseRate500g: 90,
    additionalKg: 42,
    coverage: '15,500+ Pin codes'
  },
  {
    id: 'bluedart',
    name: 'Blue Dart',
    badge: 'Coming Soon',
    icon: 'rocket_launch',
    serviceType: 'Air Premium',
    rating: 4.9,
    cutoff: 'Coming Soon',
    codSupported: true,
    pickupDays: 'Integration Soon',
    baseRate500g: 160,
    additionalKg: 80,
    comingSoon: true,
    coverage: 'Direct Hub Network'
  }
];

class SheFaroAPI {
  constructor() {
    this._initStorage();
  }

  _initStorage() {
    if (!localStorage.getItem('shefaro_user')) {
      localStorage.setItem('shefaro_user', JSON.stringify(DEFAULT_USER));
    }
    if (!localStorage.getItem('shefaro_notices')) {
      localStorage.setItem('shefaro_notices', JSON.stringify(DEFAULT_NOTICES));
    }
    if (!localStorage.getItem('shefaro_shipments')) {
      localStorage.setItem('shefaro_shipments', JSON.stringify(DEFAULT_SHIPMENTS));
    }
    if (!localStorage.getItem('shefaro_orders')) {
      localStorage.setItem('shefaro_orders', JSON.stringify(DEFAULT_ORDERS));
    }
    if (!localStorage.getItem('shefaro_invoices')) {
      localStorage.setItem('shefaro_invoices', JSON.stringify(DEFAULT_INVOICES));
    }
    if (!localStorage.getItem('shefaro_addresses')) {
      localStorage.setItem('shefaro_addresses', JSON.stringify(SAVED_ADDRESSES));
    }
    if (!localStorage.getItem('shefaro_tickets')) {
      localStorage.setItem('shefaro_tickets', JSON.stringify([
        {
          id: 'TCK-9901',
          category: 'Weight Dispute',
          awb: 'SF-DLH-99238120',
          subject: 'Volumetric vs dead weight reconciliation',
          status: 'Resolved',
          created: 'Sep 24, 2026',
          response: 'Reconciled successfully with courier weight certificate.'
        }
      ]));
    }
  }

  // --- User & Auth ---
  getUser() {
    try {
      return JSON.parse(localStorage.getItem('shefaro_user')) || DEFAULT_USER;
    } catch {
      return DEFAULT_USER;
    }
  }

  updateUser(userData) {
    const current = this.getUser();
    const updated = { ...current, ...userData };
    localStorage.setItem('shefaro_user', JSON.stringify(updated));
    return updated;
  }

  logout() {
    localStorage.removeItem('shefaro_session_active');
    window.location.href = 'login.html';
  }

  // --- Performance Stats ---
  getPerformanceStats() {
    const shipments = this.getShipments();
    const now = new Date();
    const todayStr = 'Oct 05, 2026';

    const todayCount = shipments.filter(s => s.bookingDate && s.bookingDate.includes('Oct 05')).length;
    const last7DaysCount = shipments.filter(s => s.bookingDate && (s.bookingDate.includes('Oct') || s.bookingDate.includes('Sep 28') || s.bookingDate.includes('Sep 29') || s.bookingDate.includes('Sep 30'))).length;
    const thisMonthCount = shipments.filter(s => s.bookingDate && s.bookingDate.includes('Oct')).length;
    const thisYearCount = shipments.length;

    return {
      todayOrders: todayCount,
      last7Days: last7DaysCount,
      thisMonth: thisMonthCount,
      thisYear: thisYearCount,
      pendingCount: shipments.filter(s => s.statusCode === 'PENDING_PICKUP' || s.statusCode === 'AWAITING_AWB').length,
      ndrCount: shipments.filter(s => s.statusCode === 'NDR').length,
      deliveredCount: shipments.filter(s => s.statusCode === 'DELIVERED').length,
      walletBalance: this.getUser().walletBalance || 0
    };
  }

  // --- Notices ---
  getNotices() {
    try {
      return JSON.parse(localStorage.getItem('shefaro_notices')) || DEFAULT_NOTICES;
    } catch {
      return DEFAULT_NOTICES;
    }
  }

  dismissNotice(id) {
    const list = this.getNotices().filter(n => n.id !== id);
    localStorage.setItem('shefaro_notices', JSON.stringify(list));
    return list;
  }

  // --- Shipments ---
  getShipments() {
    try {
      return JSON.parse(localStorage.getItem('shefaro_shipments')) || DEFAULT_SHIPMENTS;
    } catch {
      return DEFAULT_SHIPMENTS;
    }
  }

  getShipmentByAwb(awbQuery) {
    if (!awbQuery) return null;
    const clean = awbQuery.trim().toLowerCase();
    const shipments = this.getShipments();
    return shipments.find(s => 
      (s.awb && s.awb.toLowerCase() === clean) ||
      (s.orderId && s.orderId.toLowerCase() === clean) ||
      (s.id && s.id.toLowerCase() === clean) ||
      (s.customer && s.customer.phone && s.customer.phone.includes(clean))
    ) || null;
  }

  createShipment(shipmentPayload) {
    const shipments = this.getShipments();
    const newId = `SHP-${Math.floor(10000 + Math.random() * 90000)}`;
    const courierCode = (shipmentPayload.courier || 'DLH').slice(0, 3).toUpperCase();
    const newAwb = `SF-${courierCode}-${Math.floor(10000000 + Math.random() * 90000000)}`;

    const newShipment = {
      id: newId,
      awb: newAwb,
      orderId: shipmentPayload.orderId || `ORD-2026-${Math.floor(5000 + Math.random() * 5000)}`,
      courier: shipmentPayload.courier || 'Delhivery',
      courierType: shipmentPayload.courierType || 'Surface Express',
      customer: shipmentPayload.customer,
      sender: shipmentPayload.sender,
      package: shipmentPayload.package,
      shippingCost: shipmentPayload.shippingCost || 110.00,
      status: 'Manifested & Awaiting Pickup',
      statusCode: 'PENDING_PICKUP',
      bookingDate: 'Oct 05, 2026',
      deliveryDate: 'Expected in 2-3 Days',
      timeline: [
        { status: 'Order Booked & Manifested', time: 'Just now - Oct 05, 2026', location: `${shipmentPayload.sender.city}, ${shipmentPayload.sender.pin}`, done: true },
        { status: 'Pickup Scheduled with Courier', time: 'Slot: Today 02:00 PM - 06:00 PM', location: shipmentPayload.sender.address, done: false },
        { status: 'In Transit', time: 'Pending pickup', location: 'Origin Hub', done: false },
        { status: 'Out for Delivery', time: 'Pending dispatch', location: shipmentPayload.customer.city, done: false },
        { status: 'Delivered', time: 'Pending', location: 'Consignee', done: false }
      ]
    };

    shipments.unshift(newShipment);
    localStorage.setItem('shefaro_shipments', JSON.stringify(shipments));

    // Also add to orders list
    const orders = this.getOrders();
    orders.unshift({
      id: newShipment.orderId,
      customer: newShipment.customer.name,
      phone: newShipment.customer.phone,
      destination: `${newShipment.customer.city}, ${newShipment.customer.state} (${newShipment.customer.pin})`,
      items: newShipment.package.items,
      total: newShipment.package.invoiceValue,
      paymentMethod: newShipment.package.paymentMethod,
      status: 'Shipment Created',
      shipmentAwb: newShipment.awb,
      date: 'Oct 05, 2026'
    });
    localStorage.setItem('shefaro_orders', JSON.stringify(orders));

    return newShipment;
  }

  updateShipmentStatus(awb, newStatus, newStatusCode, logMessage) {
    const shipments = this.getShipments();
    const idx = shipments.findIndex(s => s.awb === awb);
    if (idx !== -1) {
      shipments[idx].status = newStatus;
      shipments[idx].statusCode = newStatusCode;
      if (logMessage) {
        shipments[idx].timeline.push({
          status: newStatus,
          time: 'Oct 05, 2026 - Just now',
          location: logMessage,
          done: true
        });
      }
      localStorage.setItem('shefaro_shipments', JSON.stringify(shipments));
      return shipments[idx];
    }
    return null;
  }

  // --- Orders ---
  getOrders() {
    try {
      return JSON.parse(localStorage.getItem('shefaro_orders')) || DEFAULT_ORDERS;
    } catch {
      return DEFAULT_ORDERS;
    }
  }

  // --- Invoices & Billing ---
  getInvoices() {
    try {
      return JSON.parse(localStorage.getItem('shefaro_invoices')) || DEFAULT_INVOICES;
    } catch {
      return DEFAULT_INVOICES;
    }
  }

  topUpWallet(amount) {
    const user = this.getUser();
    user.walletBalance = (parseFloat(user.walletBalance) || 0) + parseFloat(amount);
    localStorage.setItem('shefaro_user', JSON.stringify(user));
    return user.walletBalance;
  }

  // --- Saved Addresses ---
  getSavedAddresses() {
    try {
      return JSON.parse(localStorage.getItem('shefaro_addresses')) || SAVED_ADDRESSES;
    } catch {
      return SAVED_ADDRESSES;
    }
  }

  saveAddress(address) {
    const list = this.getSavedAddresses();
    const newAddr = {
      id: `addr_${Date.now()}`,
      ...address,
      isDefault: list.length === 0
    };
    list.push(newAddr);
    localStorage.setItem('shefaro_addresses', JSON.stringify(list));
    return list;
  }

  // --- Courier Zone & Rates ---
  getCouriers() {
    return COURIER_PARTNERS;
  }

  checkServiceability(pickupPin, deliveryPin, weight = 0.5) {
    if (!pickupPin || !deliveryPin) return [];
    
    // Determine zone
    const isSamePin = pickupPin === deliveryPin;
    const isSameState = pickupPin.slice(0, 2) === deliveryPin.slice(0, 2);
    const isMetro = ['11', '40', '56', '70', '60'].includes(deliveryPin.slice(0, 2));

    let zone = 'Rest of India';
    let baseMultiplier = 1.0;

    if (isSamePin) {
      zone = 'Within City';
      baseMultiplier = 0.7;
    } else if (isSameState) {
      zone = 'Within State / Regional';
      baseMultiplier = 0.85;
    } else if (isMetro) {
      zone = 'Metro-to-Metro';
      baseMultiplier = 0.95;
    }

    const weightKg = Math.max(0.5, parseFloat(weight) || 0.5);
    const weightSlabs = Math.ceil(weightKg / 0.5);

    return COURIER_PARTNERS.map(courier => {
      if (courier.comingSoon) {
        return {
          ...courier,
          available: false,
          estimatedDays: 'N/A',
          rate: 0,
          zone
        };
      }

      const calculatedRate = Math.round((courier.baseRate500g + (weightSlabs - 1) * (courier.additionalKg / 2)) * baseMultiplier);
      const estDays = zone === 'Within City' ? '1 Day (Next Day)' : zone === 'Within State / Regional' ? '1-2 Days' : '2-4 Days';

      return {
        ...courier,
        available: true,
        estimatedDays: estDays,
        rate: calculatedRate,
        zone
      };
    });
  }

  // --- Support Tickets ---
  getTickets() {
    try {
      return JSON.parse(localStorage.getItem('shefaro_tickets')) || [];
    } catch {
      return [];
    }
  }

  createTicket(ticketData) {
    const list = this.getTickets();
    const newTicket = {
      id: `TCK-${Math.floor(1000 + Math.random() * 9000)}`,
      ...ticketData,
      status: 'Open',
      created: 'Oct 05, 2026',
      response: 'Ticket logged with SheFaro Sahayta team. An executive will follow up within 2 hours.'
    };
    list.unshift(newTicket);
    localStorage.setItem('shefaro_tickets', JSON.stringify(list));
    return newTicket;
  }
}

// Attach globally
window.SheFaroAPI = new SheFaroAPI();
