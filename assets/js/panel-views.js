/**
 * SheFaro Customer Panel - Views & UI Components
 */

(function() {
  'use strict';

  const api = window.SheFaroAPI;

  // Helper for status badge
  function getStatusBadge(status, code) {
    const isDelivered = code === 'DELIVERED' || status.toLowerCase().includes('delivered');
    const isTransit = code === 'IN_TRANSIT' || status.toLowerCase().includes('transit');
    const isNdr = code === 'NDR' || status.toLowerCase().includes('ndr') || status.toLowerCase().includes('failed');
    const isPending = code === 'PENDING_PICKUP' || status.toLowerCase().includes('pending') || status.toLowerCase().includes('awaiting');

    const badgeClass = isDelivered ? 'bg-status-delivered/15 text-status-delivered' :
      isTransit ? 'bg-status-transit/15 text-status-transit' :
      isNdr ? 'bg-status-alert/15 text-status-alert' :
      isPending ? 'bg-amber-100 text-amber-800' :
      'bg-surface-container-high text-primary';

    const dotClass = isDelivered ? 'bg-status-delivered' :
      isTransit ? 'bg-status-transit' :
      isNdr ? 'bg-status-alert' :
      isPending ? 'bg-amber-600' :
      'bg-primary';

    return `
      <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${badgeClass}">
        <span class="w-1.5 h-1.5 rounded-full ${dotClass}"></span>
        ${status}
      </span>
    `;
  }

  function getEmptyState(icon, title, message, actionText, actionHash) {
    return `
      <div class="bg-surface rounded-2xl border border-border-subtle p-12 text-center shadow-sm space-y-3">
        <div class="w-14 h-14 rounded-2xl bg-primary-fixed text-primary flex items-center justify-center mx-auto">
          <span class="material-symbols-outlined text-[28px]">${icon}</span>
        </div>
        <h3 class="font-display font-bold text-base text-text-primary">${title}</h3>
        <p class="text-xs text-text-secondary max-w-sm mx-auto">${message}</p>
        ${actionText && actionHash ? `
          <div class="pt-2">
            <a href="${actionHash}" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-container transition-all">
              <span class="material-symbols-outlined text-[16px]">add</span>
              <span>${actionText}</span>
            </a>
          </div>
        ` : ''}
      </div>
    `;
  }

  function getErrorState(message, retryFnStr) {
    return `
      <div class="bg-surface rounded-2xl border border-border-subtle p-10 text-center shadow-sm space-y-3">
        <div class="w-12 h-12 rounded-xl bg-status-alert/15 text-status-alert flex items-center justify-center mx-auto">
          <span class="material-symbols-outlined text-[26px]">error_outline</span>
        </div>
        <h3 class="font-display font-bold text-base text-text-primary">Something went wrong.</h3>
        <p class="text-xs text-text-secondary max-w-sm mx-auto">${message || 'Please try again.'}</p>
        ${retryFnStr ? `
          <div class="pt-2">
            <button onclick="${retryFnStr}" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-container transition-all">
              <span class="material-symbols-outlined text-[16px]">refresh</span>
              <span>Retry</span>
            </button>
          </div>
        ` : ''}
      </div>
    `;
  }

  // --- 1. CREATE SHIPMENT VIEW ---
  window.renderCreateShipmentView = function() {
    const addresses = api.getSavedAddresses();
    return `
      <div class="space-y-6">
        <div class="flex items-center justify-between">
          <div>
            <h2 class="font-display font-bold text-xl text-text-primary">Create New Shipment</h2>
            <p class="text-xs text-text-secondary">Book a parcel with verified courier doorstep pickup across India</p>
          </div>
          <span class="text-xs font-semibold px-3 py-1 rounded-full bg-primary-fixed text-primary">Domestic B2C / B2B</span>
        </div>

        <form id="createShipmentForm" onsubmit="window.handleShipmentSubmit(event)" class="space-y-6">
          
          <!-- Step 1: Pickup / Sender Address -->
          <div class="bg-surface rounded-2xl border border-border-subtle p-5 sm:p-6 shadow-sm space-y-4">
            <div class="flex items-center justify-between border-b border-border-subtle pb-3">
              <div class="flex items-center gap-2">
                <span class="w-7 h-7 rounded-full bg-primary-fixed text-primary font-bold text-xs flex items-center justify-center">1</span>
                <h3 class="font-display font-bold text-sm text-text-primary">Pickup & Sender Details</h3>
              </div>
              <div class="flex items-center gap-2">
                <label class="text-xs text-text-secondary hidden sm:inline">Use Saved Warehouse:</label>
                <select id="senderSavedSelect" onchange="window.populateSavedSender(this.value)" class="text-xs bg-surface-bright border border-border-subtle rounded-lg px-2.5 py-1 text-text-primary focus:outline-none">
                  <option value="">-- Choose Warehouse --</option>
                  ${addresses.map((a, i) => `<option value="${a.id}" ${i === 0 ? 'selected' : ''}>${a.title} (${a.city})</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div>
                <label class="font-semibold text-text-secondary block mb-1">Sender / Company Name *</label>
                <input id="senderName" required value="${addresses[0]?.contactPerson || 'Aesthetic Artgallery'}" class="w-full bg-surface-bright border border-border-subtle rounded-xl px-3 py-2 text-text-primary focus:bg-surface focus:border-primary focus:outline-none"/>
              </div>
              <div>
                <label class="font-semibold text-text-secondary block mb-1">Contact Phone Number *</label>
                <input id="senderPhone" required value="${addresses[0]?.phone || '+91 94752 20019'}" class="w-full bg-surface-bright border border-border-subtle rounded-xl px-3 py-2 text-text-primary focus:bg-surface focus:border-primary focus:outline-none"/>
              </div>
              <div>
                <label class="font-semibold text-text-secondary block mb-1">Pickup Pin Code *</label>
                <input id="senderPin" required maxlength="6" value="${addresses[0]?.pin || '741501'}" oninput="window.recalculateRates()" class="w-full bg-surface-bright border border-border-subtle rounded-xl px-3 py-2 text-text-primary focus:bg-surface focus:border-primary focus:outline-none font-mono"/>
              </div>
              <div class="sm:col-span-2">
                <label class="font-semibold text-text-secondary block mb-1">Complete Pickup Address *</label>
                <input id="senderAddress" required value="${addresses[0]?.line1 || 'Duttapulia Main Road, Ranaghat-II'}" class="w-full bg-surface-bright border border-border-subtle rounded-xl px-3 py-2 text-text-primary focus:bg-surface focus:border-primary focus:outline-none"/>
              </div>
              <div>
                <label class="font-semibold text-text-secondary block mb-1">City & State *</label>
                <input id="senderCity" required value="${addresses[0]?.city || 'Nadia'}, ${addresses[0]?.state || 'West Bengal'}" class="w-full bg-surface-bright border border-border-subtle rounded-xl px-3 py-2 text-text-primary focus:bg-surface focus:border-primary focus:outline-none"/>
              </div>
            </div>
          </div>

          <!-- Step 2: Delivery / Consignee Address -->
          <div class="bg-surface rounded-2xl border border-border-subtle p-5 sm:p-6 shadow-sm space-y-4">
            <div class="flex items-center gap-2 border-b border-border-subtle pb-3">
              <span class="w-7 h-7 rounded-full bg-primary-fixed text-primary font-bold text-xs flex items-center justify-center">2</span>
              <h3 class="font-display font-bold text-sm text-text-primary">Delivery & Consignee Address</h3>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div>
                <label class="font-semibold text-text-secondary block mb-1">Customer / Recipient Name *</label>
                <input id="receiverName" required placeholder="e.g. Rahul Sen" class="w-full bg-surface-bright border border-border-subtle rounded-xl px-3 py-2 text-text-primary focus:bg-surface focus:border-primary focus:outline-none"/>
              </div>
              <div>
                <label class="font-semibold text-text-secondary block mb-1">Customer Mobile Number *</label>
                <input id="receiverPhone" required placeholder="e.g. +91 98765 12345" class="w-full bg-surface-bright border border-border-subtle rounded-xl px-3 py-2 text-text-primary focus:bg-surface focus:border-primary focus:outline-none"/>
              </div>
              <div>
                <label class="font-semibold text-text-secondary block mb-1">Delivery Pin Code *</label>
                <input id="receiverPin" required maxlength="6" placeholder="e.g. 560001" oninput="window.recalculateRates()" class="w-full bg-surface-bright border border-border-subtle rounded-xl px-3 py-2 text-text-primary focus:bg-surface focus:border-primary focus:outline-none font-mono"/>
              </div>
              <div class="sm:col-span-2">
                <label class="font-semibold text-text-secondary block mb-1">Complete Delivery Address (House / Flat / Street) *</label>
                <input id="receiverAddress" required placeholder="e.g. House No. 24, Indiranagar 100ft Road" class="w-full bg-surface-bright border border-border-subtle rounded-xl px-3 py-2 text-text-primary focus:bg-surface focus:border-primary focus:outline-none"/>
              </div>
              <div>
                <label class="font-semibold text-text-secondary block mb-1">Destination City *</label>
                <input id="receiverCity" required placeholder="e.g. Bengaluru, Karnataka" class="w-full bg-surface-bright border border-border-subtle rounded-xl px-3 py-2 text-text-primary focus:bg-surface focus:border-primary focus:outline-none"/>
              </div>
            </div>
          </div>

          <!-- Step 3: Package & Item Specifications -->
          <div class="bg-surface rounded-2xl border border-border-subtle p-5 sm:p-6 shadow-sm space-y-4">
            <div class="flex items-center gap-2 border-b border-border-subtle pb-3">
              <span class="w-7 h-7 rounded-full bg-primary-fixed text-primary font-bold text-xs flex items-center justify-center">3</span>
              <h3 class="font-display font-bold text-sm text-text-primary">Package Details & Dead Weight</h3>
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <label class="font-semibold text-text-secondary block mb-1">Actual Weight (kg) *</label>
                <input id="pkgWeight" type="number" step="0.1" min="0.1" max="25" value="1.0" oninput="window.recalculateRates()" required class="w-full bg-surface-bright border border-border-subtle rounded-xl px-3 py-2 text-text-primary focus:bg-surface focus:border-primary focus:outline-none font-bold"/>
              </div>
              <div>
                <label class="font-semibold text-text-secondary block mb-1">Length (cm)</label>
                <input id="pkgLength" type="number" value="20" oninput="window.calcVolumetric()" class="w-full bg-surface-bright border border-border-subtle rounded-xl px-3 py-2 text-text-primary focus:outline-none"/>
              </div>
              <div>
                <label class="font-semibold text-text-secondary block mb-1">Width (cm)</label>
                <input id="pkgWidth" type="number" value="15" oninput="window.calcVolumetric()" class="w-full bg-surface-bright border border-border-subtle rounded-xl px-3 py-2 text-text-primary focus:outline-none"/>
              </div>
              <div>
                <label class="font-semibold text-text-secondary block mb-1">Height (cm)</label>
                <input id="pkgHeight" type="number" value="10" oninput="window.calcVolumetric()" class="w-full bg-surface-bright border border-border-subtle rounded-xl px-3 py-2 text-text-primary focus:outline-none"/>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs pt-2">
              <div>
                <label class="font-semibold text-text-secondary block mb-1">Product Description *</label>
                <input id="pkgItems" required placeholder="e.g. Handmade Ceramic Mug" class="w-full bg-surface-bright border border-border-subtle rounded-xl px-3 py-2 text-text-primary focus:outline-none"/>
              </div>
              <div>
                <label class="font-semibold text-text-secondary block mb-1">Total Invoice Value (₹) *</label>
                <input id="pkgValue" type="number" required placeholder="e.g. 1500" class="w-full bg-surface-bright border border-border-subtle rounded-xl px-3 py-2 text-text-primary focus:outline-none"/>
              </div>
              <div>
                <label class="font-semibold text-text-secondary block mb-1">Payment Type</label>
                <select id="pkgPayment" onchange="window.toggleCodField(this.value)" class="w-full bg-surface-bright border border-border-subtle rounded-xl px-3 py-2 text-text-primary focus:outline-none font-semibold">
                  <option value="Prepaid">Prepaid (Zero COD fee)</option>
                  <option value="COD">Cash on Delivery (COD)</option>
                </select>
              </div>
            </div>
          </div>

          <!-- Step 4: Available Courier Partner Selection -->
          <div class="bg-surface rounded-2xl border border-border-subtle p-5 sm:p-6 shadow-sm space-y-4">
            <div class="flex items-center justify-between border-b border-border-subtle pb-3">
              <div class="flex items-center gap-2">
                <span class="w-7 h-7 rounded-full bg-primary-fixed text-primary font-bold text-xs flex items-center justify-center">4</span>
                <h3 class="font-display font-bold text-sm text-text-primary">Choose Courier Partner</h3>
              </div>
              <span class="text-xs text-text-secondary">Dynamic rate & SLA matching</span>
            </div>

            <div id="courierSelectionContainer" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <!-- Dynamically populated by recalculateRates() -->
            </div>
          </div>

          <!-- Submit Bar -->
          <div class="flex flex-col sm:flex-row items-center justify-between gap-4 p-5 rounded-2xl bg-surface border border-border-subtle shadow-sm">
            <div class="flex items-center gap-3">
              <span class="material-symbols-outlined text-[24px] text-status-delivered">verified_user</span>
              <div class="text-xs">
                <p class="font-bold text-text-primary">Instant Doorstep Pickup Request</p>
                <p class="text-text-secondary">AWB & Shipping Label generated instantly upon booking</p>
              </div>
            </div>
            <button type="submit" class="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3 rounded-xl bg-primary text-white font-display font-bold text-sm shadow-md hover:bg-primary-container transition-all">
              <span class="material-symbols-outlined text-[20px]">local_shipping</span>
              <span>Confirm & Book Shipment</span>
            </button>
          </div>

        </form>
      </div>
    `;
  };

  window.populateSavedSender = function(addrId) {
    if (!addrId) return;
    const addrs = api.getSavedAddresses();
    const target = addrs.find(a => a.id === addrId);
    if (target) {
      document.getElementById('senderName').value = target.contactPerson;
      document.getElementById('senderPhone').value = target.phone;
      document.getElementById('senderPin').value = target.pin;
      document.getElementById('senderAddress').value = target.line1;
      document.getElementById('senderCity').value = `${target.city}, ${target.state}`;
      window.recalculateRates();
    }
  };

  window.calcVolumetric = function() {
    const l = parseFloat(document.getElementById('pkgLength')?.value) || 0;
    const w = parseFloat(document.getElementById('pkgWidth')?.value) || 0;
    const h = parseFloat(document.getElementById('pkgHeight')?.value) || 0;
    const vol = (l * w * h) / 5000;
    const dead = parseFloat(document.getElementById('pkgWeight')?.value) || 0;
    if (vol > dead) {
      console.log(`Volumetric weight applies: ${vol.toFixed(2)} kg`);
    }
    window.recalculateRates();
  };

  window.toggleCodField = function(val) {
    // updates COD indication
  };

  window.recalculateRates = function() {
    const pickupPin = document.getElementById('senderPin')?.value || '741501';
    const deliveryPin = document.getElementById('receiverPin')?.value || '560001';
    const weight = parseFloat(document.getElementById('pkgWeight')?.value) || 1.0;

    const container = document.getElementById('courierSelectionContainer');
    if (!container) return;

    const available = api.checkServiceability(pickupPin, deliveryPin, weight);

    container.innerHTML = available.map((c, i) => `
      <label class="relative flex flex-col justify-between p-4 rounded-xl border-2 cursor-pointer transition-all ${
        c.comingSoon ? 'opacity-50 cursor-not-allowed border-border-subtle bg-surface-bright' :
        i === 0 ? 'border-primary bg-primary-fixed/20 shadow-sm' :
        'border-border-subtle hover:border-primary/50 bg-surface'
      }">
        <input type="radio" name="selectedCourier" value="${c.name}" ${i === 0 && !c.comingSoon ? 'checked' : ''} ${c.comingSoon ? 'disabled' : ''} class="absolute top-4 right-4 text-primary focus:ring-0"/>
        <div>
          <div class="flex items-center gap-2 mb-1.5">
            <span class="material-symbols-outlined text-[20px] text-primary">${c.icon}</span>
            <span class="font-display font-bold text-sm text-text-primary">${c.name}</span>
            ${c.comingSoon ? '<span class="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">Coming Soon</span>' : ''}
          </div>
          <p class="text-xs text-text-secondary">${c.serviceType}</p>
          <p class="text-[11px] text-status-delivered font-semibold mt-1">Est. Delivery: ${c.estimatedDays}</p>
        </div>
        <div class="mt-3 pt-3 border-t border-border-subtle flex items-center justify-between">
          <span class="text-[11px] text-text-secondary">Pickup: Today</span>
          <span class="font-display font-extrabold text-base text-text-primary">${c.comingSoon ? '--' : `₹${c.rate}`}</span>
        </div>
      </label>
    `).join('');
  };

  window.handleShipmentSubmit = function(e) {
    e.preventDefault();
    const courierRadio = document.querySelector('input[name="selectedCourier"]:checked');
    const courierName = courierRadio ? courierRadio.value : 'Delhivery';

    const shipmentPayload = {
      courier: courierName,
      courierType: 'Surface Express',
      sender: {
        name: document.getElementById('senderName').value,
        phone: document.getElementById('senderPhone').value,
        pin: document.getElementById('senderPin').value,
        address: document.getElementById('senderAddress').value,
        city: document.getElementById('senderCity').value
      },
      customer: {
        name: document.getElementById('receiverName').value,
        phone: document.getElementById('receiverPhone').value,
        pin: document.getElementById('receiverPin').value,
        address: document.getElementById('receiverAddress').value,
        city: document.getElementById('receiverCity').value
      },
      package: {
        items: document.getElementById('pkgItems').value,
        weight: parseFloat(document.getElementById('pkgWeight').value) || 1.0,
        invoiceValue: parseFloat(document.getElementById('pkgValue').value) || 1000,
        paymentMethod: document.getElementById('pkgPayment').value
      },
      shippingCost: 110.00
    };

    const newShipment = api.createShipment(shipmentPayload);
    window.openShippingLabelModal(newShipment);
  };

  // --- 2. ALL SHIPMENTS VIEW ---
  window.renderAllShipmentsView = function() {
    const shipments = api.getShipments();

    if (shipments.length === 0) {
      return `
        <div class="space-y-6">
          <div class="flex items-center justify-between">
            <div>
              <h2 class="font-display font-bold text-xl text-text-primary">All Shipments</h2>
              <p class="text-xs text-text-secondary">Manage and track your domestic shipments</p>
            </div>
            <a href="#create-shipment" class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold shadow hover:bg-primary-container transition-all">
              <span class="material-symbols-outlined text-[18px]">add</span>
              <span>New Shipment</span>
            </a>
          </div>
          ${getEmptyState('local_shipping', 'No shipments yet.', 'Create your first shipment to get started.', 'Create Shipment', '#create-shipment')}
        </div>
      `;
    }

    return `
      <div class="space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 class="font-display font-bold text-xl text-text-primary">All Shipments</h2>
            <p class="text-xs text-text-secondary">Manage and track your domestic shipments</p>
          </div>
          <a href="#create-shipment" class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold shadow hover:bg-primary-container transition-all">
            <span class="material-symbols-outlined text-[18px]">add</span>
            <span>New Shipment</span>
          </a>
        </div>

        <!-- Filter Bar -->
        <div class="bg-surface rounded-2xl border border-border-subtle p-4 shadow-sm flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
          <div class="relative w-full md:w-80">
            <input id="shipmentSearchInput" oninput="window.filterShipmentsTable()" placeholder="Search by AWB, Order ID, Customer..." class="w-full pl-9 pr-3 py-2 bg-surface-bright border border-border-subtle rounded-xl text-text-primary focus:bg-surface focus:outline-none"/>
            <span class="material-symbols-outlined absolute left-2.5 top-2.5 text-[18px] text-text-secondary">search</span>
          </div>
          <div class="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <select id="statusFilter" onchange="window.filterShipmentsTable()" class="bg-surface-bright border border-border-subtle rounded-xl px-3 py-2 text-text-primary focus:outline-none font-medium">
              <option value="ALL">All Statuses</option>
              <option value="DELIVERED">Delivered</option>
              <option value="IN_TRANSIT">In Transit</option>
              <option value="PENDING_PICKUP">Pending Pickup</option>
              <option value="NDR">NDR / Exception</option>
            </select>
            <select id="courierFilter" onchange="window.filterShipmentsTable()" class="bg-surface-bright border border-border-subtle rounded-xl px-3 py-2 text-text-primary focus:outline-none font-medium">
              <option value="ALL">All Couriers</option>
              <option value="Delhivery">Delhivery</option>
              <option value="Amazon">Amazon</option>
              <option value="DTDC">DTDC</option>
              <option value="Shadowfax">Shadowfax</option>
              <option value="eKart">eKart</option>
              <option value="XpressBees">XpressBees</option>
            </select>
          </div>
        </div>

        <!-- Data Table -->
        <div class="bg-surface rounded-2xl border border-border-subtle shadow-sm overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="bg-surface-bright text-text-secondary uppercase text-[10px] tracking-wider font-semibold border-b border-border-subtle">
                <tr>
                  <th class="py-3.5 px-4">Shipment / AWB</th>
                  <th class="py-3.5 px-4">Courier</th>
                  <th class="py-3.5 px-4">Consignee</th>
                  <th class="py-3.5 px-4">Package</th>
                  <th class="py-3.5 px-4">Status</th>
                  <th class="py-3.5 px-4">Date</th>
                  <th class="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody id="shipmentsTableBody" class="divide-y divide-border-subtle">
                ${shipments.map(s => `
                  <tr class="hover:bg-surface-bright/60 transition-colors">
                    <td class="py-3.5 px-4">
                      <p class="font-mono font-bold text-text-primary">${s.awb}</p>
                      <p class="text-[11px] text-text-secondary">${s.orderId}</p>
                    </td>
                    <td class="py-3.5 px-4">
                      <span class="font-semibold text-text-primary flex items-center gap-1">
                        <span class="material-symbols-outlined text-[16px] text-primary">local_shipping</span>
                        ${s.courier}
                      </span>
                      <p class="text-[10px] text-text-secondary">${s.courierType}</p>
                    </td>
                    <td class="py-3.5 px-4">
                      <p class="font-semibold text-text-primary">${s.customer.name}</p>
                      <p class="text-[11px] text-text-secondary">${s.customer.city} (${s.customer.pin})</p>
                    </td>
                    <td class="py-3.5 px-4">
                      <p class="text-text-primary font-medium truncate max-w-[150px]">${s.package.items}</p>
                      <p class="text-[10px] text-text-secondary">${s.package.weight} kg • ${s.package.paymentMethod}</p>
                    </td>
                    <td class="py-3.5 px-4">
                      ${getStatusBadge(s.status, s.statusCode)}
                    </td>
                    <td class="py-3.5 px-4 text-text-secondary whitespace-nowrap">${s.bookingDate}</td>
                    <td class="py-3.5 px-4 text-right whitespace-nowrap">
                      <button onclick="window.viewShipmentTracking('${s.awb}')" class="px-2.5 py-1 text-xs font-semibold rounded-lg bg-surface-container-low text-primary hover:bg-surface-container transition-colors mr-1">
                        Track
                      </button>
                      <button onclick="window.openShippingLabelModalByAwb('${s.awb}')" class="px-2.5 py-1 text-xs font-semibold rounded-lg border border-border-subtle text-text-secondary hover:text-text-primary transition-colors">
                        Label
                      </button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  };

  window.filterShipmentsTable = function() {
    const query = (document.getElementById('shipmentSearchInput')?.value || '').toLowerCase();
    const statusVal = document.getElementById('statusFilter')?.value || 'ALL';
    const courierVal = document.getElementById('courierFilter')?.value || 'ALL';

    const shipments = api.getShipments();
    const filtered = shipments.filter(s => {
      const matchQuery = !query || 
        s.awb.toLowerCase().includes(query) || 
        s.orderId.toLowerCase().includes(query) || 
        s.customer.name.toLowerCase().includes(query) || 
        s.customer.city.toLowerCase().includes(query);
      const matchStatus = statusVal === 'ALL' || s.statusCode === statusVal;
      const matchCourier = courierVal === 'ALL' || s.courier === courierVal;
      return matchQuery && matchStatus && matchCourier;
    });

    const tbody = document.getElementById('shipmentsTableBody');
    if (!tbody) return;

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="py-8 text-center text-text-secondary">No shipments match your search filters.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.map(s => `
      <tr class="hover:bg-surface-bright/60 transition-colors">
        <td class="py-3.5 px-4 font-mono font-bold text-text-primary">${s.awb}<p class="text-[11px] text-text-secondary">${s.orderId}</p></td>
        <td class="py-3.5 px-4 font-semibold text-text-primary">${s.courier}</td>
        <td class="py-3.5 px-4 font-semibold text-text-primary">${s.customer.name}<p class="text-[11px] text-text-secondary">${s.customer.city}</p></td>
        <td class="py-3.5 px-4 text-text-primary truncate max-w-[150px]">${s.package.items}</td>
        <td class="py-3.5 px-4">${getStatusBadge(s.status, s.statusCode)}</td>
        <td class="py-3.5 px-4 text-text-secondary whitespace-nowrap">${s.bookingDate}</td>
        <td class="py-3.5 px-4 text-right whitespace-nowrap">
          <button onclick="window.viewShipmentTracking('${s.awb}')" class="px-2.5 py-1 text-xs font-semibold rounded-lg bg-surface-container-low text-primary mr-1">Track</button>
          <button onclick="window.openShippingLabelModalByAwb('${s.awb}')" class="px-2.5 py-1 text-xs font-semibold rounded-lg border border-border-subtle text-text-secondary">Label</button>
        </td>
      </tr>
    `).join('');
  };

  // --- 3. PENDING SHIPMENTS VIEW ---
  window.renderPendingShipmentsView = function() {
    const pending = api.getShipments().filter(s => s.statusCode === 'PENDING_PICKUP' || s.statusCode === 'AWAITING_AWB');
    return `
      <div class="space-y-6">
        <div class="flex items-center justify-between">
          <div>
            <h2 class="font-display font-bold text-xl text-text-primary">Pending Shipments</h2>
            <p class="text-xs text-text-secondary">Orders awaiting AWB assignment or scheduled courier pickup</p>
          </div>
          <span class="text-xs font-bold px-3 py-1 rounded-full bg-status-transit/15 text-status-transit">${pending.length} pending</span>
        </div>

        <div class="space-y-3">
          ${pending.length === 0 ? 
            getEmptyState('pending_actions', 'No pending shipments.', 'Shipments waiting for action will appear here.', 'Create Shipment', '#create-shipment') : 
            pending.map(s => `
            <div class="bg-surface rounded-2xl border border-border-subtle p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div class="space-y-1">
                <div class="flex items-center gap-2">
                  <span class="text-xs font-mono font-bold text-primary">${s.awb}</span>
                  <span class="text-xs font-semibold text-text-secondary">• ${s.orderId}</span>
                  ${getStatusBadge(s.status, s.statusCode)}
                </div>
                <h4 class="font-display font-bold text-sm text-text-primary">${s.package.items}</h4>
                <p class="text-xs text-text-secondary">Destination: ${s.customer.name}, ${s.customer.city} (${s.customer.pin}) • Courier: ${s.courier}</p>
              </div>
              <div class="flex items-center gap-2">
                <button onclick="window.requestImmediatePickup('${s.awb}')" class="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-container transition-all">
                  Request Pickup
                </button>
                <button onclick="window.openShippingLabelModalByAwb('${s.awb}')" class="px-3 py-2 rounded-xl border border-border-subtle text-text-secondary hover:text-text-primary text-xs font-semibold">
                  Print Label
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  };

  window.requestImmediatePickup = function(awb) {
    api.updateShipmentStatus(awb, 'Pickup Scheduled Today (2:00 PM - 5:00 PM)', 'PENDING_PICKUP', 'Pickup verified with local dispatcher');
    alert(`Pickup dispatch request confirmed for AWB ${awb}. Courier will arrive during the scheduled slot.`);
    window.renderApp();
  };

  // --- 4. ORDERS VIEW ---
  window.renderOrdersView = function() {
    const orders = api.getOrders();
    if (orders.length === 0) {
      return `
        <div class="space-y-6">
          <div class="flex items-center justify-between">
            <div>
              <h2 class="font-display font-bold text-xl text-text-primary">Orders</h2>
              <p class="text-xs text-text-secondary">Customer orders and fulfillment management</p>
            </div>
            <a href="#create-shipment" class="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-container transition-all">
              + New Order
            </a>
          </div>
          ${getEmptyState('shopping_bag', 'No orders yet.', 'Customer orders and fulfillment requests will appear here.', 'Create Shipment', '#create-shipment')}
        </div>
      `;
    }

    return `
      <div class="space-y-6">
        <div class="flex items-center justify-between">
          <div>
            <h2 class="font-display font-bold text-xl text-text-primary">Orders</h2>
            <p class="text-xs text-text-secondary">E-Commerce order log and shipment fulfillment status</p>
          </div>
          <span class="text-xs text-text-secondary">${orders.length} total orders</span>
        </div>

        <div class="bg-surface rounded-2xl border border-border-subtle shadow-sm overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="bg-surface-bright text-text-secondary uppercase text-[10px] tracking-wider font-semibold border-b border-border-subtle">
                <tr>
                  <th class="py-3 px-4">Order ID</th>
                  <th class="py-3 px-4">Customer</th>
                  <th class="py-3 px-4">Items</th>
                  <th class="py-3 px-4">Amount</th>
                  <th class="py-3 px-4">Payment</th>
                  <th class="py-3 px-4">Shipment AWB</th>
                  <th class="py-3 px-4">Date</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border-subtle">
                ${orders.map(o => `
                  <tr class="hover:bg-surface-bright/60 transition-colors">
                    <td class="py-3 px-4 font-mono font-bold text-text-primary">${o.id}</td>
                    <td class="py-3 px-4">
                      <p class="font-semibold text-text-primary">${o.customer}</p>
                      <p class="text-[11px] text-text-secondary">${o.destination}</p>
                    </td>
                    <td class="py-3 px-4 text-text-primary font-medium">${o.items}</td>
                    <td class="py-3 px-4 font-bold text-text-primary">₹${o.total.toFixed(2)}</td>
                    <td class="py-3 px-4">
                      <span class="px-2 py-0.5 rounded text-[10px] font-bold ${o.paymentMethod === 'Prepaid' ? 'bg-status-delivered/15 text-status-delivered' : 'bg-status-transit/15 text-status-transit'}">${o.paymentMethod}</span>
                    </td>
                    <td class="py-3 px-4 font-mono text-primary font-semibold">
                      <a href="#tracking" onclick="setTimeout(() => window.viewShipmentTracking('${o.shipmentAwb}'), 50)">${o.shipmentAwb}</a>
                    </td>
                    <td class="py-3 px-4 text-text-secondary">${o.date}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  };

  // --- 5. RETURNS VIEW ---
  window.renderReturnsView = function() {
    return `
      <div class="space-y-6">
        <div class="flex items-center justify-between">
          <div>
            <h2 class="font-display font-bold text-xl text-text-primary">Returns</h2>
            <p class="text-xs text-text-secondary">Customer initiated returns, reverse pickup, and warehouse restocking</p>
          </div>
          <button onclick="alert('Reverse return booking opened.')" class="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-container transition-all">
            + Initiate Return
          </button>
        </div>

        ${getEmptyState('assignment_return', 'No return orders yet.', 'When a customer initiates a return or reverse pickup is authorized, details will appear here with live return tracking.')}
      </div>
    `;
  };

  // --- 6. NDR & RTO MANAGEMENT VIEW ---
  window.renderNdrRtoView = function() {
    const ndrList = api.getShipments().filter(s => s.statusCode === 'NDR');
    return `
      <div class="space-y-6">
        <div>
          <h2 class="font-display font-bold text-xl text-text-primary">NDR & RTO</h2>
          <p class="text-xs text-text-secondary">Action non-delivery exceptions and schedule reattempts before return</p>
        </div>

        <div class="space-y-3">
          ${ndrList.length === 0 ? 
            getEmptyState('assignment_late', 'No NDR / RTO exceptions found.', 'All out-for-delivery shipments have been successfully delivered with zero pending exceptions.') : 
            ndrList.map(s => `
            <div class="bg-surface rounded-2xl border border-status-alert/30 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div class="space-y-1.5">
                <div class="flex items-center gap-2">
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-status-alert/15 text-status-alert">NDR Attempt ${s.ndrCount || 1} of 3</span>
                  <span class="font-mono text-xs font-bold text-text-primary">${s.awb}</span>
                  <span class="text-xs text-text-secondary">• ${s.courier}</span>
                </div>
                <h4 class="font-display font-bold text-sm text-text-primary">${s.package.items}</h4>
                <p class="text-xs text-text-secondary">Consignee: ${s.customer.name} (${s.customer.phone}) • ${s.customer.city}</p>
                <div class="p-2.5 rounded-xl bg-status-alert/10 text-xs text-status-alert font-medium flex items-center gap-2">
                  <span class="material-symbols-outlined text-[16px]">info</span>
                  <span>Reason: ${s.ndrReason}</span>
                </div>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                <button onclick="window.scheduleNdrReattempt('${s.awb}')" class="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-container transition-all">
                  Reattempt
                </button>
                <button onclick="alert('Calling customer: ${s.customer.phone}')" class="px-3 py-2 rounded-xl border border-border-subtle text-text-secondary hover:text-text-primary text-xs font-semibold">
                  View Details
                </button>
                <button onclick="window.approveRto('${s.awb}')" class="px-3 py-2 rounded-xl bg-status-alert/10 text-status-alert hover:bg-status-alert/20 text-xs font-semibold">
                  Initiate RTO
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  };

  window.scheduleNdrReattempt = function(awb) {
    const date = prompt('Enter instructions or reattempt date (e.g. "Reattempt tomorrow, customer confirmed home"):');
    if (date) {
      api.updateShipmentStatus(awb, 'Reattempt Scheduled for Delivery', 'IN_TRANSIT', date);
      alert(`Reattempt successfully dispatched to courier partner for AWB ${awb}.`);
      window.renderApp();
    }
  };

  window.approveRto = function(awb) {
    if (confirm('Are you sure you want to approve RTO (Return to Origin) for this shipment?')) {
      api.updateShipmentStatus(awb, 'RTO - Returning to Origin Hub', 'RTO', 'Seller approved RTO');
      alert(`RTO initialized for AWB ${awb}. Tracking updated.`);
      window.renderApp();
    }
  };

  // --- 7. BILLING & INVOICES VIEW ---
  window.renderBillingView = function() {
    const user = api.getUser();
    const invoices = api.getInvoices();
    return `
      <div class="space-y-6">
        <div class="flex items-center justify-between">
          <div>
            <h2 class="font-display font-bold text-xl text-text-primary">Invoices & Billing</h2>
            <p class="text-xs text-text-secondary">Recharge wallet, download GST tax invoices, and track courier freight charges</p>
          </div>
          <button onclick="window.openWalletModal()" class="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold shadow hover:bg-primary-container transition-all">
            + Add Funds
          </button>
        </div>

        <!-- Wallet Card -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="bg-surface rounded-2xl border border-border-subtle p-5 shadow-sm flex flex-col justify-between">
            <span class="text-[11px] font-bold uppercase tracking-wider text-text-secondary">Available Wallet Balance</span>
            <p class="font-display font-extrabold text-3xl text-text-primary my-2">₹${user.walletBalance.toFixed(2)}</p>
            <div class="flex items-center justify-between text-xs">
              <span class="text-status-delivered font-semibold">● Active Commercial</span>
              <button onclick="window.openWalletModal()" class="text-primary font-bold hover:underline">Recharge</button>
            </div>
          </div>
          <div class="bg-surface rounded-2xl border border-border-subtle p-5 shadow-sm flex flex-col justify-between">
            <span class="text-[11px] font-bold uppercase tracking-wider text-text-secondary">Current Billing Cycle</span>
            <p class="font-display font-bold text-lg text-text-primary my-2">Oct 01 - Oct 15, 2026</p>
            <span class="text-xs text-text-secondary">Next settlement due on Oct 16</span>
          </div>
          <div class="bg-surface rounded-2xl border border-border-subtle p-5 shadow-sm flex flex-col justify-between">
            <span class="text-[11px] font-bold uppercase tracking-wider text-text-secondary">GST Registration</span>
            <p class="font-mono font-bold text-sm text-text-primary my-2">${user.gstin}</p>
            <span class="text-xs text-status-delivered font-semibold">18% ITC compliant invoices</span>
          </div>
        </div>

        <!-- Invoices Table -->
        <div class="bg-surface rounded-2xl border border-border-subtle shadow-sm overflow-hidden">
          <div class="p-4 border-b border-border-subtle flex items-center justify-between">
            <h3 class="font-display font-bold text-sm text-text-primary">Billing Invoices</h3>
            <span class="text-xs text-text-secondary">${invoices.length} invoices generated</span>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="bg-surface-bright text-text-secondary uppercase text-[10px] tracking-wider font-semibold border-b border-border-subtle">
                <tr>
                  <th class="py-3 px-4">Invoice #</th>
                  <th class="py-3 px-4">Billing Period</th>
                  <th class="py-3 px-4">Date</th>
                  <th class="py-3 px-4">Due Date</th>
                  <th class="py-3 px-4">Amount</th>
                  <th class="py-3 px-4">Status</th>
                  <th class="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border-subtle">
                ${invoices.map(inv => `
                  <tr class="hover:bg-surface-bright/60 transition-colors">
                    <td class="py-3.5 px-4 font-mono font-bold text-text-primary">${inv.invoiceNumber}</td>
                    <td class="py-3.5 px-4 text-text-primary font-medium">${inv.period}</td>
                    <td class="py-3.5 px-4 text-text-secondary">${inv.date}</td>
                    <td class="py-3.5 px-4 text-text-secondary">${inv.dueDate}</td>
                    <td class="py-3.5 px-4 font-bold text-text-primary">₹${inv.amount.toFixed(2)}</td>
                    <td class="py-3.5 px-4">
                      <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-status-delivered/15 text-status-delivered">${inv.status}</span>
                    </td>
                    <td class="py-3.5 px-4 text-right">
                      <button onclick="window.viewTaxInvoice('${inv.id}')" class="px-3 py-1 rounded-lg bg-surface-container-low text-primary font-semibold hover:bg-surface-container transition-colors">
                        View Tax Invoice
                      </button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  };

  // --- 8. COURIER ZONE VIEW ---
  window.renderCourierZoneView = function() {
    return `
      <div class="space-y-6">
        <div>
          <h2 class="font-display font-bold text-xl text-text-primary">Courier Zone & Serviceability</h2>
          <p class="text-xs text-text-secondary">Instant pin code serviceability check across SheFaro courier partners</p>
        </div>

        <div class="bg-surface rounded-2xl border border-border-subtle p-5 sm:p-6 shadow-sm space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label class="font-semibold text-text-secondary block mb-1">Pickup Pin Code</label>
              <input id="czPickupPin" value="741501" maxlength="6" class="w-full bg-surface-bright border border-border-subtle rounded-xl px-3 py-2 text-text-primary font-mono focus:outline-none"/>
            </div>
            <div>
              <label class="font-semibold text-text-secondary block mb-1">Destination Pin Code</label>
              <input id="czDeliveryPin" value="110001" maxlength="6" class="w-full bg-surface-bright border border-border-subtle rounded-xl px-3 py-2 text-text-primary font-mono focus:outline-none"/>
            </div>
            <div>
              <label class="font-semibold text-text-secondary block mb-1">Weight (kg)</label>
              <input id="czWeight" value="1.0" type="number" step="0.5" class="w-full bg-surface-bright border border-border-subtle rounded-xl px-3 py-2 text-text-primary font-bold focus:outline-none"/>
            </div>
          </div>
          <button onclick="window.performCourierZoneCheck()" class="px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold shadow hover:bg-primary-container transition-all">
            Check Available Couriers
          </button>
        </div>

        <div id="courierZoneResults" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <!-- Populated by performCourierZoneCheck() -->
        </div>
      </div>
    `;
  };

  window.performCourierZoneCheck = function() {
    const p = document.getElementById('czPickupPin')?.value || '741501';
    const d = document.getElementById('czDeliveryPin')?.value || '110001';
    const w = parseFloat(document.getElementById('czWeight')?.value) || 1.0;

    const results = api.checkServiceability(p, d, w);
    const container = document.getElementById('courierZoneResults');
    if (!container) return;

    container.innerHTML = results.map(c => `
      <div class="bg-surface rounded-2xl border border-border-subtle p-5 shadow-sm space-y-3">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">
            <span class="material-symbols-outlined text-[24px] text-primary">${c.icon}</span>
            <h4 class="font-display font-bold text-sm text-text-primary">${c.name}</h4>
          </div>
          <span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${c.comingSoon ? 'bg-amber-100 text-amber-800' : 'bg-status-delivered/15 text-status-delivered'}">${c.badge}</span>
        </div>
        <p class="text-xs text-text-secondary">${c.coverage}</p>
        <div class="space-y-1.5 text-xs text-text-secondary border-t border-border-subtle pt-2.5">
          <div class="flex justify-between"><span>Pickup SLA:</span><span class="font-semibold text-text-primary">${c.pickupDays}</span></div>
          <div class="flex justify-between"><span>Cut-Off Time:</span><span class="font-semibold text-text-primary">${c.cutoff}</span></div>
          <div class="flex justify-between"><span>Est. Delivery:</span><span class="font-semibold text-text-primary">${c.estimatedDays}</span></div>
          <div class="flex justify-between"><span>Rate:</span><span class="font-bold text-text-primary font-display">${c.comingSoon ? '--' : `₹${c.rate}`}</span></div>
        </div>
      </div>
    `).join('');
  };

  // --- 9. RATE CARD VIEW ---
  window.renderRateCardView = function() {
    return `
      <div class="space-y-6">
        <div>
          <h2 class="font-display font-bold text-xl text-text-primary">Multi-Carrier Rate Card</h2>
          <p class="text-xs text-text-secondary">Standard commercial tariff matrix across domestic zones & weight slabs</p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div class="bg-surface p-4 rounded-xl border border-border-subtle shadow-sm">
            <p class="text-text-secondary font-medium">Zone A (Within City)</p>
            <p class="font-display font-extrabold text-2xl text-primary mt-1">Starting ₹45</p>
            <p class="text-[11px] text-text-secondary mt-1">Per 500g slab</p>
          </div>
          <div class="bg-surface p-4 rounded-xl border border-border-subtle shadow-sm">
            <p class="text-text-secondary font-medium">Zone B (Regional / State)</p>
            <p class="font-display font-extrabold text-2xl text-primary mt-1">Starting ₹65</p>
            <p class="text-[11px] text-text-secondary mt-1">Per 500g slab</p>
          </div>
          <div class="bg-surface p-4 rounded-xl border border-border-subtle shadow-sm">
            <p class="text-text-secondary font-medium">Zone C (Metro to Metro)</p>
            <p class="font-display font-extrabold text-2xl text-primary mt-1">Starting ₹85</p>
            <p class="text-[11px] text-text-secondary mt-1">Air & Express surface</p>
          </div>
          <div class="bg-surface p-4 rounded-xl border border-border-subtle shadow-sm">
            <p class="text-text-secondary font-medium">Zone D (Rest of India)</p>
            <p class="font-display font-extrabold text-2xl text-primary mt-1">Starting ₹95</p>
            <p class="text-[11px] text-text-secondary mt-1">All pin codes covered</p>
          </div>
        </div>

        <div class="bg-surface rounded-2xl border border-border-subtle shadow-sm overflow-hidden">
          <div class="p-4 border-b border-border-subtle">
            <h3 class="font-display font-bold text-sm text-text-primary">Courier Price Matrix (0.5kg to 20kg)</h3>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="bg-surface-bright text-text-secondary uppercase text-[10px] tracking-wider font-semibold border-b border-border-subtle">
                <tr>
                  <th class="py-3 px-4">Courier Partner</th>
                  <th class="py-3 px-4">Service Type</th>
                  <th class="py-3 px-4">Base (0.5 kg)</th>
                  <th class="py-3 px-4">Addl. 0.5 kg</th>
                  <th class="py-3 px-4">COD Fee</th>
                  <th class="py-3 px-4">SLA</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border-subtle">
                <tr><td class="py-3 px-4 font-bold text-text-primary">Delhivery</td><td class="py-3 px-4">Surface Standard</td><td class="py-3 px-4 font-semibold">₹95</td><td class="py-3 px-4 font-semibold">₹45</td><td class="py-3 px-4">₹30 or 1.5%</td><td class="py-3 px-4">2-3 Days</td></tr>
                <tr><td class="py-3 px-4 font-bold text-text-primary">Amazon</td><td class="py-3 px-4">Pan-India Express</td><td class="py-3 px-4 font-semibold">₹110</td><td class="py-3 px-4 font-semibold">₹50</td><td class="py-3 px-4">₹30 or 1.5%</td><td class="py-3 px-4">1-2 Days</td></tr>
                <tr><td class="py-3 px-4 font-bold text-text-primary">DTDC</td><td class="py-3 px-4">Air Priority</td><td class="py-3 px-4 font-semibold">₹135</td><td class="py-3 px-4 font-semibold">₹65</td><td class="py-3 px-4">₹35 or 1.8%</td><td class="py-3 px-4">1-2 Days</td></tr>
                <tr><td class="py-3 px-4 font-bold text-text-primary">Shadowfax</td><td class="py-3 px-4">Rapid Ground</td><td class="py-3 px-4 font-semibold">₹85</td><td class="py-3 px-4 font-semibold">₹40</td><td class="py-3 px-4">₹25 or 1.4%</td><td class="py-3 px-4">2-3 Days</td></tr>
                <tr><td class="py-3 px-4 font-bold text-text-primary">eKart</td><td class="py-3 px-4">E-Commerce Flow</td><td class="py-3 px-4 font-semibold">₹105</td><td class="py-3 px-4 font-semibold">₹48</td><td class="py-3 px-4">₹30 or 1.5%</td><td class="py-3 px-4">2-3 Days</td></tr>
                <tr><td class="py-3 px-4 font-bold text-text-primary">XpressBees</td><td class="py-3 px-4">Rapid Dispatch</td><td class="py-3 px-4 font-semibold">₹90</td><td class="py-3 px-4 font-semibold">₹42</td><td class="py-3 px-4">₹30 or 1.5%</td><td class="py-3 px-4">2-4 Days</td></tr>
                <tr class="bg-surface-bright/50"><td class="py-3 px-4 font-bold text-text-secondary">Blue Dart</td><td class="py-3 px-4 text-text-secondary">Air Premium</td><td class="py-3 px-4 text-text-secondary" colspan="4"><span class="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">Integration Coming Soon</span></td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  };

  // --- 10. TRACKING VIEW ---
  window.renderTrackingView = function() {
    return `
      <div class="space-y-6">
        <div>
          <h2 class="font-display font-bold text-xl text-text-primary">Track Domestic Shipment</h2>
          <p class="text-xs text-text-secondary">Track real-time milestone progress across any courier partner</p>
        </div>

        <div class="bg-surface rounded-2xl border border-border-subtle p-5 sm:p-6 shadow-sm">
          <div class="flex flex-col sm:flex-row gap-3">
            <div class="relative flex-1">
              <input id="trackingInput" placeholder="Enter AWB Number (e.g. SF-DLH-99238120), Order ID, or Mobile..." class="w-full pl-10 pr-4 py-3 bg-surface-bright border border-border-subtle rounded-xl text-text-primary text-xs sm:text-sm focus:bg-surface focus:outline-none"/>
              <span class="material-symbols-outlined absolute left-3 top-3 text-[20px] text-text-secondary">search</span>
            </div>
            <button onclick="window.performTracking()" class="px-6 py-3 rounded-xl bg-primary text-white text-xs sm:text-sm font-bold shadow hover:bg-primary-container transition-all">
              Track Now
            </button>
          </div>
        </div>

        <div id="trackingResultArea">
          <!-- Populated by performTracking() -->
        </div>
      </div>
    `;
  };

  window.performTracking = function() {
    const input = document.getElementById('trackingInput')?.value || '';
    const resultArea = document.getElementById('trackingResultArea');
    if (!resultArea) return;

    const shipment = api.getShipmentByAwb(input) || api.getShipments()[0];

    resultArea.innerHTML = `
      <div class="bg-surface rounded-2xl border border-border-subtle p-6 shadow-sm space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border-subtle pb-4">
          <div>
            <div class="flex items-center gap-2">
              <span class="font-mono font-bold text-base text-text-primary">${shipment.awb}</span>
              ${getStatusBadge(shipment.status, shipment.statusCode)}
            </div>
            <p class="text-xs text-text-secondary mt-1">Courier: ${shipment.courier} • Order: ${shipment.orderId}</p>
          </div>
          <div class="text-left sm:text-right">
            <p class="text-xs text-text-secondary">Estimated Delivery:</p>
            <p class="font-display font-bold text-sm text-text-primary">${shipment.deliveryDate}</p>
          </div>
        </div>

        <!-- Visual Milestone Timeline -->
        <div class="space-y-4 pt-2">
          <h4 class="font-display font-bold text-xs uppercase tracking-wider text-text-secondary">Delivery Milestones</h4>
          <div class="relative pl-6 space-y-6 border-l-2 border-primary/20 ml-2">
            ${shipment.timeline.map((step, idx) => `
              <div class="relative">
                <span class="absolute -left-[31px] top-0.5 w-4 h-4 rounded-full ${step.done ? 'bg-primary ring-4 ring-primary-fixed' : 'bg-surface border-2 border-border-subtle'}"></span>
                <div>
                  <h5 class="font-display font-bold text-xs sm:text-sm ${step.done ? 'text-text-primary' : 'text-text-secondary'}">${step.status}</h5>
                  <p class="text-xs text-text-secondary mt-0.5">${step.location}</p>
                  <p class="text-[10px] text-text-secondary font-mono mt-0.5">${step.time}</p>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  };

  // --- 11. SHEFARO ONE VIEW ---
  window.renderSheFaroOneView = function() {
    return `
      <div class="space-y-6">
        <div class="bg-gradient-to-r from-emerald-600 to-teal-700 text-white rounded-2xl p-6 sm:p-8 shadow-lg">
          <div class="flex items-center gap-2 mb-2">
            <span class="px-2.5 py-0.5 rounded-full bg-white/20 text-xs font-bold uppercase tracking-wider">On-Demand Dispatch</span>
          </div>
          <h2 class="font-display font-bold text-2xl sm:text-3xl text-white">SheFaro One</h2>
          <p class="text-sm text-white/80 mt-1 max-w-xl">Ship single parcels, urgent documents, and bespoke customer orders from any doorstep location across India with guaranteed same-day dispatch.</p>
          <div class="mt-6">
            <a href="#create-shipment" class="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white text-emerald-800 font-bold text-xs shadow hover:bg-slate-50 transition-all">
              <span>Book Single Parcel Now</span>
              <span class="material-symbols-outlined text-[18px]">arrow_forward</span>
            </a>
          </div>
        </div>
      </div>
    `;
  };

  // --- 12. ACCOUNT VIEW ---
  window.renderAccountView = function() {
    const user = api.getUser();
    const addresses = api.getSavedAddresses();
    return `
      <div class="space-y-6">
        <div>
          <h2 class="font-display font-bold text-xl text-text-primary">My Account</h2>
          <p class="text-xs text-text-secondary">Manage company credentials, pickup hubs, and login security</p>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div class="lg:col-span-2 space-y-6">
            <div class="bg-surface rounded-2xl border border-border-subtle p-5 sm:p-6 shadow-sm space-y-4">
              <h3 class="font-display font-bold text-sm text-text-primary border-b border-border-subtle pb-3">Company & Contact Details</h3>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div><label class="text-text-secondary block mb-1">Company / Brand Name</label><input value="${user.name}" readonly class="w-full bg-surface-bright border border-border-subtle rounded-xl px-3 py-2 text-text-primary font-semibold"/></div>
                <div><label class="text-text-secondary block mb-1">Contact Email</label><input value="${user.email}" readonly class="w-full bg-surface-bright border border-border-subtle rounded-xl px-3 py-2 text-text-primary"/></div>
                <div><label class="text-text-secondary block mb-1">Contact Phone</label><input value="${user.phone}" readonly class="w-full bg-surface-bright border border-border-subtle rounded-xl px-3 py-2 text-text-primary"/></div>
                <div><label class="text-text-secondary block mb-1">GSTIN</label><input value="${user.gstin}" readonly class="w-full bg-surface-bright border border-border-subtle rounded-xl px-3 py-2 text-text-primary font-mono"/></div>
              </div>
            </div>

            <!-- Saved Addresses -->
            <div class="bg-surface rounded-2xl border border-border-subtle p-5 sm:p-6 shadow-sm space-y-4">
              <div class="flex items-center justify-between border-b border-border-subtle pb-3">
                <h3 class="font-display font-bold text-sm text-text-primary">Saved Pickup Warehouses</h3>
                <button onclick="window.promptAddNewAddress()" class="text-xs font-bold text-primary hover:underline">+ Add Address</button>
              </div>
              <div class="space-y-3">
                ${addresses.map(a => `
                  <div class="p-3.5 rounded-xl border border-border-subtle bg-surface-bright flex items-start justify-between gap-3 text-xs">
                    <div>
                      <p class="font-bold text-text-primary">${a.title} ${a.isDefault ? '<span class="text-[10px] text-primary bg-primary-fixed px-1.5 py-0.5 rounded-full ml-1">Default</span>' : ''}</p>
                      <p class="text-text-secondary mt-0.5">${a.contactPerson} • ${a.phone}</p>
                      <p class="text-text-secondary mt-0.5">${a.line1}, ${a.city}, ${a.state} - ${a.pin}</p>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>

          <div class="space-y-6">
            <div class="bg-surface rounded-2xl border border-border-subtle p-5 shadow-sm space-y-4">
              <h3 class="font-display font-bold text-sm text-text-primary border-b border-border-subtle pb-3">Security & Password</h3>
              <div class="space-y-3 text-xs">
                <div><label class="text-text-secondary block mb-1">Current Password</label><input type="password" value="••••••••" readonly class="w-full bg-surface-bright border border-border-subtle rounded-xl px-3 py-2"/></div>
                <button onclick="alert('Password reset link sent to your registered email.')" class="w-full py-2.5 rounded-xl border border-border-subtle text-text-secondary hover:text-text-primary font-semibold text-xs transition-colors">
                  Change Password
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  };

  window.promptAddNewAddress = function() {
    const title = prompt('Enter Warehouse Title (e.g. Surat Packaging Hub):');
    if (!title) return;
    const line1 = prompt('Enter Full Address:');
    const city = prompt('Enter City:');
    const state = prompt('Enter State:');
    const pin = prompt('Enter Pin Code:');
    api.saveAddress({
      title,
      contactPerson: 'Hub Dispatcher',
      phone: '+91 94752 20019',
      email: 'help@shefaro.in',
      line1,
      city,
      state,
      pin
    });
    alert('Warehouse pickup address saved.');
    window.renderApp();
  };

  // --- 13. SUPPORT / SAHAYTA VIEW ---
  window.renderSupportView = function() {
    const tickets = api.getTickets();
    return `
      <div class="space-y-6">
        <div>
          <h2 class="font-display font-bold text-xl text-text-primary">Sahayta / Support Helpdesk</h2>
          <p class="text-xs text-text-secondary">Get 24x7 resolution for pickups, NDR reattempts, billing, and claims</p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div class="bg-surface rounded-2xl border border-border-subtle p-5 shadow-sm space-y-2">
            <div class="w-10 h-10 rounded-xl bg-primary-fixed text-primary flex items-center justify-center">
              <span class="material-symbols-outlined text-[22px]">call</span>
            </div>
            <h4 class="font-display font-bold text-sm text-text-primary">Dedicated Phone Line</h4>
            <p class="text-xs text-text-secondary">Mon-Sat, 9:00 AM - 8:00 PM IST</p>
            <a href="tel:+919475220019" class="font-bold text-primary text-sm inline-block pt-1">+91 94752 20019</a>
          </div>

          <div class="bg-surface rounded-2xl border border-border-subtle p-5 shadow-sm space-y-2">
            <div class="w-10 h-10 rounded-xl bg-secondary-fixed text-secondary flex items-center justify-center">
              <span class="material-symbols-outlined text-[22px]">mail</span>
            </div>
            <h4 class="font-display font-bold text-sm text-text-primary">Email Support</h4>
            <p class="text-xs text-text-secondary">Priority ticket queues</p>
            <a href="mailto:help@shefaro.in" class="font-bold text-primary text-sm inline-block pt-1">help@shefaro.in</a>
          </div>

          <div class="bg-surface rounded-2xl border border-border-subtle p-5 shadow-sm space-y-2">
            <div class="w-10 h-10 rounded-xl bg-status-delivered/15 text-status-delivered flex items-center justify-center">
              <span class="material-symbols-outlined text-[22px]">location_on</span>
            </div>
            <h4 class="font-display font-bold text-sm text-text-primary">Operational Hub</h4>
            <p class="text-xs text-text-secondary">Duttapulia, Ranaghat-II, Nadia, West Bengal 741501</p>
          </div>
        </div>

        <!-- Raise Ticket Form & History -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div class="bg-surface rounded-2xl border border-border-subtle p-5 sm:p-6 shadow-sm space-y-4">
            <h3 class="font-display font-bold text-sm text-text-primary border-b border-border-subtle pb-3">Raise a Support Ticket</h3>
            <form onsubmit="window.handleTicketSubmit(event)" class="space-y-3 text-xs">
              <div>
                <label class="font-semibold text-text-secondary block mb-1">Issue Category *</label>
                <select id="ticketCategory" class="w-full bg-surface-bright border border-border-subtle rounded-xl px-3 py-2 text-text-primary focus:outline-none">
                  <option value="Pickup Delay">Pickup Delay / Missed Pickup</option>
                  <option value="Weight Dispute">Weight Dispute / Reconciliation</option>
                  <option value="Delivery Delay">Delivery Delay / SLA Breach</option>
                  <option value="NDR Escalation">NDR Escalation / Fake Remark</option>
                  <option value="Billing & COD">Billing / COD Remittance</option>
                </select>
              </div>
              <div>
                <label class="font-semibold text-text-secondary block mb-1">Related AWB Number (Optional)</label>
                <input id="ticketAwb" placeholder="e.g. SF-DLH-99238120" class="w-full bg-surface-bright border border-border-subtle rounded-xl px-3 py-2 text-text-primary focus:outline-none font-mono"/>
              </div>
              <div>
                <label class="font-semibold text-text-secondary block mb-1">Subject / Issue Summary *</label>
                <input id="ticketSubject" required placeholder="Describe your issue" class="w-full bg-surface-bright border border-border-subtle rounded-xl px-3 py-2 text-text-primary focus:outline-none"/>
              </div>
              <button type="submit" class="px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold shadow hover:bg-primary-container transition-all">
                Submit Support Ticket
              </button>
            </form>
          </div>

          <div class="bg-surface rounded-2xl border border-border-subtle p-5 sm:p-6 shadow-sm space-y-4">
            <h3 class="font-display font-bold text-sm text-text-primary border-b border-border-subtle pb-3">Recent Ticket History</h3>
            <div class="space-y-3">
              ${tickets.map(t => `
                <div class="p-3.5 rounded-xl border border-border-subtle bg-surface-bright text-xs space-y-1">
                  <div class="flex items-center justify-between">
                    <span class="font-mono font-bold text-primary">${t.id}</span>
                    <span class="px-2 py-0.5 rounded text-[10px] font-bold ${t.status === 'Resolved' ? 'bg-status-delivered/15 text-status-delivered' : 'bg-status-transit/15 text-status-transit'}">${t.status}</span>
                  </div>
                  <p class="font-semibold text-text-primary">${t.subject}</p>
                  <p class="text-[11px] text-text-secondary">${t.response}</p>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  };

  window.handleTicketSubmit = function(e) {
    e.preventDefault();
    const category = document.getElementById('ticketCategory')?.value;
    const awb = document.getElementById('ticketAwb')?.value;
    const subject = document.getElementById('ticketSubject')?.value;

    api.createTicket({ category, awb, subject });
    alert('Support ticket logged successfully. A SheFaro Sahayta executive will review and follow up.');
    window.renderApp();
  };

  // --- MODALS ---
  window.openWalletModal = function() {
    const modalContainer = document.getElementById('modalContainer');
    if (!modalContainer) return;

    modalContainer.innerHTML = `
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
        <div class="bg-surface rounded-2xl border border-border-subtle max-w-md w-full p-6 shadow-xl space-y-4">
          <div class="flex items-center justify-between border-b border-border-subtle pb-3">
            <h3 class="font-display font-bold text-base text-text-primary">Top Up SheFaro Wallet</h3>
            <button onclick="window.closeModal()" class="text-text-secondary hover:text-text-primary"><span class="material-symbols-outlined text-[20px]">close</span></button>
          </div>
          <p class="text-xs text-text-secondary">Instant wallet recharge for freight deductions & COD remittance reserve</p>
          <div class="grid grid-cols-3 gap-2 text-xs font-bold">
            <button onclick="document.getElementById('topupAmt').value='500'" class="p-2.5 rounded-xl border border-border-subtle hover:border-primary text-text-primary">₹500</button>
            <button onclick="document.getElementById('topupAmt').value='1000'" class="p-2.5 rounded-xl border border-border-subtle hover:border-primary text-text-primary">₹1,000</button>
            <button onclick="document.getElementById('topupAmt').value='2000'" class="p-2.5 rounded-xl border border-border-subtle hover:border-primary text-text-primary">₹2,000</button>
          </div>
          <div>
            <label class="text-xs font-semibold text-text-secondary block mb-1">Enter Custom Amount (₹)</label>
            <input id="topupAmt" type="number" value="1000" min="100" class="w-full bg-surface-bright border border-border-subtle rounded-xl px-3 py-2 text-text-primary font-bold text-sm focus:outline-none"/>
          </div>
          <button onclick="window.confirmWalletTopup()" class="w-full py-3 rounded-xl bg-primary text-white text-xs font-bold shadow hover:bg-primary-container transition-all">
            Proceed with UPI / Net Banking
          </button>
        </div>
      </div>
    `;
  };

  window.confirmWalletTopup = function() {
    const amt = parseFloat(document.getElementById('topupAmt')?.value) || 1000;
    api.topUpWallet(amt);
    alert(`₹${amt} credited successfully to SheFaro Wallet!`);
    window.closeModal();
    window.renderApp();
  };

  window.openShippingLabelModal = function(shipment) {
    const modalContainer = document.getElementById('modalContainer');
    if (!modalContainer) return;

    modalContainer.innerHTML = `
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm overflow-y-auto">
        <div class="bg-surface rounded-2xl border border-border-subtle max-w-lg w-full p-6 shadow-2xl space-y-4 my-8">
          <div class="flex items-center justify-between border-b border-border-subtle pb-3">
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined text-status-delivered text-[24px]">verified</span>
              <h3 class="font-display font-bold text-base text-text-primary">Shipment Booked Successfully!</h3>
            </div>
            <button onclick="window.closeModal(); window.location.hash='all-shipments';" class="text-text-secondary hover:text-text-primary"><span class="material-symbols-outlined text-[20px]">close</span></button>
          </div>

          <!-- Printable Label Preview -->
          <div class="border-2 border-dashed border-border-subtle p-5 rounded-xl bg-white space-y-4 text-xs font-sans">
            <div class="flex items-center justify-between border-b pb-3">
              <img src="assets/images/logo.png" alt="SheFaro" class="h-6 w-auto object-contain"/>
              <div class="text-right">
                <span class="font-bold text-xs uppercase text-primary">${shipment.courier} Express</span>
                <p class="text-[10px] text-text-secondary">${shipment.package.paymentMethod}</p>
              </div>
            </div>

            <!-- Barcode representation -->
            <div class="text-center py-2 border-b">
              <div class="font-mono font-extrabold text-xl tracking-widest text-text-primary">${shipment.awb}</div>
              <div class="flex justify-center items-center gap-1 my-1.5 h-8">
                ${Array.from({ length: 30 }).map((_, i) => `<span class="inline-block bg-black h-8 ${i % 3 === 0 ? 'w-1' : i % 2 === 0 ? 'w-0.5' : 'w-1.5'}"></span>`).join('')}
              </div>
              <p class="text-[10px] text-text-secondary">Order ID: ${shipment.orderId}</p>
            </div>

            <!-- Sender / Recipient -->
            <div class="grid grid-cols-2 gap-4 border-b pb-3">
              <div>
                <p class="text-[10px] uppercase font-bold text-text-secondary">Deliver To (Consignee):</p>
                <p class="font-bold text-text-primary">${shipment.customer.name}</p>
                <p class="text-text-secondary">${shipment.customer.address}</p>
                <p class="text-text-secondary font-bold">${shipment.customer.city}, ${shipment.customer.pin}</p>
                <p class="text-text-secondary">Tel: ${shipment.customer.phone}</p>
              </div>
              <div>
                <p class="text-[10px] uppercase font-bold text-text-secondary">From (Shipper):</p>
                <p class="font-bold text-text-primary">${shipment.sender.name}</p>
                <p class="text-text-secondary">${shipment.sender.address}</p>
                <p class="text-text-secondary font-bold">${shipment.sender.city}, ${shipment.sender.pin}</p>
                <p class="text-text-secondary">Tel: ${shipment.sender.phone}</p>
              </div>
            </div>

            <div class="flex items-center justify-between text-[11px]">
              <span>Weight: <strong>${shipment.package.weight} kg</strong></span>
              <span>Value: <strong>₹${shipment.package.invoiceValue}</strong></span>
              <span>Pickup: <strong>Today</strong></span>
            </div>
          </div>

          <div class="flex items-center justify-end gap-2 pt-2">
            <button onclick="window.printLabel()" class="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-container transition-all flex items-center gap-1.5">
              <span class="material-symbols-outlined text-[18px]">print</span>
              <span>Print Shipping Label</span>
            </button>
            <button onclick="window.closeModal(); window.location.hash='all-shipments';" class="px-4 py-2 rounded-xl border border-border-subtle text-text-secondary hover:text-text-primary text-xs font-semibold">
              Done
            </button>
          </div>
        </div>
      </div>
    `;
  };

  window.openShippingLabelModalByAwb = function(awb) {
    const s = api.getShipmentByAwb(awb);
    if (s) window.openShippingLabelModal(s);
  };

  window.viewTaxInvoice = function(invId) {
    const inv = api.getInvoices().find(i => i.id === invId) || api.getInvoices()[0];
    const modalContainer = document.getElementById('modalContainer');
    if (!modalContainer) return;

    modalContainer.innerHTML = `
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm overflow-y-auto">
        <div class="bg-surface rounded-2xl border border-border-subtle max-w-lg w-full p-6 shadow-2xl space-y-4 my-8">
          <div class="flex items-center justify-between border-b border-border-subtle pb-3">
            <h3 class="font-display font-bold text-base text-text-primary">Tax Invoice • ${inv.invoiceNumber}</h3>
            <button onclick="window.closeModal()" class="text-text-secondary hover:text-text-primary"><span class="material-symbols-outlined text-[20px]">close</span></button>
          </div>

          <div class="p-4 border rounded-xl bg-white space-y-3 text-xs">
            <div class="flex items-center justify-between border-b pb-2">
              <div>
                <img src="assets/images/logo.png" alt="SheFaro" class="h-6 w-auto object-contain"/>
                <p class="text-[10px] text-text-secondary mt-1">Duttapulia, Nadia, WB 741501</p>
              </div>
              <div class="text-right">
                <p class="font-bold text-text-primary">GSTIN: 19AAHCS9912C1ZZ</p>
                <p class="text-[10px] text-text-secondary">SAC Code: 996511 (Freight Transport)</p>
              </div>
            </div>

            <div class="flex justify-between border-b pb-2 text-[11px]">
              <div>
                <p class="text-text-secondary">Billed To:</p>
                <p class="font-bold text-text-primary">Aesthetic Artgallery</p>
                <p class="text-text-secondary">GSTIN: 19AAACA8765A1Z5</p>
              </div>
              <div class="text-right">
                <p class="text-text-secondary">Period: ${inv.period}</p>
                <p class="text-text-secondary">Date: ${inv.date}</p>
                <span class="px-2 py-0.5 rounded bg-status-delivered/15 text-status-delivered font-bold text-[10px]">PAID</span>
              </div>
            </div>

            <div class="space-y-1.5 border-b pb-2">
              <div class="flex justify-between text-text-secondary"><span>Base Freight:</span><span>₹${(inv.amount * 0.82).toFixed(2)}</span></div>
              <div class="flex justify-between text-text-secondary"><span>Fuel & Docket Charges:</span><span>₹${(inv.amount * 0.18).toFixed(2)}</span></div>
              <div class="flex justify-between text-text-secondary"><span>CGST (9%) + SGST (9%):</span><span>₹${inv.taxGst.toFixed(2)}</span></div>
              <div class="flex justify-between font-bold text-text-primary pt-1 border-t"><span>Net Amount:</span><span>₹${inv.netPayable.toFixed(2)}</span></div>
            </div>
          </div>

          <div class="flex items-center justify-end gap-2 pt-2">
            <button onclick="window.printLabel()" class="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-container">
              Download PDF / Print
            </button>
            <button onclick="window.closeModal()" class="px-4 py-2 rounded-xl border border-border-subtle text-text-secondary text-xs">
              Close
            </button>
          </div>
        </div>
      </div>
    `;
  };

  window.printLabel = function() {
    window.print();
  };

  window.closeModal = function() {
    const modalContainer = document.getElementById('modalContainer');
    if (modalContainer) modalContainer.innerHTML = '';
  };

})();
