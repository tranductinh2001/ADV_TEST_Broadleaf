import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { CATALOG_PRODUCTS, createInitialEnvironment } from '../../../common/models.js';
import { AbstractExtensionHandler, ExtensionManager, ExtensionResultStatusType } from '../../common/ExtensionManager.js';
import {
  BroadleafApplicationEventMulticaster,
  NotificationOrderSubmittedEventListener,
  OrderSubmittedEvent,
} from '../../common/EventBus.js';
import { BaseActivity, ProcessContext, SequenceProcessor } from '../workflow/SequenceProcessor.js';
import {
  BandedVipShippingStrategy,
  NullShippingStrategy,
  SimpleSpringContainer,
  StandardShippingStrategy,
} from '../strategy/ShippingStrategy.js';
import { buildPersistenceRequestWithVisitor } from '../../admin/MetadataVisitor.js';
import { runPatternRuleAndFilterTest } from '../../admin/RuleBuilderAndPrototype.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BEANS_CONFIG_PATH = path.resolve(__dirname, '../../config/broadleaf-beans.json');

const CORE_STRATEGIES = {
  StandardShippingStrategy,
  BandedVipShippingStrategy,
  NullShippingStrategy,
};

async function loadStrategyBeanFromConfig(beanName) {
  const cfg = JSON.parse(fs.readFileSync(BEANS_CONFIG_PATH, 'utf8'));
  const entry = cfg.shippingStrategies[beanName];
  if (!entry) {
    throw new Error(`Không tìm thấy bean Strategy '${beanName}' trong broadleaf-beans.json`);
  }
  if (entry.type === 'core') {
    const Cls = CORE_STRATEGIES[entry.className];
    return new Cls();
  }
  const absModPath = path.resolve(__dirname, entry.modulePath);
  const mod = await import(pathToFileURL(absModPath).href);
  const PluginClass = mod[entry.exportName];
  return new PluginClass();
}

async function loadExternalPluginsFromConfig(enableFlashSalePlugin) {
  const cfg = JSON.parse(fs.readFileSync(BEANS_CONFIG_PATH, 'utf8'));
  const list = [];
  if (cfg.externalPlugins?.flashSale) {
    const p = cfg.externalPlugins.flashSale;
    const absModPath = path.resolve(__dirname, p.modulePath);
    const mod = await import(pathToFileURL(absModPath).href);
    const PluginClass = mod[p.exportName];
    list.push(new PluginClass(enableFlashSalePlugin));
  }
  return list;
}

// =========================================================================
// 1. ExtensionHandlers mặc định trong lõi
// =========================================================================
export class VipGiftExtensionHandler extends AbstractExtensionHandler {
  constructor(enabled = false, stopAfterGift = false) {
    super(100, enabled);
    this.stopAfterGift = stopAfterGift;
  }
  applyOrderEnhancements(order) {
    order.giftNote = 'Tặng gói Hot Sauce Sample VIP';
    order.discountAmount = Number((order.discountAmount + 5.0).toFixed(2));
    return this.stopAfterGift ? ExtensionResultStatusType.HANDLED_STOP : ExtensionResultStatusType.HANDLED_CONTINUE;
  }
}

export class LoyaltyPointsExtensionHandler extends AbstractExtensionHandler {
  constructor(enabled = false) {
    super(200, enabled);
  }
  applyOrderEnhancements(order) {
    order.loyaltyPointsEarned = Math.floor(order.subtotal);
    return ExtensionResultStatusType.HANDLED_CONTINUE;
  }
}

// =========================================================================
// 2. RollbackHandlers (Command hoàn tác LIFO)
// =========================================================================
export class ConfirmPaymentRollbackHandler {
  async rollbackState(_activity, context) {
    const { env } = context.getSeedData();
    const txId = env.externalState.paymentTxId;
    env.externalState.customerWalletBalance = Number(
      (env.externalState.customerWalletBalance + env.order.total).toFixed(2)
    );
    env.externalState.paymentStatus = 'VOIDED_BY_ROLLBACK';
    env.externalState.paymentTxId = null;
    return `Hoàn tác thanh toán ${txId}: trả lại ví $${env.order.total.toFixed(2)} → VOIDED_BY_ROLLBACK`;
  }
}

