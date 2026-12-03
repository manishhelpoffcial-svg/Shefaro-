import assert from 'node:assert';
import { supabaseService } from '../server/services/supabase.js';

console.log('=== RUNNING SHEFARO COMPREHENSIVE AUDIT & VERIFICATION SUITE ===\n');

async function runTests() {
  let passed = 0;
  let total = 0;

  function test(name, fn) {
    total++;
    try {
      fn();
      console.log(`✅ [PASS] ${name}`);
      passed++;
    } catch (err) {
      console.error(`❌ [FAIL] ${name}`);
      console.error(err);
    }
  }

  async function asyncTest(name, fn) {
    total++;
    try {
      await fn();
      console.log(`✅ [PASS] ${name}`);
      passed++;
    } catch (err) {
      console.error(`❌ [FAIL] ${name}`);
      console.error(err);
    }
  }

  // 1. SHEFARO CUSTOMER ID TESTS
  await asyncTest('SheFaro Customer ID: generateUniqueSheFaroId returns exactly 10 digits', async () => {
    const id = await supabaseService.generateUniqueSheFaroId();
    assert.strictEqual(typeof id, 'string');
    assert.strictEqual(id.length, 10, `Generated ID ${id} length is not 10`);
    assert.ok(/^\d{10}$/.test(id), `Generated ID ${id} is not 10 numeric digits`);
  });

  await asyncTest('SheFaro Customer ID: 100 generated IDs are all unique and exactly 10 digits', async () => {
    const set = new Set();
    for (let i = 0; i < 100; i++) {
      const id = await supabaseService.generateUniqueSheFaroId();
      assert.strictEqual(id.length, 10);
      assert.ok(/^\d{10}$/.test(id));
      assert.ok(!set.has(id), `Collision detected on ${id}`);
      set.add(id);
    }
    assert.strictEqual(set.size, 100);
  });

  test('SheFaro Customer ID: normalizeSheFaroId rejects/repairs non-10 digit inputs', () => {
    // Valid 10 digits preserved
    assert.strictEqual(supabaseService.normalizeSheFaroId('4827310492'), '4827310492');
    assert.strictEqual(supabaseService.normalizeSheFaroId('9876543210'), '9876543210');

    // Legacy 6 digit mapped to 10 digits
    const legacy = supabaseService.normalizeSheFaroId('482731');
    assert.strictEqual(legacy.length, 10);
    assert.ok(/^\d{10}$/.test(legacy));

    // Null or empty returns null
    assert.strictEqual(supabaseService.normalizeSheFaroId(''), null);
    assert.strictEqual(supabaseService.normalizeSheFaroId(null), null);
  });

  // 2. SHIPMENT REFERENCE ID TESTS
  await asyncTest('Shipment Reference ID: generateShipmentReferenceId format is SH + 8 numeric digits', async () => {
    const ref = await supabaseService.generateShipmentReferenceId();
    assert.strictEqual(typeof ref, 'string');
    assert.strictEqual(ref.length, 10, `Shipment ref ${ref} length is not 10`);
    assert.ok(/^SH\d{8}$/.test(ref), `Shipment ref ${ref} does not match SH + 8 digits`);
  });

  await asyncTest('Shipment Reference ID: 50 generated references are unique and well-formatted', async () => {
    const set = new Set();
    for (let i = 0; i < 50; i++) {
      const ref = await supabaseService.generateShipmentReferenceId();
      assert.ok(/^SH\d{8}$/.test(ref));
      assert.ok(!set.has(ref));
      set.add(ref);
    }
    assert.strictEqual(set.size, 50);
  });

  // 3. WALLET & TOP-UP TESTS
  await asyncTest('Wallet Top-up: Create request, submit UTR, approve, duplicate prevention', async () => {
    const profiles = await supabaseService.getAllProfiles();
    const client = profiles.find(p => p.role !== 'admin') || profiles[0];
    assert.ok(client, 'Found client profile');

    const topupRes = await supabaseService.createWalletTopupRequest(client.id, 1500);
    assert.ok(topupRes.success);
    assert.ok(topupRes.request);
    assert.ok(topupRes.request.id);
    assert.ok(topupRes.request.reference_id);
    assert.strictEqual(topupRes.request.amount, 1500);

    // Submit UTR
    const utrRes = await supabaseService.submitTopupUtr(topupRes.request.id, 'UTR9988776655');
    assert.ok(utrRes.success);

    // Admin approve
    const initialSummary = await supabaseService.getClientDetailsWithAnalytics(client.id);
    const initialBal = initialSummary.walletBalance || 0;

    const approveRes = await supabaseService.approveWalletTopup(topupRes.request.id, 'admin_test', 'Admin test approval');
    assert.ok(approveRes.success);

    // Check balance credited
    const afterSummary = await supabaseService.getClientDetailsWithAnalytics(client.id);
    const afterBal = afterSummary.walletBalance || 0;
    assert.strictEqual(Math.round((afterBal - initialBal) * 100) / 100, 1500);

    // Prevent duplicate approval
    const duplicateRes = await supabaseService.approveWalletTopup(topupRes.request.id, 'admin_test', 'Duplicate attempt');
    assert.strictEqual(duplicateRes.success, false);
    assert.ok(duplicateRes.error.includes('already'));
  });

  // 4. NOTIFICATIONS TESTS
  await asyncTest('Notifications: Creation, listing, and mark as read', async () => {
    const profiles = await supabaseService.getAllProfiles();
    const client = profiles.find(p => p.role !== 'admin') || profiles[0];

    const notif = supabaseService.addNotification(
      client.id,
      {
        title: 'Test Milestone',
        message: 'Your test parcel has been processed.',
        type: 'info'
      }
    );
    assert.ok(notif.id);

    const userNotifs = supabaseService.getUserNotifications(client.id);
    const found = userNotifs.find(n => n.id === notif.id);
    assert.ok(found);
    assert.strictEqual(found.is_read, false);

    supabaseService.markNotificationRead(notif.id);
    const updated = supabaseService.getUserNotifications(client.id).find(n => n.id === notif.id);
    assert.strictEqual(updated.is_read, true);
  });

  // 5. INVOICES & STATEMENTS TESTS
  await asyncTest('Invoices & Statements: Partial payment & balance due deduction', async () => {
    const profiles = await supabaseService.getAllProfiles();
    const client = profiles.find(p => p.role !== 'admin') || profiles[0];

    const invRes = await supabaseService.createInvoice({
      userId: client.id,
      billingCycle: 'weekly',
      totalAmount: 1200
    });
    assert.ok(invRes.success);
    const inv = invRes.invoice;
    assert.ok(inv.id);
    const dueBefore = inv.amount_due !== undefined ? inv.amount_due : inv.outstanding_amount;

    if (dueBefore > 0) {
      const payAmt = Math.min(200, dueBefore);
      const payRes = await supabaseService.payInvoice(inv.id, client.id, payAmt, 'PAY_TEST_REF');
      assert.ok(payRes.success);
      assert.strictEqual(payRes.invoice.amount_due, dueBefore - payAmt);
    }
  });

  // 6. ADMIN DASHBOARD STATS TESTS
  test('Admin Dashboard Stats: getSystemAdminStats returns valid activity counts', () => {
    const stats = supabaseService.getSystemAdminStats();
    assert.ok(stats);
    assert.strictEqual(typeof stats.todayVolume, 'number');
    assert.strictEqual(typeof stats.weeklyThroughput, 'number');
    assert.strictEqual(typeof stats.monthlyTotal, 'number');
    assert.strictEqual(typeof stats.totalLifetime, 'number');
    assert.ok(Array.isArray(stats.dailyBreakdown));
    assert.ok(stats.totalLifetime >= 0);
  });

  // 7. CLIENT MANAGEMENT TESTS
  await asyncTest('Client Management: List clients and direct login token generation', async () => {
    const profiles = await supabaseService.getAllProfiles();
    const client = profiles.find(p => p.role !== 'admin') || profiles[0];

    const directLoginRes = await supabaseService.directLoginAsClient(client.id);
    assert.ok(directLoginRes.success);
    assert.ok(directLoginRes.token);
    assert.strictEqual(directLoginRes.user.id, client.id);
  });

  console.log(`\n==================================================`);
  console.log(`AUDIT RESULTS: ${passed} / ${total} tests passed.`);
  console.log(`==================================================\n`);

  if (passed === total) {
    console.log('🎉 ALL AUTOMATED VERIFICATION CHECKS PASSED PERFECTLY!');
  } else {
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Test runner fatal error:', err);
  process.exit(1);
});
