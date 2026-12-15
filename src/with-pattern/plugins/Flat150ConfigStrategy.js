/**
 * FILE PLUGIN MỚI (nằm hoàn toàn NGOÀI file lõi BroadleafCheckoutEngine.js & ShippingStrategyActivity).
 * Để thêm gói ship đồng giá $1.50, lập trình viên chỉ tạo file này và khai báo trong config/broadleaf-beans.json.
 * File lõi thanh toán không bị sửa bất kỳ dòng nào!
 */
export class Flat150ConfigStrategy {
  getName() {
    return 'Flat150ConfigStrategy (Plugin ngoài khai báo ở broadleaf-beans.json)';
  }

  applyShipping(order) {
    order.fulfillmentGroups = [{ group: 'FLAT_PROMO_150', items: order.items.length }];
    order.shippingFee = 1.5;
    return 'Chiến lược mới từ plugin ngoài: đồng giá $1.50 (0 dòng code lõi bị sửa).';
  }
}
