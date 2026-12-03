/**
 * SheFaro Customer Panel Application
 * Handles SPA hash routing, UI rendering, modals, and user interactions.
 */

(function() {
  'use strict';

  const api = window.SheFaroAPI;
  const mainContent = document.getElementById('mainContent');
  const headerTitle = document.getElementById('headerTitle');
  const headerSubtitle = document.getElementById('headerSubtitle');
  const headerWallet = document.getElementById('headerWalletBalance');
  const navPendingBadge = document.getElementById('navPendingBadge');
  const navNdrBadge = document.getElementById('navNdrBadge');
  const modalContainer = document.getElementById('modalContainer');

  // --- Router State ---
  function getRoute() {
    const hash = window.location.hash.replace('#', '') || 'dashboard';
    return hash;
  }

  function updateSidebarActive(route) {
    document.querySelectorAll('.nav-link').forEach(link => {
      const navTarget = link.getAttribute('data-nav');
      if (navTarget === route) {
        link.classList.add('bg-surface-container-low', 'text-primary', 'font-semibold');
        link.classList.remove('text-text-secondary');
      } else {
        link.classList.remove('bg-surface-container-low', 'text-primary', 'font-semibold');
        link.classList.add('text-text-secondary');
      }
    });

    // Close mobile drawer on route change
    const sidebar = document.getElementById('sidebar');
    const backdrop = document.getElementById('drawerBackdrop');
    if (sidebar && backdrop) {
      sidebar.classList.add('-translate-x-full');
      backdrop.classList.add('hidden');
    }
  }

  function updateHeader(route) {
    const stats = api.getPerformanceStats();
    if (headerWallet) headerWallet.textContent = stats.walletBalance.toFixed(2);
    if (navPendingBadge) navPendingBadge.textContent = stats.pendingCount;
    if (navNdrBadge) navNdrBadge.textContent = stats.ndrCount;

    const titles = {
      'dashboard': { title: 'Dashboard', sub: "Here’s what’s happening with your shipments." },
      'create-shipment': { title: 'Create Shipment', sub: 'Book a parcel with verified courier doorstep pickup' },
      'all-shipments': { title: 'All Shipments', sub: 'Track, manage, and filter domestic shipments across India' },
      'pending-shipments': { title: 'Pending Shipments', sub: 'Orders awaiting AWB assignment or scheduled pickup' },
      'orders': { title: 'Orders', sub: 'Customer orders and fulfillment management' },
      'returns': { title: 'Returns', sub: 'Monitor return shipments and customer return requests' },
      'ndr-rto': { title: 'NDR & RTO Management', sub: 'Action non-delivery exceptions and schedule reattempts' },
      'billing': { title: 'Invoices & Billing', sub: 'Wallet statements, GST tax invoices, and remittances' },
      'courier-zone': { title: 'Courier Zone', sub: 'Check pin code serviceability and partner SLAs' },
      'rate-card': { title: 'Rate Card', sub: 'Domestic weight slabs and multi-carrier price matrix' },
      'tracking': { title: 'Track Shipment', sub: 'Live milestone tracking by AWB, Order ID, or Mobile' },
      'shefaro-one': { title: 'SheFaro One', sub: 'Single parcel on-demand doorstep dispatch across India' },
      'account': { title: 'My Account', sub: 'Business profile, saved pickup warehouses, and security' },
      'support': { title: 'Sahayta / Support', sub: '24x7 helpdesk, ticket history, and direct contacts' }
    };

    const current = titles[route] || { title: 'Dashboard', sub: 'SheFaro Multi-Carrier Logistics Ecosystem' };
    if (headerTitle) headerTitle.textContent = current.title;
    if (headerSubtitle) headerSubtitle.textContent = current.sub;
  }

  // --- Views ---

  function renderDashboard() {
    const stats = api.getPerformanceStats();
    const notices = api.getNotices();
    const shipments = api.getShipments().slice(0, 5);
    const user = api.getUser();

    return `
      <!-- Greeting Banner matching SheFaro design system -->
      <div class="relative overflow-hidden rounded-2xl bg-gradient-to-r from-primary to-secondary p-6 sm:p-8 text-white shadow-lg">
        <div class="absolute -right-10 -bottom-10 w-60 h-60 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
        <div class="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div class="flex items-center gap-2 mb-2">
              <span class="px-2.5 py-0.5 rounded-full bg-white/20 text-xs font-semibold uppercase tracking-wider backdrop-blur-sm">Commercial Account</span>
              <span class="text-xs text-white/80">ID: ${user.id}</span>
            </div>
            <h2 class="font-display font-bold text-2xl sm:text-3xl text-white">Good afternoon! 👋</h2>
            <p class="text-sm sm:text-base text-white/80 mt-1 max-w-xl">Here’s what’s happening with your shipments.</p>
          </div>
          <div class="flex flex-wrap items-center gap-3">
            <a href="#create-shipment" class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-primary font-semibold text-sm shadow hover:bg-surface-container-low transition-all">
              <span class="material-symbols-outlined text-[20px]">add_box</span>
              <span>New Shipment</span>
            </a>
            <a href="#tracking" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-medium text-sm backdrop-blur-sm transition-all border border-white/20">
              <span class="material-symbols-outlined text-[20px]">search</span>
              <span>Track AWB</span>
            </a>
          </div>
        </div>
      </div>

      <!-- Shipment Notices / Alerts (Functional match to old panel reference) -->
      ${notices.length > 0 ? `
        <div class="space-y-3">
          <div class="flex items-center justify-between">
            <h3 class="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-2">
              <span class="material-symbols-outlined text-[18px] text-primary">campaign</span>
              <span>Service Alerts & Notices</span>
            </h3>
            <span class="text-xs text-text-secondary">${notices.length} active</span>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            ${notices.map(n => `
              <div class="bg-surface rounded-xl p-4 shadow-sm border border-border-subtle ${n.borderClass} relative flex items-start justify-between gap-3">
                <div class="flex items-start gap-3">
                  <span class="material-symbols-outlined text-[22px] shrink-0 mt-0.5 text-primary">${n.icon}</span>
                  <div>
                    <div class="flex items-center gap-2 mb-1">
                      <span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${n.badgeClass}">${n.category}</span>
                      <span class="text-xs font-bold text-text-primary">${n.title}</span>
                    </div>
                    <p class="text-xs text-text-secondary leading-relaxed">${n.message}</p>
                    ${n.linkText ? `
                      <a href="${n.linkAction}" class="inline-flex items-center gap-1 text-xs font-bold text-primary hover:text-primary-container mt-2">
                        <span>${n.linkText}</span>
                        <span class="material-symbols-outlined text-[14px]">arrow_forward</span>
                      </a>
                    ` : ''}
                  </div>
                </div>
                <button onclick="window.dismissNotice('${n.id}')" class="text-text-secondary hover:text-text-primary p-1 rounded-lg" title="Dismiss">
                  <span class="material-symbols-outlined text-[16px]">close</span>
                </button>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <!-- Shipping Performance (4 Stat Cards matching reference) -->
      <section class="space-y-3">
        <div class="flex items-center justify-between">
          <h3 class="font-display font-bold text-base sm:text-lg text-text-primary flex items-center gap-2">
            <span class="material-symbols-outlined text-primary text-[22px]">bar_chart</span>
            <span>Shipping Performance</span>
          </h3>
          <span class="text-xs text-text-secondary">Synced live with courier network</span>
        </div>

        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <!-- Today's Orders -->
          <div class="bg-surface p-5 rounded-2xl border border-border-subtle shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
            <div class="flex items-center justify-between mb-2">
              <span class="text-[11px] font-bold tracking-wider uppercase text-text-secondary">Today's Orders</span>
              <div class="w-9 h-9 rounded-xl bg-status-delivered/10 text-status-delivered flex items-center justify-center">
                <span class="material-symbols-outlined text-[20px]">bolt</span>
              </div>
            </div>
            <div>
              <p class="font-display font-extrabold text-3xl text-text-primary">${stats.todayOrders}</p>
              <p class="text-xs text-text-secondary mt-1">Oct 05, 2026 bookings</p>
            </div>
          </div>

          <!-- Last 7 Days -->
          <div class="bg-surface p-5 rounded-2xl border border-border-subtle shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
            <div class="flex items-center justify-between mb-2">
              <span class="text-[11px] font-bold tracking-wider uppercase text-text-secondary">Last 7 Days</span>
              <div class="w-9 h-9 rounded-xl bg-primary-fixed text-primary flex items-center justify-center">
                <span class="material-symbols-outlined text-[20px]">show_chart</span>
              </div>
            </div>
            <div>
              <p class="font-display font-extrabold text-3xl text-text-primary">${stats.last7Days}</p>
              <p class="text-xs text-text-secondary mt-1">Past 7 days performance</p>
            </div>
          </div>

          <!-- This Month -->
          <div class="bg-surface p-5 rounded-2xl border border-border-subtle shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
            <div class="flex items-center justify-between mb-2">
              <span class="text-[11px] font-bold tracking-wider uppercase text-text-secondary">This Month</span>
              <div class="w-9 h-9 rounded-xl bg-secondary-fixed text-secondary flex items-center justify-center">
                <span class="material-symbols-outlined text-[20px]">calendar_month</span>
              </div>
            </div>
            <div>
              <p class="font-display font-extrabold text-3xl text-text-primary">${stats.thisMonth}</p>
              <p class="text-xs text-text-secondary mt-1">October 2026 dispatches</p>
            </div>
          </div>

          <!-- This Year -->
          <div class="bg-surface p-5 rounded-2xl border border-border-subtle shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
            <div class="flex items-center justify-between mb-2">
              <span class="text-[11px] font-bold tracking-wider uppercase text-text-secondary">This Year</span>
              <div class="w-9 h-9 rounded-xl bg-surface-container-high text-primary flex items-center justify-center">
                <span class="material-symbols-outlined text-[20px]">public</span>
              </div>
            </div>
            <div>
              <p class="font-display font-extrabold text-3xl text-text-primary">${stats.thisYear}</p>
              <p class="text-xs text-text-secondary mt-1">Total volume in 2026</p>
            </div>
          </div>
        </div>
      </section>

      <!-- Quick Actions Grid (All 9 items preserved and modernized from the old panel) -->
      <section class="space-y-3">
        <div class="flex items-center justify-between">
          <h3 class="font-display font-bold text-base sm:text-lg text-text-primary flex items-center gap-2">
            <span class="material-symbols-outlined text-primary text-[22px]">apps</span>
            <span>Quick Actions</span>
          </h3>
          <span class="text-xs text-text-secondary">Frequently used tools</span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <!-- 1. New Shipment -->
          <a href="#create-shipment" class="bg-surface p-4 rounded-2xl border border-border-subtle shadow-sm hover:border-primary/50 hover:shadow-md transition-all group flex items-center justify-between">
            <div class="flex items-center gap-3.5">
              <div class="w-12 h-12 rounded-xl bg-status-delivered text-white flex items-center justify-center group-hover:scale-105 transition-transform shadow-sm">
                <span class="material-symbols-outlined text-[26px]">add</span>
              </div>
              <div>
                <h4 class="font-display font-bold text-sm text-text-primary group-hover:text-primary transition-colors">New Shipment</h4>
                <p class="text-xs text-text-secondary">Create a new shipment</p>
              </div>
            </div>
            <span class="material-symbols-outlined text-[20px] text-text-secondary/50 group-hover:text-primary group-hover:translate-x-1 transition-all">chevron_right</span>
          </a>

          <!-- 2. All Shipments -->
          <a href="#all-shipments" class="bg-surface p-4 rounded-2xl border border-border-subtle shadow-sm hover:border-primary/50 hover:shadow-md transition-all group flex items-center justify-between">
            <div class="flex items-center gap-3.5">
              <div class="w-12 h-12 rounded-xl bg-primary text-white flex items-center justify-center group-hover:scale-105 transition-transform shadow-sm">
                <span class="material-symbols-outlined text-[24px]">local_shipping</span>
              </div>
              <div>
                <h4 class="font-display font-bold text-sm text-text-primary group-hover:text-primary transition-colors">All Shipments</h4>
                <p class="text-xs text-text-secondary">Manage your shipments</p>
              </div>
            </div>
            <span class="material-symbols-outlined text-[20px] text-text-secondary/50 group-hover:text-primary group-hover:translate-x-1 transition-all">chevron_right</span>
          </a>

          <!-- 3. Pending Shipments -->
          <a href="#pending-shipments" class="bg-surface p-4 rounded-2xl border border-border-subtle shadow-sm hover:border-primary/50 hover:shadow-md transition-all group flex items-center justify-between">
            <div class="flex items-center gap-3.5">
              <div class="w-12 h-12 rounded-xl bg-status-transit text-white flex items-center justify-center group-hover:scale-105 transition-transform shadow-sm">
                <span class="material-symbols-outlined text-[24px]">schedule</span>
              </div>
              <div>
                <div class="flex items-center gap-2">
                  <h4 class="font-display font-bold text-sm text-text-primary group-hover:text-primary transition-colors">Pending Shipments</h4>
                  <span class="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-status-transit/20 text-status-transit">${stats.pendingCount}</span>
                </div>
                <p class="text-xs text-text-secondary">Shipments waiting for action</p>
              </div>
            </div>
            <span class="material-symbols-outlined text-[20px] text-text-secondary/50 group-hover:text-primary group-hover:translate-x-1 transition-all">chevron_right</span>
          </a>

          <!-- 4. Invoices & Billing -->
          <a href="#billing" class="bg-surface p-4 rounded-2xl border border-border-subtle shadow-sm hover:border-primary/50 hover:shadow-md transition-all group flex items-center justify-between">
            <div class="flex items-center gap-3.5">
              <div class="w-12 h-12 rounded-xl bg-indigo-600 text-white flex items-center justify-center group-hover:scale-105 transition-transform shadow-sm">
                <span class="material-symbols-outlined text-[24px]">receipt</span>
              </div>
              <div>
                <div class="flex items-center gap-2">
                  <h4 class="font-display font-bold text-sm text-text-primary group-hover:text-primary transition-colors">Invoices & Billing</h4>
                  <span class="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700">2</span>
                </div>
                <p class="text-xs text-text-secondary">View billing and invoices</p>
              </div>
            </div>
            <span class="material-symbols-outlined text-[20px] text-text-secondary/50 group-hover:text-primary group-hover:translate-x-1 transition-all">chevron_right</span>
          </a>

          <!-- 5. My Account -->
          <a href="#account" class="bg-surface p-4 rounded-2xl border border-border-subtle shadow-sm hover:border-primary/50 hover:shadow-md transition-all group flex items-center justify-between">
            <div class="flex items-center gap-3.5">
              <div class="w-12 h-12 rounded-xl bg-sky-600 text-white flex items-center justify-center group-hover:scale-105 transition-transform shadow-sm">
                <span class="material-symbols-outlined text-[24px]">manage_accounts</span>
              </div>
              <div>
                <h4 class="font-display font-bold text-sm text-text-primary group-hover:text-primary transition-colors">My Account</h4>
                <p class="text-xs text-text-secondary">Manage your account</p>
              </div>
            </div>
            <span class="material-symbols-outlined text-[20px] text-text-secondary/50 group-hover:text-primary group-hover:translate-x-1 transition-all">chevron_right</span>
          </a>

          <!-- 6. Sahayta -->
          <a href="#support" class="bg-surface p-4 rounded-2xl border border-border-subtle shadow-sm hover:border-primary/50 hover:shadow-md transition-all group flex items-center justify-between">
            <div class="flex items-center gap-3.5">
              <div class="w-12 h-12 rounded-xl bg-slate-700 text-white flex items-center justify-center group-hover:scale-105 transition-transform shadow-sm">
                <span class="material-symbols-outlined text-[24px]">headset_mic</span>
              </div>
              <div>
                <h4 class="font-display font-bold text-sm text-text-primary group-hover:text-primary transition-colors">Sahayta</h4>
                <p class="text-xs text-text-secondary">Get help</p>
              </div>
            </div>
            <span class="material-symbols-outlined text-[20px] text-text-secondary/50 group-hover:text-primary group-hover:translate-x-1 transition-all">chevron_right</span>
          </a>

          <!-- 7. Courier Zone -->
          <a href="#courier-zone" class="bg-surface p-4 rounded-2xl border border-border-subtle shadow-sm hover:border-primary/50 hover:shadow-md transition-all group flex items-center justify-between">
            <div class="flex items-center gap-3.5">
              <div class="w-12 h-12 rounded-xl bg-cyan-600 text-white flex items-center justify-center group-hover:scale-105 transition-transform shadow-sm">
                <span class="material-symbols-outlined text-[24px]">pin_drop</span>
              </div>
              <div>
                <h4 class="font-display font-bold text-sm text-text-primary group-hover:text-primary transition-colors">Courier Zone</h4>
                <p class="text-xs text-text-secondary">Available couriers in your area</p>
              </div>
            </div>
            <span class="material-symbols-outlined text-[20px] text-text-secondary/50 group-hover:text-primary group-hover:translate-x-1 transition-all">search</span>
          </a>

          <!-- 8. Rate Card -->
          <a href="#rate-card" class="bg-surface p-4 rounded-2xl border border-border-subtle shadow-sm hover:border-primary/50 hover:shadow-md transition-all group flex items-center justify-between">
            <div class="flex items-center gap-3.5">
              <div class="w-12 h-12 rounded-xl bg-teal-600 text-white flex items-center justify-center group-hover:scale-105 transition-transform shadow-sm">
                <span class="material-symbols-outlined text-[24px]">currency_rupee</span>
              </div>
              <div>
                <h4 class="font-display font-bold text-sm text-text-primary group-hover:text-primary transition-colors">Rate Card</h4>
                <p class="text-xs text-text-secondary">See rates of domestic & heavy loads</p>
              </div>
            </div>
            <span class="material-symbols-outlined text-[20px] text-text-secondary/50 group-hover:text-primary group-hover:translate-x-1 transition-all">search</span>
          </a>

          <!-- 9. Self Help / Sahayta -->
          <a href="#support" class="bg-surface p-4 rounded-2xl border border-border-subtle shadow-sm hover:border-primary/50 hover:shadow-md transition-all group flex items-center justify-between">
            <div class="flex items-center gap-3.5">
              <div class="w-12 h-12 rounded-xl bg-slate-700 text-white flex items-center justify-center group-hover:scale-105 transition-transform shadow-sm">
                <span class="material-symbols-outlined text-[24px]">headset_mic</span>
              </div>
              <div>
                <h4 class="font-display font-bold text-sm text-text-primary group-hover:text-primary transition-colors">Self Help</h4>
                <p class="text-xs text-text-secondary">Read FAQs & Raise a ticket</p>
              </div>
            </div>
            <span class="material-symbols-outlined text-[20px] text-text-secondary/50 group-hover:text-primary group-hover:translate-x-1 transition-all">chevron_right</span>
          </a>
        </div>
      </section>

      <!-- Recent Shipments Table / Card View -->
      <section class="bg-surface rounded-2xl border border-border-subtle shadow-sm p-5 sm:p-6 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border-subtle pb-4">
          <div>
            <h3 class="font-display font-bold text-base sm:text-lg text-text-primary">Recent Shipments</h3>
            <p class="text-xs text-text-secondary">Latest bookings and domestic courier statuses</p>
          </div>
          <div class="flex items-center gap-2">
            <a href="#all-shipments" class="text-xs font-bold text-primary hover:text-primary-container px-3 py-1.5 rounded-lg hover:bg-surface-container-low transition-colors flex items-center gap-1">
              <span>View All Shipments</span>
              <span class="material-symbols-outlined text-[16px]">arrow_forward</span>
            </a>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead class="bg-surface-bright text-text-secondary uppercase text-[10px] tracking-wider font-semibold border-b border-border-subtle">
              <tr>
                <th class="py-3 px-3">AWB / Order</th>
                <th class="py-3 px-3">Courier</th>
                <th class="py-3 px-3">Recipient</th>
                <th class="py-3 px-3">Status</th>
                <th class="py-3 px-3">Date</th>
                <th class="py-3 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border-subtle">
              ${shipments.map(s => `
                <tr class="hover:bg-surface-bright/60 transition-colors">
                  <td class="py-3 px-3">
                    <p class="font-mono font-bold text-text-primary">${s.awb}</p>
                    <p class="text-[11px] text-text-secondary">${s.orderId}</p>
                  </td>
                  <td class="py-3 px-3">
                    <span class="inline-flex items-center gap-1 font-semibold text-text-primary">
                      <span class="material-symbols-outlined text-primary text-[16px]">local_shipping</span>
                      ${s.courier}
                    </span>
                    <p class="text-[10px] text-text-secondary">${s.courierType}</p>
                  </td>
                  <td class="py-3 px-3">
                    <p class="font-semibold text-text-primary">${s.customer.name}</p>
                    <p class="text-[11px] text-text-secondary">${s.customer.city} (${s.customer.pin})</p>
                  </td>
                  <td class="py-3 px-3">
                    <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      s.statusCode === 'DELIVERED' ? 'bg-status-delivered/15 text-status-delivered' :
                      s.statusCode === 'IN_TRANSIT' ? 'bg-status-transit/15 text-status-transit' :
                      s.statusCode === 'NDR' ? 'bg-status-alert/15 text-status-alert' :
                      'bg-surface-container-high text-primary'
                    }">
                      <span class="w-1.5 h-1.5 rounded-full ${
                        s.statusCode === 'DELIVERED' ? 'bg-status-delivered' :
                        s.statusCode === 'IN_TRANSIT' ? 'bg-status-transit' :
                        s.statusCode === 'NDR' ? 'bg-status-alert' :
                        'bg-primary'
                      }"></span>
                      ${s.status}
                    </span>
                  </td>
                  <td class="py-3 px-3 text-text-secondary">${s.bookingDate}</td>
                  <td class="py-3 px-3 text-right">
                    <button onclick="window.viewShipmentTracking('${s.awb}')" class="px-2.5 py-1 text-xs font-semibold rounded-lg bg-surface-container-low text-primary hover:bg-surface-container transition-colors">
                      Track
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  // Attach global dismiss function
  window.dismissNotice = function(id) {
    api.dismissNotice(id);
    renderApp();
  };

  window.viewShipmentTracking = function(awb) {
    window.location.hash = 'tracking';
    setTimeout(() => {
      const input = document.getElementById('trackingInput');
      if (input) {
        input.value = awb;
        window.performTracking();
      }
    }, 100);
  };

  // --- Main Render Dispatcher ---
  function renderApp() {
    const route = getRoute();
    updateSidebarActive(route);
    updateHeader(route);

    if (route === 'dashboard') {
      mainContent.innerHTML = renderDashboard();
    } else if (route === 'create-shipment') {
      mainContent.innerHTML = window.renderCreateShipmentView();
    } else if (route === 'all-shipments') {
      mainContent.innerHTML = window.renderAllShipmentsView();
    } else if (route === 'pending-shipments') {
      mainContent.innerHTML = window.renderPendingShipmentsView();
    } else if (route === 'orders') {
      mainContent.innerHTML = window.renderOrdersView();
    } else if (route === 'returns') {
      mainContent.innerHTML = window.renderReturnsView();
    } else if (route === 'ndr-rto') {
      mainContent.innerHTML = window.renderNdrRtoView();
    } else if (route === 'billing') {
      mainContent.innerHTML = window.renderBillingView();
    } else if (route === 'courier-zone') {
      mainContent.innerHTML = window.renderCourierZoneView();
    } else if (route === 'rate-card') {
      mainContent.innerHTML = window.renderRateCardView();
    } else if (route === 'tracking') {
      mainContent.innerHTML = window.renderTrackingView();
    } else if (route === 'shefaro-one') {
      mainContent.innerHTML = window.renderSheFaroOneView();
    } else if (route === 'account') {
      mainContent.innerHTML = window.renderAccountView();
    } else if (route === 'support') {
      mainContent.innerHTML = window.renderSupportView();
    } else {
      mainContent.innerHTML = renderDashboard();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // --- UI Event Handlers ---
  window.addEventListener('hashchange', renderApp);

  document.addEventListener('DOMContentLoaded', () => {
    // Mobile Drawer Handlers
    const openBtn = document.getElementById('openDrawerBtn');
    const closeBtn = document.getElementById('closeDrawerBtn');
    const sidebar = document.getElementById('sidebar');
    const backdrop = document.getElementById('drawerBackdrop');

    if (openBtn && sidebar && backdrop) {
      openBtn.addEventListener('click', () => {
        sidebar.classList.remove('-translate-x-full');
        backdrop.classList.remove('hidden');
      });
    }

    if (closeBtn && sidebar && backdrop) {
      closeBtn.addEventListener('click', () => {
        sidebar.classList.add('-translate-x-full');
        backdrop.classList.add('hidden');
      });
    }

    if (backdrop && sidebar) {
      backdrop.addEventListener('click', () => {
        sidebar.classList.add('-translate-x-full');
        backdrop.classList.add('hidden');
      });
    }

    // Logout Action
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to log out of your SheFaro panel?')) {
          api.logout();
        }
      });
    }

    // Wallet Topup Modal
    const openWalletBtn = document.getElementById('openWalletBtn');
    if (openWalletBtn) {
      openWalletBtn.addEventListener('click', () => {
        window.openWalletModal();
      });
    }

    // Initial render
    renderApp();
  });

  window.renderApp = renderApp;

})();
