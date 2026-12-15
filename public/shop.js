const fmtUsd = (n) => `$${Number(n || 0).toFixed(2)}`;

const cartQuantities = {
  'HS-HHS-01': 1,
  'HS-GG-02': 1,
  'SH-HAB-03': 1,
  'BDL-GIFT-04': 0,
};
let catalogProducts = [];

function apiUrl(p) {
  const base = window.location.pathname.startsWith('/naive')
    ? '/naive'
    : window.location.pathname.startsWith('/broadleaf')
      ? '/broadleaf'
      : '';
  return `${base}${p}`;
}

function getCartItemsPayload() {
  return catalogProducts
    .filter((p) => (cartQuantities[p.sku] || 0) > 0)
    .map((p) => ({
      sku: p.sku,
      name: p.name,
      unitPrice: p.price,
      qty: cartQuantities[p.sku],
    }));
}

function renderCatalog() {
  const list = document.getElementById('catalogList');
  list.innerHTML = catalogProducts
    .map(
      (p) => `
      <div class="hc-row">
        <div class="hc-left">
          <div class="hc-thumb" style="background:${p.color}">${p.shortCode}</div>
          <div>
            <div class="hc-name">${p.name}</div>
            <div class="hc-sku">${p.sku} · Stock: ${p.stock}</div>
          </div>
        </div>
        <div class="hc-right">
          <span class="hc-price">${fmtUsd(p.price)}</span>
          <input type="number" min="0" max="5" value="${cartQuantities[p.sku] || 0}"
                 data-sku="${p.sku}" class="qty-inp" />
        </div>
      </div>`
    )
    .join('');

  list.querySelectorAll('.qty-inp').forEach((inp) => {
    inp.addEventListener('change', () => {
      cartQuantities[inp.dataset.sku] = Math.max(0, Number(inp.value) || 0);
      updateSubtotal();
    });
  });
  updateSubtotal();
}

function updateSubtotal() {
  const sum = getCartItemsPayload().reduce((s, i) => s + i.unitPrice * i.qty, 0);
  document.getElementById('subtotalDisplay').textContent = fmtUsd(sum);
}

async function placeOrder(overrideOptions = null) {
  const opts = overrideOptions || {
    shippingStrategy: document.getElementById('shippingSelect').value,
    enableGiftModule: document.getElementById('chkGift').checked,
    enableLoyaltyModule: document.getElementById('chkLoyalty').checked,
    enableFlashSalePlugin: document.getElementById('chkFlashSale').checked,
    stopAfterGift: document.getElementById('chkStopGift').checked,
    simulateFailureAt: document.getElementById('failSelect').value,
    locale: document.getElementById('localeSelect').value,
    asyncEvents: document.getElementById('chkAsync').checked,
    mailServerDelayMs: document.getElementById('chkSlowMail').checked ? 350 : 0,
    cartItems: getCartItemsPayload(),
  };

  if (overrideOptions) {
    document.getElementById('shippingSelect').value = opts.shippingStrategy;
    document.getElementById('chkGift').checked = Boolean(opts.enableGiftModule);
    document.getElementById('chkLoyalty').checked = Boolean(opts.enableLoyaltyModule);
    document.getElementById('chkFlashSale').checked = Boolean(opts.enableFlashSalePlugin);
    document.getElementById('chkStopGift').checked = Boolean(opts.stopAfterGift);
    document.getElementById('failSelect').value = opts.simulateFailureAt || 'none';
    document.getElementById('localeSelect').value = opts.locale || 'en-US';
    document.getElementById('chkAsync').checked = Boolean(opts.asyncEvents);
    document.getElementById('chkSlowMail').checked = Boolean(opts.mailServerDelayMs > 0);
  }

  const res = await fetch(apiUrl('/api/checkout'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(opts),
  });
  const data = await res.json();
  renderCheckoutResult(data);
  if (window.parent !== window) {
    window.parent.postMessage({
      source: 'broadleaf-shop',
      mode: document.body.dataset.mode,
      action: 'checkoutResult',
      result: data,
    }, '*');
  }
  return data;
}

