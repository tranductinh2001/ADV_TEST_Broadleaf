import { AbstractExtensionHandler, ExtensionResultStatusType } from '../common/ExtensionManager.js';

/**
 * FILE PLUGIN MỞ RỘNG BÊN NGOÀI (tách rời khỏi code lõi).
 * Tự đăng ký vào ExtensionManager với priority=50, can thiệp qua $Proxy.
 */
export class FlashSaleBonusHandler extends AbstractExtensionHandler {
  constructor(enabled = false) {
    super(50, enabled);
  }

  applyOrderEnhancements(order) {
    const off20 = Number((order.subtotal * 0.2).toFixed(2));
    order.flashSaleNote = `Mã 1STBUY (20% OFF: -$${off20.toFixed(2)})`;
    order.discountAmount = Number((order.discountAmount + off20).toFixed(2));
    return ExtensionResultStatusType.HANDLED_CONTINUE;
  }
}
