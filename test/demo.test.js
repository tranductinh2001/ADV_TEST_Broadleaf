import test from 'node:test';
import assert from 'node:assert/strict';
import { NaiveMonolithBackend } from '../src/without-pattern/NaiveMonolithBackend.js';
import { BroadleafCheckoutEngine } from '../src/with-pattern/core/checkout/BroadleafCheckoutEngine.js';
import { getRealCodeMetrics } from '../src/metrics.js';
import { createAppServer, createSingleWebServer } from '../server.js';
import vercelHandler from '../api/index.js';

const naive = new NaiveMonolithBackend();
const broadleaf = new BroadleafCheckoutEngine();

test('Test 1 (Strategy): Gắn gói Ship mới ($1.50) bằng cấu hình — Web A lỗi, Web B chạy ngay', async () => {
  const opts = { shippingStrategy: 'flat_15k', simulateFailureAt: 'none' };
  const rA = await naive.processCheckout(opts);
  const rB = await broadleaf.processCheckout(opts);

  assert.equal(rA.success, false);
  assert.match(rA.error, /Không hỗ trợ/);
  assert.equal(rB.success, true);
  assert.equal(rB.env.order.shippingFee, 1.5);
});

test('Test 2 (Proxy + Chain): Plugin 1STBUY (-20%) + HANDLED_STOP — Web A bỏ sót, Web B chạy đúng', async () => {
  const opts = {
    shippingStrategy: 'standard',
    enableFlashSalePlugin: true,
    enableGiftModule: true,
    enableLoyaltyModule: true,
    stopAfterGift: true,
  };
  const rA = await naive.processCheckout(opts);
  const rB = await broadleaf.processCheckout(opts);

  // Web A bỏ sót 1STBUY (-20%), chỉ giảm $5.00 VIP Gift
  assert.equal(rA.env.order.discountAmount, 5.0);
  assert.ok(rA.ignoredPlugin);

  // Web B $Proxy gọi 1STBUY ($8.39) + Gift ($5.00) = $13.39, dừng tại HANDLED_STOP nên Loyalty = 0
  assert.equal(rB.env.order.discountAmount, 13.39);
  assert.equal(rB.env.order.loyaltyPointsEarned, 0);
  assert.ok(rB.trace.some((t) => t.status === 'STOPPED'));
});

test('Test 3 (Chain + Command Rollback): Lỗi Trừ kho — Web A treo ví & thuế, Web B rollback LIFO sạch', async () => {
  const opts = { shippingStrategy: 'vip_banded', enableGiftModule: true, simulateFailureAt: 'inventory' };
  const rA = await naive.processCheckout(opts);
  const rB = await broadleaf.processCheckout(opts);

  assert.equal(rA.success, false);
  assert.equal(rA.dataIntegrityStatus, 'DIRTY_STATE_LEAK');
  assert.equal(rA.env.externalState.paymentStatus, 'CAPTURED');
  assert.equal(rA.env.externalState.taxStatus, 'COMMITTED');
  assert.ok(rA.env.externalState.customerWalletBalance < 100.0);

  assert.equal(rB.success, false);
  assert.equal(rB.dataIntegrityStatus, 'ROLLED_BACK_CLEAN');
  assert.equal(rB.env.externalState.paymentStatus, 'VOIDED_BY_ROLLBACK');
  assert.equal(rB.env.externalState.taxStatus, 'REVERTED_BY_ROLLBACK');
  assert.equal(rB.env.externalState.customerWalletBalance, 100.0);
});

test('Test 4 (Template Method + Observer): Khôi phục ngữ cảnh finally về en-US & kiểm tra Sync block', async () => {
  const opts = { locale: 'vi-VN', asyncEvents: false, mailServerDelayMs: 60 };
  const rA = await naive.processCheckout(opts);
  const rB = await broadleaf.processCheckout(opts);

  assert.equal(rA.dataIntegrityStatus, 'CONTEXT_LEAKED');
  assert.equal(rA.env.requestContext.locale, 'vi-VN');

  assert.equal(rB.dataIntegrityStatus, 'CLEAN');
  assert.equal(rB.env.requestContext.locale, 'en-US');
  assert.equal(rB.env.externalState.notificationsSent[0].locale, 'vi-VN');
  assert.ok(rB.durationMs >= 50);
});

