import { PATTERN_DIAGRAMS } from './diagrams.js';

const TEST_ORDER = ['strategy', 'proxy', 'rollback', 'template', 'visitor', 'builder_proto'];

const TESTS = {
  strategy: {
    title: 'UML & Luồng xử lý: Strategy + Spring IoC (Test 1)',
    badge: 'TEST 1 / 6 · STRATEGY + SPRING IoC',
    scenario: 'Tình huống: Sếp yêu cầu thêm gói giao hàng mới "Flat $1.50" bằng file cấu hình (broadleaf-beans.json) + file plugin rời, KHÔNG được sửa code lõi đang chạy ổn định.',
    speak: 'Lời gợi ý khi chiếu: "Thầy nhìn lên sơ đồ UML: ShippingStrategyActivity là file lõi khóa cứng chỉ gọi qua Interface. Gói Flat150ConfigStrategy nằm ở file mới trong plugins/, được config nạp vào nên chạy ngay với 0 dòng lõi sửa!"',
    message: {
      source: 'broadleaf-runner',
      action: 'runStoreTest',
      options: {
        shippingStrategy: 'flat_15k',
        enableGiftModule: false,
        enableLoyaltyModule: false,
        enableFlashSalePlugin: false,
        stopAfterGift: false,
        simulateFailureAt: 'none',
        locale: 'en-US',
        asyncEvents: false,
        mailServerDelayMs: 0,
      },
    },
    summarize(mode, r) {
      if (mode === 'naive') {
        return {
          pillClass: 'v-bad',
          pillText: '❌ THẤT BẠI (BẮT BUỘC SỬA LÕI)',
          headline: 'Sập ngay lập tức: Không hỗ trợ gói ship mới!',
          flow: [
            ['ValidateCart', 'ok'],
            ['Chuỗi if/else cứng (3 nhánh)', 'bad'],
            ['Throw Error: Không hỗ trợ flat_15k', 'bad'],
          ],
          detail: '<b>Lý do:</b> File <code>NaiveMonolithBackend.js</code> phải mở ra viết thêm nhánh <code>else if</code> trực tiếp.',
        };
      }
      return {
        pillClass: 'v-good',
        pillText: '✅ CHẠY NGAY (0 DÒNG LÕI SỬA)',
        headline: `Thành công! Phí ship $${r.env.order.shippingFee.toFixed(2)} · Tổng $${r.env.order.total.toFixed(2)}`,
        flow: [
          ['broadleaf-beans.json', 'ok'],
          ['IoC tiêm Flat150ConfigStrategy (plugins/)', 'ok'],
          ['ShippingActivity (0 sửa) → SUBMITTED', 'ok'],
        ],
        detail: '<b>Kiểm chứng:</b> File <code>BroadleafCheckoutEngine.js</code> không hề chứa chữ <code>flat_15k</code> hay <code>Flat150ConfigStrategy</code> nào!',
      };
    },
  },

  proxy: {
    title: 'UML & Luồng xử lý: Dynamic Proxy + Chain of Responsibility (Test 2)',
    badge: 'TEST 2 / 6 · DYNAMIC PROXY + CHAIN OF RESPONSIBILITY',
    scenario: 'Tình huống: Đội Marketing gắn thêm plugin mã giảm giá "1STBUY (-20%)" từ thư mục plugins/ (priority 50) + Quà VIP (-$5, priority 100) kèm cờ HANDLED_STOP chặn Tích điểm (priority 200).',
    speak: 'Lời gợi ý khi chiếu: "Bên Web A không có Proxy trung gian nên bỏ quên luôn mã 1STBUY (-$8.39). Bên Web B, $Proxy tự quét handler theo priority 50 → 100 rồi dừng ở HANDLED_STOP."',
    message: {
      source: 'broadleaf-runner',
      action: 'runStoreTest',
      options: {
        shippingStrategy: 'standard',
        enableGiftModule: true,
        enableLoyaltyModule: true,
        enableFlashSalePlugin: true,
        stopAfterGift: true,
        simulateFailureAt: 'none',
        locale: 'en-US',
        asyncEvents: false,
        mailServerDelayMs: 0,
      },
    },
    summarize(mode, r) {
      if (mode === 'naive') {
        return {
          pillClass: 'v-warn',
          pillText: '⚠️ BỎ SÓT PLUGIN NGOÀI',
          headline: `Giảm thiếu! Chỉ giảm $${r.env.order.discountAmount.toFixed(2)} (Mất mã -20%)`,
          flow: [
            ['Plugin 1STBUY (-20%)', 'bad'],
            ['if (Gift): -$5.00', 'ok'],
            ['if (stop) → Bỏ Loyalty', 'warn'],
          ],
          detail: '<b>Hậu quả:</b> Chưa sửa code lõi thêm <code>if</code> nên plugin ngoài bị bỏ qua hoàn toàn.',
        };
      }
      return {
        pillClass: 'v-good',
        pillText: '✅ TỰ NHẬN PLUGIN QUA $PROXY',
        headline: `Giảm đủ $${r.env.order.discountAmount.toFixed(2)} ($8.39 + $5.00) · Điểm=${r.env.order.loyaltyPointsEarned}`,
        flow: [
          ['$Proxy.invoke()', 'proxy'],
          ['1STBUY (p=50): -$8.39', 'ok'],
          ['Gift (p=100): -$5.00 [STOP]', 'warn'],
          ['Loyalty (p=200) [Dừng trước]', 'ok'],
        ],
        detail: '<b>Ưu điểm + Đánh đổi:</b> Cắm plugin ngoài không đụng lõi; đánh đổi là chi phí đi qua lớp <code>$Proxy</code> (~ms).',
      };
    },
  },

  rollback: {
    title: 'UML & Luồng xử lý: Chain of Responsibility + Command Rollback (Test 3)',
    badge: 'TEST 3 / 6 · CHAIN + COMMAND ROLLBACK (ĐẮT GIÁ NHẤT)',
    scenario: 'Tình huống: Khách có $100 trong ví. Hệ thống ĐÃ trừ ví ($39.93) và ĐÃ chốt Thuế, nhưng sang bước tiếp theo thì Kho báo hết áo Habanero!',
    speak: 'Lời gợi ý khi chiếu: "Nhìn sơ đồ mũi tên quay ngược LIFO: Web A làm ví tụt còn $60.07 và Thuế vẫn COMMITTED; Web B tự động chạy ngược CommitTaxRollback → ConfirmPaymentRollback trả đủ $100.00!"',
    message: {
      source: 'broadleaf-runner',
      action: 'runStoreTest',
      options: {
        shippingStrategy: 'vip_banded',
        enableGiftModule: true,
        enableLoyaltyModule: false,
        enableFlashSalePlugin: false,
        stopAfterGift: false,
        simulateFailureAt: 'inventory',
        locale: 'en-US',
        asyncEvents: false,
        mailServerDelayMs: 0,
      },
    },
    summarize(mode, r) {
      if (mode === 'naive') {
        return {
          pillClass: 'v-bad',
          pillText: '❌ MẤT TIỀN KHÁCH · LỆCH THUẾ',
          headline: `Ví tụt còn $${r.env.externalState.customerWalletBalance.toFixed(2)} · Thuế: ${r.env.externalState.taxStatus}`,
          flow: [
            ['Thu tiền -$39.93', 'ok'],
            ['Chốt Thuế', 'ok'],
            ['Trừ kho ❌ LỖI', 'bad'],
            ['KHÔNG CÓ HOÀN TÁC!', 'bad'],
          ],
          detail: '<b>Hậu quả:</b> Đơn thất bại nhưng tiền vẫn <code>CAPTURED</code> và thuế vẫn <code>COMMITTED</code>.',
        };
      }
      return {
        pillClass: 'v-good',
        pillText: '✅ HOÀN TÁC NGƯỢC LIFO SẠCH',
        headline: `Ví trả đủ $${r.env.externalState.customerWalletBalance.toFixed(2)} · Thuế: REVERTED`,
        flow: [
          ['Payment', 'ok'],
          ['Tax', 'ok'],
          ['Kho ❌', 'bad'],
          ['↺ Rollback Tax', 'rb'],
          ['↺ Rollback Ví $100', 'rb'],
        ],
        detail: '<b>Ưu điểm:</b> <code>ActivityStateManager</code> hoàn tác ngược ngăn xếp (LIFO) về nguyên trạng sạch.',
      };
    },
  },

  template: {
    title: 'UML & Luồng xử lý: Template Method (final) + Observer (Test 4)',
    badge: 'TEST 4 / 6 · TEMPLATE METHOD + OBSERVER',
    scenario: 'Tình huống: Khách Việt Nam (vi-VN / VND) đặt hàng đúng lúc Mail Server chậm 350ms. Kiểm tra rò rỉ ngữ cảnh & hiệu ứng sync của Observer.',
    speak: 'Lời gợi ý khi chiếu: "Web A quên khôi phục nên toàn web bị kẹt sang vi-VN. Web B dùng final + finally trả về sạch en-US, đồng thời lộ rõ 350ms sync block do thiếu TaskExecutor như Broadleaf CE thật."',
    message: {
      source: 'broadleaf-runner',
      action: 'runStoreTest',
      options: {
        shippingStrategy: 'standard',
        enableGiftModule: false,
        enableLoyaltyModule: true,
        enableFlashSalePlugin: false,
        stopAfterGift: false,
        simulateFailureAt: 'none',
        locale: 'vi-VN',
        asyncEvents: false,
        mailServerDelayMs: 350,
      },
    },
    summarize(mode, r) {
      if (mode === 'naive') {
        return {
          pillClass: 'v-warn',
          pillText: '⚠️ RÒ RỈ NGỮ CẢNH + TREO 350ms',
          headline: `Ngữ cảnh luồng bị kẹt ở ${r.env.requestContext.locale} / ${r.env.requestContext.currency}!`,
          flow: [
            ['Đổi sang vi-VN', 'ok'],
            ['Mail chậm 350ms', 'warn'],
            ['Quên khôi phục en-US!', 'bad'],
          ],
          detail: '<b>Hậu quả:</b> Khách hàng Mỹ kế tiếp bị hiển thị nhầm sang <code>vi-VN / VND</code>.',
        };
      }
      return {
        pillClass: 'v-good',
        pillText: '✅ SẠCH NGỮ CẢNH (LỘ SYNC 350ms)',
        headline: `Mail gửi vi-VN · Giao diện về sạch ${r.env.requestContext.locale} (${r.durationMs}ms)`,
        flow: [
          ['final onApplicationEvent()', 'ok'],
          ['Mail (350ms Sync)', 'warn'],
          ['finally: Khôi phục en-US', 'ok'],
        ],
        detail: '<b>2 trong 1:</b> Khẳng định <code>Template Method</code> bảo vệ ngữ cảnh + kiểm chứng lỗi thiếu <code>TaskExecutor</code>.',
      };
    },
  },

  visitor: {
    title: 'UML & Luồng xử lý: Visitor (Double Dispatch · Test 5)',
    badge: 'TEST 5 / 6 · VISITOR (TRANG QUẢN TRỊ ADMIN)',
    scenario: 'Tình huống: Broadleaf Admin thêm loại trường liên kết mới (AdornedTargetCollectionMetadata cho sản phẩm bán chéo) và yêu cầu sinh truy vấn.',
    speak: 'Lời gợi ý khi chiếu: "Trên sơ đồ UML Double Dispatch: Web A dùng chuỗi if/else nên rơi vào nhánh else sai kiểu (UNKNOWN); Web B dùng md.accept(visitor) tự gọi đúng visitAdornedTargetCollection()."',
    message: {
      source: 'broadleaf-runner',
      action: 'runVisitorTest',
      metadataKind: 'adorned',
    },
    summarize(mode, r) {
      if (mode === 'naive') {
        return {
          pillClass: 'v-bad',
          pillText: '❌ RƠI VÀO NHÁNH SAI KIỂU',
          headline: `Trả sai thành: ${r.requestType}`,
          flow: [
            ['if (basic)', 'ok'],
            ['else if (collection)', 'ok'],
            ['else → UNKNOWN SAI KIỂU!', 'bad'],
          ],
          detail: '<b>Lý do:</b> Chuỗi <code>if/else instanceof</code> rải rác rất dễ sót loại metadata mới.',
        };
      }
      return {
        pillClass: 'v-good',
        pillText: '✅ DOUBLE DISPATCH CHUẨN XÁC',
        headline: `Trả chuẩn: Type = ${r.requestType} (${r.instanceofCount} instanceof)`,
        flow: [
          ['AdornedMetadata.accept(v)', 'proxy'],
          ['v.visitAdornedTargetCollection()', 'ok'],
          ['Type=ADORNED', 'ok'],
        ],
        detail: '<b>Ưu điểm:</b> Tách thao tác xử lý ra khỏi lớp DTO; không cần chuỗi <code>instanceof</code>.',
      };
    },
  },

  builder_proto: {
    title: 'UML & Luồng xử lý: Builder + Prototype (Test 6)',
    badge: 'TEST 6 / 6 · BUILDER + PROTOTYPE (TRANG QUẢN TRỊ ADMIN)',
    scenario: 'Tình huống: (1) Tạo rule mới; (2) Hai nhân viên Admin chạy 2 bộ lọc cùng lúc: A lọc Giá > $15 (đúng phải ra 2 SP), B lọc tên "Habanero" (1 SP).',
    speak: 'Lời gợi ý khi chiếu: "Nhìn sơ đồ vùng nhớ: Web A dùng chung 1 SHARED_FILTER không clone() nên A bị B đè mất còn 1 SP! Web B dùng Builder tránh đảo tham số và clone() tách thành 2 bản sao độc lập."',
    message: {
      source: 'broadleaf-runner',
      action: 'runBuilderPrototypeTest',
      params: {
        simulatePositionalMistake: true,
        omitOperatorsInBuilder: false,
        queryAValue: 15,
        queryBValue: 'Habanero',
      },
    },
    summarize(mode, r) {
      if (mode === 'naive') {
        return {
          pillClass: 'v-bad',
          pillText: '❌ ĐẢO THAM SỐ & NHIỄU LỌC',
          headline: `Truy vấn A (>$15) bị nhiễu còn ${r.queryA.count} SP (đúng phải 2 SP)!`,
          flow: [
            ['new Field(4 Strings) ❌ Đảo tên', 'bad'],
            ['Shared Filter (không clone)', 'bad'],
            ['A bị B đè → Sai kết quả!', 'bad'],
          ],
          detail: '<b>Hậu quả:</b> Đảo nhầm <code>vipTier</code> vào <code>label</code>; dùng chung filter làm sai kết quả của A.',
        };
      }
      return {
        pillClass: 'v-good',
        pillText: '✅ RÕ TÊN & CÔ LẬP CLONE()',
        headline: `Truy vấn A đủ ${r.queryA.count} SP · Truy vấn B đủ ${r.queryB.count} SP (Độc lập)`,
        flow: [
          ['Builder.label().name().build()', 'ok'],
          ['clone() → Bản A (2 SP)', 'ok'],
          ['clone() → Bản B (1 SP)', 'ok'],
        ],
        detail: '<b>Ưu điểm:</b> Đặt tên tham số tường minh và <code>clone()</code> độc lập từng truy vấn.',
      };
    },
  },
};