export class CommitTaxRollbackHandler {
  async rollbackState(_activity, context) {
    const { env } = context.getSeedData();
    env.externalState.taxStatus = 'REVERTED_BY_ROLLBACK';
    return 'Hoàn tác chứng từ thuế → REVERTED_BY_ROLLBACK';
  }
}

// =========================================================================
// 3. Các Activity lõi trong Checkout Workflow (KHÔNG chứa if/else cho gói mới)
// =========================================================================
class ValidateCheckoutActivity extends BaseActivity {
  constructor() {
    super(500, 'blValidateCheckoutActivity');
  }
  async execute(context) {
    const { env, trace } = context.getSeedData();
    if (!env.order.items || env.order.items.length === 0) {
      throw new Error('Giỏ hàng rỗng');
    }
    trace.push({
      step: `${this.beanName} (order=${this.order})`,
      detail: `Đơn ${env.order.id} hợp lệ (${env.order.items.length} sản phẩm).`,
      status: 'OK',
      source: 'BroadleafCheckoutEngine.js',
    });
    return context;
  }
}

class ExtensionHookActivity extends BaseActivity {
  constructor(extensionManager) {
    super(1000, 'blApplyExtensionEnhancementsActivity');
    this.extensionManager = extensionManager;
  }
  async execute(context) {
    const { env, trace } = context.getSeedData();
    const t0 = performance.now();
    const status = this.extensionManager.getProxy().applyOrderEnhancements(env.order);
    const proxyCostMs = (performance.now() - t0).toFixed(3);
    trace.push({
      step: `${this.beanName} (order=${this.order})`,
      detail: `Gọi extensionManager.getProxy().applyOrderEnhancements() → ${status} (chi phí Proxy: ${proxyCostMs} ms).`,
      status: 'PROXY',
      source: 'BroadleafCheckoutEngine.js',
    });
    return context;
  }
}

class ShippingStrategyActivity extends BaseActivity {
  constructor(shippingStrategyBean) {
    super(2000, 'blFulfillmentGroupItemActivity');
    this.shippingStrategy = shippingStrategyBean;
  }
  async execute(context) {
    const { env, trace } = context.getSeedData();
    const detail = this.shippingStrategy.applyShipping(env.order);
    const taxableBase = Math.max(0, env.order.subtotal - env.order.discountAmount);
    env.order.taxAmount = Number((taxableBase * 0.08).toFixed(2));
    env.order.total = Number((taxableBase + env.order.taxAmount + env.order.shippingFee).toFixed(2));

    trace.push({
      step: `${this.beanName} (order=${this.order})`,
      detail: `Strategy [${this.shippingStrategy.getName()}]: ${detail}`,
      status: 'STRATEGY',
      source: 'BroadleafCheckoutEngine.js',
    });
    return context;
  }
}

class ConfirmPaymentActivity extends BaseActivity {
  constructor() {
    super(3000, 'blValidateAndConfirmPaymentActivity');
    this.setRollbackHandler(new ConfirmPaymentRollbackHandler());
    this.setAutomaticallyRegisterRollbackHandler(true);
  }
  async execute(context) {
    const { env, trace } = context.getSeedData();
    env.externalState.paymentStatus = 'CAPTURED';
    env.externalState.paymentTxId = 'TX-BLC-7701';
    env.externalState.customerWalletBalance = Number(
      (env.externalState.customerWalletBalance - env.order.total).toFixed(2)
    );
    trace.push({
      step: `${this.beanName} (order=${this.order})`,
      detail: `Đã trừ ví $${env.order.total.toFixed(2)} (TX-BLC-7701) + đăng ký ConfirmPaymentRollbackHandler.`,
      status: 'OK',
      source: 'BroadleafCheckoutEngine.js',
    });
    return context;
  }
}