test('Test 5 (Visitor): Admin AdornedTargetCollectionMetadata — Web A sai nhánh, Web B chuẩn Double Dispatch', () => {
  const rA = naive.adminMetadataQuery('adorned');
  const rB = broadleaf.adminMetadataQuery('adorned');

  assert.ok(rA.error);
  assert.equal(rB.requestType, 'ADORNED');
  assert.equal(rB.instanceofCount, 0);
});

test('Test 6 (Builder + Prototype): Web A bị nhiễu lọc chung & đảo tham số, Web B cô lập hoàn toàn', () => {
  const rA = naive.adminRuleAndFilterTest({
    simulatePositionalMistake: true,
    queryAValue: 15,
    queryBValue: 'Habanero',
  });
  const rB = broadleaf.adminRuleAndFilterTest({
    omitOperatorsInBuilder: false,
    queryAValue: 15,
    queryBValue: 'Habanero',
  });

  assert.equal(rA.filterIsolation, 'SHARED_MUTABLE_CONTAMINATED');
  assert.equal(rA.queryA.count, 1);
  assert.ok(rA.builderMissingWarning);

  assert.equal(rB.filterIsolation, 'ISOLATED_CLONES');
  assert.equal(rB.queryA.count, 2); // Habanero Shirt ($19.99) + Fiery Gift Pack ($29.99)
  assert.equal(rB.queryB.count, 1); // Habanero Shirt
  assert.equal(rB.builderMissingWarning, null);

  const rB_omit = broadleaf.adminRuleAndFilterTest({ omitOperatorsInBuilder: true });
  assert.ok(rB_omit.builderMissingWarning);
});

test('Đo chỉ số thực từ đĩa & kiểm tra 3 HTTP server (Runner + Twin Web A & B)', async () => {
  const metrics = getRealCodeMetrics();
  assert.equal(metrics.withoutPattern.fileCount, 1);
  assert.ok(metrics.withPattern.fileCount >= 7);

  const sMain = createAppServer();
  const sA = createSingleWebServer('naive');
  const sB = createSingleWebServer('broadleaf');

  await Promise.all([
    new Promise((r) => sMain.listen(0, '127.0.0.1', r)),
    new Promise((r) => sA.listen(0, '127.0.0.1', r)),
    new Promise((r) => sB.listen(0, '127.0.0.1', r)),
  ]);

  try {
    const uMain = `http://127.0.0.1:${sMain.address().port}`;
    const uA = `http://127.0.0.1:${sA.address().port}`;
    const uB = `http://127.0.0.1:${sB.address().port}`;

    const [hA, hB, hMain] = await Promise.all([fetch(uA), fetch(uB), fetch(uMain)]);
    assert.equal(hA.status, 200);
    assert.equal(hB.status, 200);
    assert.equal(hMain.status, 200);

    const htmlA = await hA.text();
    const htmlB = await hB.text();
    assert.match(htmlA, /broadleaf/);
    assert.match(htmlB, /broadleaf/);

    // Verify Vercel serverless entrypoint /naive and /broadleaf routes
    const [vA, vB, vApi] = await Promise.all([
      fetch(`${uMain}/naive/`),
      fetch(`${uMain}/broadleaf/`),
      fetch(`${uMain}/broadleaf/api/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shippingStrategy: 'flat_15k' }),
      }),
    ]);
    assert.equal(vA.status, 200);
    assert.equal(vB.status, 200);
    assert.equal(vApi.status, 200);
    const vApiJson = await vApi.json();
    assert.equal(vApiJson.env.order.shippingFee, 1.5);
    assert.equal(typeof vercelHandler, 'function');
  } finally {
    await Promise.all([
      new Promise((r) => sMain.close(r)),
      new Promise((r) => sA.close(r)),
      new Promise((r) => sB.close(r)),
    ]);
  }
});