let currentIndex = 0;
let sourceCache = null;

function renderFlowHtml(nodes) {
  return nodes
    .map(([label, kind], idx) => {
      const cls =
        kind === 'bad' ? 'node-bad' : kind === 'warn' ? 'node-warn' : kind === 'proxy' ? 'node-proxy' : kind === 'rb' ? 'node-rb' : 'node-ok';
      const arrow = idx < nodes.length - 1 ? `<span class="arrow ${kind === 'rb' ? 'arrow-rb' : ''}">→</span>` : '';
      return `<span class="node ${cls}">${label}</span>${arrow}`;
    })
    .join('');
}

function updateVerdictPanel(sidePrefix, summary) {
  const pill = document.getElementById(`vBadge${sidePrefix}`);
  pill.className = `v-pill ${summary.pillClass}`;
  pill.textContent = summary.pillText;
  document.getElementById(`vHeadline${sidePrefix}`).textContent = summary.headline;
  document.getElementById(`vFlow${sidePrefix}`).innerHTML = renderFlowHtml(summary.flow);
  document.getElementById(`vDetail${sidePrefix}`).innerHTML = summary.detail;
}

function renderDiagramSection(testKey) {
  const diag = PATTERN_DIAGRAMS[testKey];
  const spec = TESTS[testKey];
  if (!diag || !spec) return;
  document.getElementById('umlTitle').textContent = spec.title;
  document.getElementById('whyBox').innerHTML = diag.whyNoCoreEdit;
  document.getElementById('umlLeftBox').innerHTML = diag.leftSvg;
  document.getElementById('umlRightBox').innerHTML = diag.rightSvg;
}