class CommitTaxActivity extends BaseActivity {
  constructor() {
    super(4000, 'blCommitTaxActivity');
    this.setRollbackHandler(new CommitTaxRollbackHandler());
    this.setAutomaticallyRegisterRollbackHandler(true);
  }
  async execute(context) {
    const { env, options, trace } = context.getSeedData();
    if (options.simulateFailureAt === 'tax') {
      throw new Error('Lỗi kết nối dịch vụ Thuế (TaxService timeout)!');
    }
    env.externalState.taxStatus = 'COMMITTED';
    trace.push({
      step: `${this.beanName} (order=${this.order})`,
      detail: `Đã chốt thuế $${env.order.taxAmount.toFixed(2)} + đăng ký CommitTaxRollbackHandler.`,
      status: 'OK',
      source: 'BroadleafCheckoutEngine.js',
    });
    return context;
  }
}

class DecrementInventoryActivity extends BaseActivity {
  constructor() {
    super(5000, 'blDecrementInventoryActivity');
  }
  async execute(context) {
    const { env, options, trace } = context.getSeedData();
    if (options.simulateFailureAt === 'inventory') {
      throw new Error("Lỗi trừ kho: Sản phẩm 'Hawt Like a Habanero Shirt' hết hàng đột xuất!");
    }
    for (const item of env.order.items) {
      env.externalState.inventory[item.sku] -= item.qty;
    }
    trace.push({
      step: `${this.beanName} (order=${this.order})`,
      detail: 'Đã trừ tồn kho thành công.',
      status: 'OK',
      source: 'BroadleafCheckoutEngine.js',
    });
    return context;
  }
}

class CompleteOrderActivity extends BaseActivity {
  constructor() {
    super(6000, 'blCompleteOrderActivity');
  }
  async execute(context) {
    const { env, trace } = context.getSeedData();
    env.order.status = 'SUBMITTED';
    trace.push({
      step: `${this.beanName} (order=${this.order})`,
      detail: `Chuyển trạng thái đơn ${env.order.id} → SUBMITTED.`,
      status: 'OK',
      source: 'BroadleafCheckoutEngine.js',
    });
    return context;
  }
}

class PublishOrderEventActivity extends BaseActivity {
  constructor(multicaster) {
    super(7000, 'blPublishOrderEventActivity');
    this.multicaster = multicaster;
  }
  async execute(context) {
    const { env, options, trace } = context.getSeedData();
    const threadContext = { locale: 'en-US', currency: 'USD' };
    const event = new OrderSubmittedEvent(this, {
      orderId: env.order.id,
      locale: options.locale || 'en-US',
      currency: options.locale === 'vi-VN' ? 'VND' : 'USD',
    });
    await this.multicaster.multicastEvent(event, threadContext, trace);
    env.requestContext.locale = threadContext.locale;
    env.requestContext.currency = threadContext.currency;
    return context;
  }
}

