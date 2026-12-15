/**
 * MÔ PHỎNG: common/event/
 * - BroadleafApplicationEvent.java
 * - BroadleafApplicationEventMulticaster.java (dòng 61-75: sync nếu thiếu TaskExecutor, async nếu có)
 * - AbstractBroadleafApplicationEventListener.java (dòng 55-83: Template Method final + try/finally)
 */

export class BroadleafApplicationEvent {
  constructor(source, { orderId, locale = 'vi-VN', currency = 'VND' } = {}) {
    this.source = source;
    this.orderId = orderId;
    this.localeCode = locale;
    this.currencyCode = currency;
    this.timestamp = Date.now();
  }
}

export class OrderSubmittedEvent extends BroadleafApplicationEvent {}

/**
 * Template Method chuẩn GoF:
 * Phương thức khuôn mẫu onApplicationEvent() được khóa bằng Object.defineProperty(writable: false)
 * tương đương từ khóa `final` trong Java, đảm bảo mọi lớp con luôn dựng và khôi phục ngữ cảnh trong `finally`.
 */
export class AbstractBroadleafEventListener {
  constructor(isAsync = true) {
    this.asyncFlag = isAsync;
    Object.defineProperty(this, 'onApplicationEvent', {
      value: (event, requestContext, trace) => {
        const origLocale = requestContext.locale;
        const origCurrency = requestContext.currency;
        try {
          requestContext.locale = this.getLocale(event);
          requestContext.currency = this.getCurrency(event);
          this.handleApplicationEvent(event, requestContext, trace);
        } finally {
          // Luôn khôi phục ngữ cảnh gốc ngay cả khi handleApplicationEvent gặp lỗi
          requestContext.locale = origLocale;
          requestContext.currency = origCurrency;
          if (trace) {
            trace.push({
              step: 'TemplateMethod.finally',
              detail: `Khôi phục ngữ cảnh gốc về '${origLocale}' / '${origCurrency}'`,
              status: 'OK',
              source: 'EventBus.js',
            });
          }
        }
      },
      writable: false,
      configurable: false,
    });
  }

  isAsynchronous() {
    return this.asyncFlag;
  }

  getLocale(event) {
    return event.localeCode || 'vi-VN';
  }

  getCurrency(event) {
    return event.currencyCode || 'VND';
  }

  // Primitive operation (abstract trong Java) bắt buộc lớp con cài đặt
  handleApplicationEvent(_event, _requestContext, _trace) {
    throw new Error('Lớp con phải cài đặt handleApplicationEvent(event)');
  }
}

export class NotificationOrderSubmittedEventListener extends AbstractBroadleafEventListener {
  constructor(externalState) {
    super(true); // giống NotificationOrderSubmittedEventListener.java:100-103 trả true
    this.externalState = externalState;
  }

  handleApplicationEvent(event, requestContext, trace) {
    this.externalState.notificationsSent.push({
      channel: 'EMAIL',
      locale: requestContext.locale,
      currency: requestContext.currency,
      message: `[${requestContext.locale} | ${requestContext.currency}] Xác nhận đơn ${event.orderId}`,
    });
    if (trace) {
      trace.push({
        step: 'NotificationOrderSubmittedEventListener',
        detail: `Template Method gọi handleApplicationEvent() trong ngữ cảnh '${requestContext.locale}'`,
        status: 'OK',
        source: 'EventBus.js',
      });
    }
  }
}

export class BroadleafApplicationEventMulticaster {
  constructor(taskExecutor = null) {
    this.taskExecutor = taskExecutor;
    this.listeners = [];
  }

  addApplicationListener(listener) {
    this.listeners.push(listener);
  }

  async multicastEvent(event, requestContext, trace) {
    const promises = [];
    for (const listener of this.listeners) {
      const runAsync = Boolean(this.taskExecutor && listener.isAsynchronous());
      if (runAsync) {
        trace.push({
          step: 'EventMulticaster (Async)',
          detail: `${listener.constructor.name}.isAsynchronous()=true & có TaskExecutor → chạy trên luồng riêng`,
          status: 'INFO',
          source: 'EventBus.js',
        });
        promises.push(this.taskExecutor(() => listener.onApplicationEvent(event, requestContext, trace)));
      } else {
        trace.push({
          step: 'EventMulticaster (Sync)',
          detail: `Chạy đồng bộ trên luồng chính (giống mặc định Broadleaf CE khi chưa khai báo blApplicationEventMulticastTaskExecutor)`,
          status: 'INFO',
          source: 'EventBus.js',
        });
        listener.onApplicationEvent(event, requestContext, trace);
      }
    }
    if (promises.length > 0) {
      await Promise.all(promises);
    }
  }
}