function dispatchTestToTwinFrames(testKey, shouldScrollFrames = true) {
  const idx = TEST_ORDER.indexOf(testKey);
  if (idx !== -1) currentIndex = idx;
  const spec = TESTS[testKey];
  if (!spec) return;

  document.querySelectorAll('.test-btn').forEach((b) => b.classList.toggle('active', b.dataset.test === testKey));
  document.getElementById('storyBadge').textContent = spec.badge;
  document.getElementById('storyScenario').textContent = spec.scenario;
  document.getElementById('storySpeak').textContent = spec.speak;
  renderDiagramSection(testKey);

  const fa = document.getElementById('frameA');
  const fb = document.getElementById('frameB');
  const payload = { ...spec.message, autoScroll: shouldScrollFrames };
  if (fa.contentWindow) fa.contentWindow.postMessage(payload, '*');
  if (fb.contentWindow) fb.contentWindow.postMessage(payload, '*');
}

function scrollFramesToHero() {
  const fa = document.getElementById('frameA');
  const fb = document.getElementById('frameB');
  if (fa.contentWindow) fa.contentWindow.scrollTo({ top: 0, behavior: 'smooth' });
  if (fb.contentWindow) fb.contentWindow.scrollTo({ top: 0, behavior: 'smooth' });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

window.addEventListener('message', (ev) => {
  const msg = ev.data;
  if (!msg || msg.source !== 'broadleaf-shop') return;
  const spec = TESTS[TEST_ORDER[currentIndex]];
  if (!spec) return;
  const side = msg.mode === 'naive' ? 'A' : 'B';
  const summary = spec.summarize(msg.mode, msg.result);
  updateVerdictPanel(side, summary);
});

async function loadMetrics() {
  const res = await fetch('/api/metrics');
  const { withoutPattern: w, withPattern: p } = await res.json();
  const rows = [
    ['Số tệp mã nguồn (.js)', `${w.fileCount} tệp`, `${p.fileCount} tệp`, 'Có Pattern chia tách ranh giới lõi & thư mục plugins/ rời nhau.'],
    ['Tổng dòng code thực tế (non-empty LOC)', `${w.codeLines} dòng`, `${p.codeLines} dòng`, 'Cái giá đánh đổi: hạ tầng Pattern tăng số dòng mã ban đầu.'],
    ['Số nhánh rẽ (if / else if / switch)', `${w.branchCount} nhánh`, `${p.branchCount} nhánh`, `Web A dồn ${w.branchCount} nhánh vào 1 tệp đơn khối; Web B loại bỏ nhánh if/else chọn Strategy/Plugin.`],
    ['Test 1 (Strategy): Gắn gói Ship mới ($1.50)', 'Lỗi (phải mở mã lõi sửa if/else)', 'Thành công (0 dòng mã lõi sửa)', 'Chứng minh Open/Closed Principle — gói mới nằm ở plugins/Flat150ConfigStrategy.js.'],
    ['Test 2 (Proxy): Gắn Plugin ngoài 1STBUY (-20%)', 'Bị bỏ qua do thiếu nhánh if', 'Tự động gọi qua $Proxy theo priority', 'Chứng minh mở rộng không đụng lõi (+ phí Proxy ms).'],
    ['Test 3 (Rollback): Lỗi trừ kho sau thu tiền', 'Treo ví $60.07 (CAPTURED) & COMMITTED', 'Hoàn tác LIFO trả ví $100 & REVERTED', 'Chứng minh giá trị bảo toàn giao dịch của RollbackHandler.'],
    ['Test 4 (Template + Observer): Locale & Async', 'Rò rỉ ngữ cảnh vi-VN ra toàn web', 'finally khôi phục en-US; lộ sync block 350ms', 'Khớp cả ưu điểm Template Method lẫn lỗi thiếu TaskExecutor trong CE!'],
    ['Test 5–6 (Visitor, Builder, Prototype)', 'Sai nhánh else; đảo tham số; nhiễu lọc (1 SP)', 'Double Dispatch chuẩn; clone() tách biệt (2 SP)', 'Chứng minh giá trị tầng Admin & lỗ hổng build() thiếu validate.'],
  ];
  document.getElementById('metricsBody').innerHTML = rows
    .map(([k, v1, v2, note]) => `<tr><td><b>${k}</b></td><td>${v1}</td><td>${v2}</td><td>${note}</td></tr>`)
    .join('');
}

async function loadSources() {
  if (sourceCache) return;
  const res = await fetch('/api/sources');
  sourceCache = await res.json();
  const leftSel = document.getElementById('leftFileSelect');
  const rightSel = document.getElementById('rightFileSelect');
  const leftCode = document.getElementById('leftCodeView');
  const rightCode = document.getElementById('rightCodeView');

  leftSel.innerHTML = sourceCache.withoutPattern.map((f, idx) => `<option value="${idx}">${f.path} (${f.codeLines} dòng)</option>`).join('');
  rightSel.innerHTML = sourceCache.withPattern.map((f, idx) => `<option value="${idx}">${f.path} (${f.codeLines} dòng)</option>`).join('');

  const updateLeft = () => { leftCode.textContent = sourceCache.withoutPattern[Number(leftSel.value)]?.content || ''; };
  const updateRight = () => { rightCode.textContent = sourceCache.withPattern[Number(rightSel.value)]?.content || ''; };
  leftSel.addEventListener('change', updateLeft);
  rightSel.addEventListener('change', updateRight);
  updateLeft();
  updateRight();
}

document.querySelectorAll('.test-btn').forEach((btn) => {
  btn.addEventListener('click', () => dispatchTestToTwinFrames(btn.dataset.test, true));
});
document.getElementById('rerunBtn').addEventListener('click', () => dispatchTestToTwinFrames(TEST_ORDER[currentIndex], true));
document.getElementById('prevBtn').addEventListener('click', () => {
  currentIndex = (currentIndex - 1 + TEST_ORDER.length) % TEST_ORDER.length;
  dispatchTestToTwinFrames(TEST_ORDER[currentIndex], true);
});
document.getElementById('nextBtn').addEventListener('click', () => {
  currentIndex = (currentIndex + 1) % TEST_ORDER.length;
  dispatchTestToTwinFrames(TEST_ORDER[currentIndex], true);
});
document.getElementById('scrollHeroBtn').addEventListener('click', scrollFramesToHero);

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(btn.dataset.tab).classList.add('active');
    if (btn.dataset.tab === 'codeTab') loadSources();
  });
});

// On initial page load: run Test 1 quietly WITHOUT scrolling the 2 top iframes away from the Hero!
let loadedFrames = 0;
const onFrameReady = () => {
  loadedFrames += 1;
  if (loadedFrames >= 2) {
    setTimeout(() => dispatchTestToTwinFrames('strategy', false), 200);
  }
};
document.getElementById('frameA').addEventListener('load', onFrameReady);
document.getElementById('frameB').addEventListener('load', onFrameReady);

loadMetrics();