function renderCheckoutResult(data) {
  const pill = document.getElementById('orderStatusPill');
  const alert = document.getElementById('orderAlert');
  const ctxChip = document.getElementById('contextChip');
  const { env, dataIntegrityStatus, dirtyReasons = [], rollbackExecuted = [], ignoredPlugin } = data;

  ctxChip.textContent = `Context: ${env.requestContext.locale} / ${env.requestContext.currency}`;
  ctxChip.classList.toggle('ctx-leaked', dataIntegrityStatus === 'CONTEXT_LEAKED');

  document.getElementById('walletVal').textContent = fmtUsd(env.externalState.customerWalletBalance);
  document.getElementById('payVal').textContent =
    env.externalState.paymentStatus === 'VOIDED_BY_ROLLBACK' ? 'VOIDED (Rollback)' : env.externalState.paymentStatus;
  document.getElementById('taxVal').textContent =
    env.externalState.taxStatus === 'REVERTED_BY_ROLLBACK' ? 'REVERTED (Rollback)' : env.externalState.taxStatus;
  document.getElementById('timeVal').textContent = `${data.durationMs} ms`;

  alert.className = 'order-alert hidden';
  if (dataIntegrityStatus === 'DIRTY_STATE_LEAK') {
    pill.className = 'status-badge st-bad';
    pill.textContent = 'LỖI — TREO TIỀN & THUẾ';
    alert.className = 'order-alert al-bad';
    alert.innerHTML = `<strong>Dữ liệu bị rò rỉ (Không Rollback):</strong><ul>${dirtyReasons.map((x) => `<li>${x}</li>`).join('')}</ul>`;
  } else if (dataIntegrityStatus === 'ROLLED_BACK_CLEAN') {
    pill.className = 'status-badge st-teal';
    pill.textContent = 'LỖI ĐÃ ROLLBACK LIFO';
    alert.className = 'order-alert al-teal';
    alert.innerHTML = `<strong>Hoàn tác sạch LIFO:</strong><ul>${rollbackExecuted.map((x) => `<li>${x}</li>`).join('')}</ul>`;
  } else if (dataIntegrityStatus === 'CONTEXT_LEAKED') {
    pill.className = 'status-badge st-warn';
    pill.textContent = 'RÒ RỈ NGỮ CẢNH';
    alert.className = 'order-alert al-warn';
    alert.textContent = `Thiếu finally: Ngữ cảnh toàn web bị kẹt sang ${env.requestContext.locale} / ${env.requestContext.currency}!`;
  } else if (!data.success) {
    pill.className = 'status-badge st-bad';
    pill.textContent = 'THẤT BẠI (CHƯA SỬA CODE)';
    alert.className = 'order-alert al-bad';
    alert.textContent = data.error;
  } else if (ignoredPlugin) {
    pill.className = 'status-badge st-warn';
    pill.textContent = 'THÀNH CÔNG (BỎ SÓT PLUGIN)';
    alert.className = 'order-alert al-warn';
    alert.textContent = ignoredPlugin;
  } else {
    pill.className = 'status-badge st-ok';
    pill.textContent = 'THÀNH CÔNG SẠCH';
  }

  document.getElementById('orderBreakdown').innerHTML = `
    Ship: <b>${fmtUsd(env.order.shippingFee)}</b> ·
    Discount: <b>${fmtUsd(env.order.discountAmount)}</b> ·
    Tax: <b>${fmtUsd(env.order.taxAmount)}</b> ·
    Total: <b>${fmtUsd(env.order.total)}</b> ·
    Points: <b>${env.order.loyaltyPointsEarned}</b><br/>
    1STBUY: <b>${env.order.flashSaleNote || 'No'}</b> · Gift: <b>${env.order.giftNote || 'No'}</b>
  `;

  document.getElementById('shopTrace').innerHTML = data.trace
    .map(
      (t) => `<li class="tr-item tr-${t.status}"><b>${t.step}</b> <span style="float:right;color:#6b7280">${t.source}</span><div>${t.detail}</div></li>`
    )
    .join('');
}