// =========================================================================
// 4. Engine tổng hợp (nạp cấu hình & plugin động từ broadleaf-beans.json)
// =========================================================================
export class BroadleafCheckoutEngine {
  async processCheckout(options = {}) {
    const {
      shippingStrategy = 'standard',
      enableGiftModule = false,
      enableLoyaltyModule = false,
      enableFlashSalePlugin = false,
      stopAfterGift = false,
      simulateFailureAt = 'none',
      locale = 'en-US',
      asyncEvents = false,
      mailServerDelayMs = 0,
      cartItems,
    } = options;

    const env = createInitialEnvironment({ locale, shippingStrategy, cartItems });
    env.requestContext.locale = 'en-US';
    env.requestContext.currency = 'USD';

    const trace = [];
    const rollbackExecuted = [];
    const startTime = performance.now();

    // 1. Nạp bean Strategy động từ file cấu hình JSON (không hardcode gói mới trong lõi)
    const container = new SimpleSpringContainer();
    const loadedStrategy = await loadStrategyBeanFromConfig(shippingStrategy);
    container.registerBean('blShippingStrategy', loadedStrategy);

    // 2. Nạp cả handler lõi lẫn plugin ngoài vào ExtensionManager ($Proxy)
    const extensionManager = new ExtensionManager('OrderServiceExtensionHandler', true);
    extensionManager.traceHook = ({ handler, priority, methodName, result }) => {
      trace.push({
        step: `$Proxy → ${handler} (priority=${priority})`,
        detail: `method.invoke(${methodName}) → ${result}`,
        status: result === ExtensionResultStatusType.HANDLED_STOP ? 'STOPPED' : 'PROXY',
        source: 'ExtensionManager.js',
      });
    };
    for (const extPlugin of await loadExternalPluginsFromConfig(enableFlashSalePlugin)) {
      extensionManager.registerHandler(extPlugin);
    }
    extensionManager.registerHandler(new VipGiftExtensionHandler(enableGiftModule, stopAfterGift));
    extensionManager.registerHandler(new LoyaltyPointsExtensionHandler(enableLoyaltyModule));

    const taskExecutor = asyncEvents
      ? (fn) => {
          setTimeout(() => fn(), mailServerDelayMs || 5);
          return Promise.resolve();
        }
      : null;

    const listener = new NotificationOrderSubmittedEventListener(env.externalState);
    if (mailServerDelayMs > 0) {
      const origHandle = listener.handleApplicationEvent.bind(listener);
      listener.handleApplicationEvent = (event, reqCtx, tr) => {
        if (!asyncEvents) {
          const startBusy = Date.now();
          while (Date.now() - startBusy < Math.min(mailServerDelayMs, 450)) {}
        }
        origHandle(event, reqCtx, tr);
      };
    }

    const multicaster = new BroadleafApplicationEventMulticaster(taskExecutor);
    multicaster.addApplicationListener(listener);

    const processor = new SequenceProcessor(
      'blCheckoutWorkflow',
      (seed) => new ProcessContext(seed),
      [
        new CompleteOrderActivity(),
        new ValidateCheckoutActivity(),
        new CommitTaxActivity(),
        new ExtensionHookActivity(extensionManager),
        new DecrementInventoryActivity(),
        new ShippingStrategyActivity(container.getBean('blShippingStrategy')),
        new ConfirmPaymentActivity(),
        new PublishOrderEventActivity(multicaster),
      ]
    );

    try {
      await processor.doActivities({ env, options, trace }, trace, rollbackExecuted);
      return {
        mode: 'WITH_PATTERN',
        success: true,
        durationMs: Number((performance.now() - startTime).toFixed(2)),
        env,
        trace,
        dataIntegrityStatus: 'CLEAN',
        rollbackExecuted,
        coreLinesModifiedToAddFeature: {
          changeShipping: '0 dòng trong Activity — chỉ thêm file plugin & khai báo ở config/broadleaf-beans.json',
          addModule: '0 dòng trong mã lõi — chỉ đăng ký thêm ExtensionHandler qua config',
        },
      };
    } catch (err) {
      env.order.status = 'ROLLED_BACK_CLEAN';
      return {
        mode: 'WITH_PATTERN',
        success: false,
        error: err.message,
        durationMs: Number((performance.now() - startTime).toFixed(2)),
        env,
        trace,
        dataIntegrityStatus: 'ROLLED_BACK_CLEAN',
        dirtyReasons: [],
        rollbackExecuted,
        coreLinesModifiedToAddFeature: {
          changeShipping: '0 dòng trong Activity — chỉ thêm file plugin & khai báo ở config/broadleaf-beans.json',
          addModule: '0 dòng trong mã lõi — chỉ đăng ký thêm ExtensionHandler qua config',
        },
      };
    }
  }

  adminMetadataQuery(metadataKind) {
    return buildPersistenceRequestWithVisitor(metadataKind);
  }

  adminRuleAndFilterTest(params) {
    return runPatternRuleAndFilterTest({ ...params, products: CATALOG_PRODUCTS });
  }
}
