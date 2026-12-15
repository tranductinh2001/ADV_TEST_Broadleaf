/**
 * MÔ PHỎNG: core/order/strategy/FulfillmentGroupItemStrategy.java & Spring IoC Bean Selection
 */

export class StandardShippingStrategy {
  getName() {
    return 'StandardShippingStrategy (blFulfillmentGroupItemStrategy mặc định)';
  }

  applyShipping(order) {
    order.fulfillmentGroups = [{ group: 'DEFAULT_SHIPPING', items: order.items.length }];
    order.shippingFee = 5.0;
    return 'Tách 1 nhóm giao hàng tiêu chuẩn, phí $5.00.';
  }

  cleanupEmptyGroups(order) {
    order.fulfillmentGroups = order.fulfillmentGroups.filter((g) => g.items > 0);
  }
}

export class BandedVipShippingStrategy {
  getName() {
    return 'BandedVipShippingStrategy (thay bean qua cấu hình)';
  }

  applyShipping(order) {
    order.fulfillmentGroups = [{ group: 'VIP_EXPRESS', items: order.items.length }];
    order.shippingFee = order.subtotal >= 30.0 ? 0.0 : 3.5;
    return `Đơn >= $30.00 được miễn phí VIP_EXPRESS (phí: $${order.shippingFee.toFixed(2)}).`;
  }
}

export class NullShippingStrategy extends StandardShippingStrategy {
  getName() {
    return 'NullShippingStrategy (kế thừa StandardShippingStrategy, tự quản lý)';
  }

  applyShipping(order) {
    order.fulfillmentGroups = [];
    this.cleanupEmptyGroups(order);
    order.shippingFee = 0.0;
    return 'Chính sách Null: không tự đồng bộ FulfillmentGroup, phí $0.00.';
  }
}

export class SimpleSpringContainer {
  constructor() {
    this.beans = new Map();
  }
  registerBean(name, instance) {
    this.beans.set(name, instance);
  }
  getBean(name) {
    if (!this.beans.has(name)) {
      throw new Error(`Không tìm thấy bean '${name}' trong container`);
    }
    return this.beans.get(name);
  }
}
