import { CATALOG_PRODUCTS, createInitialEnvironment } from '../common/models.js';

/**
 * PHIÊN BẢN A: CODE-FIRST (KHÔNG SỬ DỤNG DESIGN PATTERN)
 * Giao diện bên ngoài giống hệt broadleafcommerce.com, nhưng bên dưới toàn bộ
 * logic được viết bằng chuỗi if/else trong một tệp đơn khối.
 */

const SHARED_NAIVE_FILTER = {
  fieldPath: null,
  filterValue: null,
  mode: null,
};

function createNaiveFieldPositional(fieldLabel, fieldName, operators, fieldType) {
  return { fieldLabel, fieldName, operators, fieldType };
}

export class NaiveMonolithBackend {
  constructor() {
    this.threadContext = { locale: 'en-US', currency: 'USD' };
  }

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
    const trace = [];
    const startTime = performance.now();

    const logStep = (step, detail, status = 'OK') => {
      trace.push({ step, detail, status, source: 'NaiveMonolithBackend.js' });
    };

    try {
      if (!env.order.items || env.order.items.length === 0) {
        throw new Error('Giỏ hàng rỗng');
      }
      logStep('ValidateCart', `Đơn ${env.order.id} có ${env.order.items.length} sản phẩm hợp lệ.`);

      // Không có ExtensionManager Proxy -> plugin 1STBUY (20% OFF) gắn ngoài bị bỏ qua!
      if (enableFlashSalePlugin) {
        logStep(
          'MissingPluginHook',
          'Không có ExtensionManager ($Proxy): Plugin mã 1STBUY (20% OFF) bị BỎ QUA vì chưa sửa mã lõi thêm nhánh if!',
          'WARN'
        );
      }

      if (enableGiftModule) {
        env.order.giftNote = 'Tặng gói Hot Sauce Sample VIP';
        env.order.discountAmount = Number((env.order.discountAmount + 5.0).toFixed(2));
        logStep('HardcodedGiftIf', 'Nhánh if (enableGiftModule): tặng quà & giảm $5.00.');
        if (stopAfterGift) {
          logStep('HardcodedStopIf', 'Nhánh if dừng xử lý tích điểm vì ưu tiên quà tặng.', 'STOPPED');
        }
      }

      if (enableLoyaltyModule && !(enableGiftModule && stopAfterGift)) {
        env.order.loyaltyPointsEarned = Math.floor(env.order.subtotal);
        logStep('HardcodedLoyaltyIf', `Nhánh if (enableLoyaltyModule): cộng ${env.order.loyaltyPointsEarned} điểm.`);
      }

      // Không có Strategy + IoC -> chuỗi if/else cứng
      if (shippingStrategy === 'standard') {
        env.order.fulfillmentGroups = [{ group: 'DEFAULT_SHIPPING', items: env.order.items.length }];
        env.order.shippingFee = 5.0;
        logStep('ShippingIfElse', 'Nhánh if ("standard"): phí $5.00.');
      } else if (shippingStrategy === 'vip_banded') {
        env.order.fulfillmentGroups = [{ group: 'VIP_EXPRESS', items: env.order.items.length }];
        env.order.shippingFee = env.order.subtotal >= 30.0 ? 0.0 : 3.5;
        logStep('ShippingIfElse', `Nhánh else if ("vip_banded"): phí $${env.order.shippingFee.toFixed(2)}.`);
      } else if (shippingStrategy === 'null_self_managed') {
        env.order.fulfillmentGroups = [];
        env.order.shippingFee = 0.0;
        logStep('ShippingIfElse', 'Nhánh else if ("null_self_managed"): phí $0.00.');
      } else {
        throw new Error(`Không hỗ trợ gói '${shippingStrategy}' — phải mở NaiveMonolithBackend.js viết thêm nhánh else if!`);
      }

      const taxableBase = Math.max(0, env.order.subtotal - env.order.discountAmount);
      env.order.taxAmount = Number((taxableBase * 0.08).toFixed(2));
      env.order.total = Number((taxableBase + env.order.taxAmount + env.order.shippingFee).toFixed(2));

      env.externalState.paymentStatus = 'CAPTURED';
      env.externalState.paymentTxId = 'TX-NAIVE-9901';
      env.externalState.customerWalletBalance = Number(
        (env.externalState.customerWalletBalance - env.order.total).toFixed(2)
      );
      logStep(
        'ConfirmPayment',
        `Đã trừ ví $${env.order.total.toFixed(2)} (TX-NAIVE-9901). Số dư ví còn $${env.externalState.customerWalletBalance.toFixed(2)}.`
      );

      if (simulateFailureAt === 'tax') {
        throw new Error('Lỗi kết nối dịch vụ Thuế (TaxService timeout)!');
      }
      env.externalState.taxStatus = 'COMMITTED';
      logStep('CommitTax', `Đã ghi nhận thuế $${env.order.taxAmount.toFixed(2)}.`);

      if (simulateFailureAt === 'inventory') {
        throw new Error("Lỗi trừ kho: Sản phẩm 'Hawt Like a Habanero Shirt' hết hàng đột xuất!");
      }
      for (const item of env.order.items) {
        env.externalState.inventory[item.sku] -= item.qty;
      }
      logStep('DecrementInventory', 'Đã trừ tồn kho thành công.');

      env.order.status = 'SUBMITTED';
      this.threadContext.locale = locale;
      this.threadContext.currency = locale === 'vi-VN' ? 'VND' : 'USD';
      env.requestContext.locale = this.threadContext.locale;
      env.requestContext.currency = this.threadContext.currency;

      const sendMail = async () => {
        if (mailServerDelayMs > 0) {
          await new Promise((r) => setTimeout(r, mailServerDelayMs));
        }
        env.externalState.notificationsSent.push({
          channel: 'EMAIL',
          locale: env.requestContext.locale,
          currency: env.requestContext.currency,
          message: `[${env.requestContext.locale} | ${env.requestContext.currency}] Order ${env.order.id} Confirmed`,
        });
      };

      if (asyncEvents) {
        sendMail();
        logStep('InlineNotifyAsync', 'Bắn sự kiện ngầm (không khôi phục threadContext).');
      } else {
        await sendMail();
        logStep('InlineNotifySync', `Gửi email đồng bộ (${mailServerDelayMs}ms), chặn nút Đặt hàng.`);
      }

      if (locale !== 'en-US') {
        logStep(
          'ContextLeakWarning',
          `RÒ RỈ NGỮ CẢNH: Luồng chính bị kẹt ở '${env.requestContext.locale}/${env.requestContext.currency}' vì thiếu khối finally!`,
          'WARN'
        );
      }

      return {
        mode: 'WITHOUT_PATTERN',
        success: true,
        durationMs: Number((performance.now() - startTime).toFixed(2)),
        env,
        trace,
        dataIntegrityStatus: locale !== 'en-US' ? 'CONTEXT_LEAKED' : 'CLEAN',
        ignoredPlugin: enableFlashSalePlugin ? 'Plugin 1STBUY (20% OFF) bị bỏ qua do thiếu Proxy hook' : null,
        rollbackExecuted: [],
        coreLinesModifiedToAddFeature: {
          changeShipping: 'Phải sửa trực tiếp khối if/else dòng 67–81 trong NaiveMonolithBackend.js',
          addModule: 'Phải chèn nhánh if vào giữa hàm processCheckout() dòng 47–63',
        },
      };
    } catch (err) {
      env.order.status = 'FAILED_DIRTY';
      if (locale !== 'en-US') {
        env.requestContext.locale = locale;
        env.requestContext.currency = 'VND';
      }
      logStep('CheckoutFailed', `Lỗi: ${err.message} — KHÔNG có RollbackHandler để hoàn tác!`, 'ERROR');

      const dirtyReasons = [];
      if (env.externalState.paymentStatus === 'CAPTURED') {
        dirtyReasons.push(
          `Ví khách vẫn bị trừ $${env.order.total.toFixed(2)} (CAPTURED, còn $${env.externalState.customerWalletBalance.toFixed(2)})!`
        );
      }
      if (env.externalState.taxStatus === 'COMMITTED') {
        dirtyReasons.push('Hóa đơn thuế vẫn COMMITTED dù đơn thất bại!');
      }

      return {
        mode: 'WITHOUT_PATTERN',
        success: false,
        error: err.message,
        durationMs: Number((performance.now() - startTime).toFixed(2)),
        env,
        trace,
        dataIntegrityStatus: dirtyReasons.length > 0 ? 'DIRTY_STATE_LEAK' : 'FAILED_BEFORE_COMMIT',
        dirtyReasons,
        rollbackExecuted: [],
        coreLinesModifiedToAddFeature: {
          changeShipping: 'Phải sửa trực tiếp khối if/else dòng 67–81 trong NaiveMonolithBackend.js',
          addModule: 'Phải chèn nhánh if vào giữa hàm processCheckout() dòng 47–63',
        },
      };
    }
  }

  adminMetadataQuery(metadataKind) {
    if (metadataKind === 'basic') {
      return {
        requestType: 'STANDARD',
        ceilingEntityClassname: 'org.broadleafcommerce.core.catalog.domain.Sku',
        dispatchMechanism: 'if (kind === "basic") thủ công (dùng instanceof)',
        extraBinding: 'fieldName=defaultSku',
        instanceofCount: 3,
      };
    } else if (metadataKind === 'collection') {
      return {
        requestType: 'STANDARD',
        ceilingEntityClassname: 'org.broadleafcommerce.core.catalog.domain.CategoryProductXref',
        dispatchMechanism: 'else if (kind === "collection") thủ công',
        extraBinding: 'collectionCeiling=CategoryProductXref',
        instanceofCount: 3,
      };
    } else {
      return {
        requestType: 'STANDARD (SAI KIỂU!)',
        ceilingEntityClassname: 'UNKNOWN — rơi vào nhánh else mặc định',
        dispatchMechanism: `Nhánh else thiếu hỗ trợ '${metadataKind}' vì quên sửa chuỗi if/else!`,
        extraBinding: 'Mất liên kết Adorned/Map',
        error: `Thiếu nhánh xử lý cho '${metadataKind}' trong chuỗi if/else thủ công`,
        instanceofCount: 3,
      };
    }
  }

  adminRuleAndFilterTest({
    simulatePositionalMistake = false,
    queryAValue = 15,
    queryBValue = 'Habanero',
  }) {
    const builtField = simulatePositionalMistake
      ? createNaiveFieldPositional('vipTier', 'rule_customerVipTier', 'STRING', 'blcOperators_Text')
      : createNaiveFieldPositional('rule_customerVipTier', 'vipTier', 'blcOperators_Text', 'STRING');

    const positionalWarning = simulatePositionalMistake
      ? 'LỖI ĐẢO THAM SỐ: Truyền nhầm fieldName ("vipTier") vào vị trí fieldLabel và "STRING" vào operators mà không báo lỗi!'
      : null;

    SHARED_NAIVE_FILTER.mode = 'NUMERIC_GT';
    SHARED_NAIVE_FILTER.fieldPath = 'price';
    SHARED_NAIVE_FILTER.filterValue = Number(queryAValue);
    const refA = SHARED_NAIVE_FILTER;

    SHARED_NAIVE_FILTER.mode = 'STRING_LIKE';
    SHARED_NAIVE_FILTER.fieldPath = 'name';
    SHARED_NAIVE_FILTER.filterValue = String(queryBValue);

    const matchesA = CATALOG_PRODUCTS.filter((p) =>
      refA.mode === 'NUMERIC_GT'
        ? p[refA.fieldPath] > refA.filterValue
        : String(p[refA.fieldPath]).toLowerCase().includes(String(refA.filterValue).toLowerCase())
    );
    const matchesB = CATALOG_PRODUCTS.filter((p) =>
      String(p[SHARED_NAIVE_FILTER.fieldPath])
        .toLowerCase()
        .includes(String(SHARED_NAIVE_FILTER.filterValue).toLowerCase())
    );

    return {
      builderResult: builtField,
      builderMissingWarning: positionalWarning,
      filterIsolation: 'SHARED_MUTABLE_CONTAMINATED',
      queryA: {
        restriction: { ...refA },
        expectedDescription: `price > $${Number(queryAValue).toFixed(2)}`,
        count: matchesA.length,
        items: matchesA.map((p) => p.name),
        contaminatedByB: true,
      },
      queryB: {
        restriction: { ...SHARED_NAIVE_FILTER },
        count: matchesB.length,
        items: matchesB.map((p) => p.name),
      },
    };
  }
}