async function runMetadataQuery(kindOverride = null) {
  const kind = kindOverride || document.getElementById('metadataSelect').value;
  if (kindOverride) document.getElementById('metadataSelect').value = kind;
  const res = await fetch(apiUrl('/api/admin/metadata'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ metadataKind: kind }),
  });
  const d = await res.json();
  const box = document.getElementById('metaResult');
  box.className = `admin-result ${d.error ? 'admin-bad' : 'admin-ok'}`;
  box.innerHTML = `
    <div><b>Type:</b> ${d.requestType} · <b>instanceof:</b> ${d.instanceofCount}</div>
    <div><b>Ceiling:</b> ${d.ceilingEntityClassname}</div>
    <div><b>Dispatch:</b> ${d.dispatchMechanism}</div>
  `;
  if (window.parent !== window) {
    window.parent.postMessage({
      source: 'broadleaf-shop',
      mode: document.body.dataset.mode,
      action: 'visitorResult',
      result: d,
    }, '*');
  }
}

async function runAdminRuleFilter(overrideParams = null) {
  const params = overrideParams || {
    simulatePositionalMistake: document.getElementById('chkPosMistake').checked,
    omitOperatorsInBuilder: document.getElementById('chkOmitOp').checked,
    queryAValue: Number(document.getElementById('filterAInput').value) || 15,
    queryBValue: document.getElementById('filterBInput').value || 'Habanero',
  };
  if (overrideParams) {
    document.getElementById('chkPosMistake').checked = Boolean(params.simulatePositionalMistake);
    document.getElementById('chkOmitOp').checked = Boolean(params.omitOperatorsInBuilder);
  }
  const res = await fetch(apiUrl('/api/admin/rule-filter'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const d = await res.json();
  const box = document.getElementById('adminFilterResult');
  const bad = d.filterIsolation !== 'ISOLATED_CLONES' || Boolean(d.builderMissingWarning);
  box.className = `admin-result ${bad ? 'admin-bad' : 'admin-ok'}`;
  box.innerHTML = `
    <div><b>FieldData:</b> label=<code>${d.builderResult.fieldLabel}</code>, name=<code>${d.builderResult.fieldName}</code>, operators=<code>${d.builderResult.operators}</code></div>
    ${d.builderMissingWarning ? `<div style="color:#991b1b;margin-top:3px;"><b>Cảnh báo:</b> ${d.builderMissingWarning}</div>` : ''}
    <hr style="border:none;border-top:1px dashed #cbd5e1;margin:5px 0;" />
    <div><b>Isolation:</b> ${d.filterIsolation}</div>
    <div><b>Query A (Price &gt; $${params.queryAValue}):</b> <b>${d.queryA.count}</b> items (${d.queryA.items.join(', ')}) ${d.queryA.contaminatedByB ? '— <b>BỊ NHIỄU TỪ B!</b>' : ''}</div>
    <div><b>Query B (Name ~ "${params.queryBValue}"):</b> <b>${d.queryB.count}</b> items (${d.queryB.items.join(', ')})</div>
  `;
  if (window.parent !== window) {
    window.parent.postMessage({
      source: 'broadleaf-shop',
      mode: document.body.dataset.mode,
      action: 'builderProtoResult',
      result: d,
    }, '*');
  }
}

document.getElementById('placeOrderBtn').addEventListener('click', () => placeOrder());
document.getElementById('runMetaBtn').addEventListener('click', () => runMetadataQuery());
document.getElementById('runAdminFilterBtn').addEventListener('click', () => runAdminRuleFilter());

window.addEventListener('message', async (ev) => {
  const msg = ev.data;
  if (!msg || msg.source !== 'broadleaf-runner') return;
  const doScroll = msg.autoScroll !== false;
  if (msg.action === 'runStoreTest') {
    await placeOrder(msg.options);
    if (doScroll) {
      const box = document.querySelector('#checkoutSec .live-status-box');
      if (box) box.scrollIntoView({ behavior: 'instant', block: 'center' });
    }
  } else if (msg.action === 'runVisitorTest') {
    await runMetadataQuery(msg.metadataKind);
    if (doScroll) {
      const box = document.getElementById('metaResult');
      if (box) box.scrollIntoView({ behavior: 'instant', block: 'center' });
    }
  } else if (msg.action === 'runBuilderPrototypeTest') {
    await runAdminRuleFilter(msg.params);
    if (doScroll) {
      const box = document.getElementById('adminFilterResult');
      if (box) box.scrollIntoView({ behavior: 'instant', block: 'center' });
    }
  }
});

fetch(apiUrl('/api/catalog'))
  .then((r) => r.json())
  .then((d) => {
    catalogProducts = d.products || [];
    renderCatalog();
  });
