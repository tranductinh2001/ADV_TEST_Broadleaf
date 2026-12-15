/**
 * MÔ PHỎNG: common/extension/ExtensionManager.java & ExtensionResultStatusType.java
 * Kết hợp Dynamic Proxy (new Proxy ~ java.lang.reflect.Proxy.newProxyInstance)
 * và Chain of Responsibility (duyệt handlers theo priority + shouldContinue).
 */

export const ExtensionResultStatusType = Object.freeze({
  HANDLED: 'HANDLED',
  HANDLED_CONTINUE: 'HANDLED_CONTINUE',
  HANDLED_STOP: 'HANDLED_STOP',
  NOT_HANDLED: 'NOT_HANDLED',
});

export class AbstractExtensionHandler {
  constructor(priority = Number.MAX_SAFE_INTEGER, enabled = true) {
    this.priority = priority;
    this.enabled = enabled;
  }
  getPriority() {
    return this.priority;
  }
  isEnabled() {
    return this.enabled;
  }
}

export class ExtensionManager {
  constructor(interfaceName, continueOnHandledFlag = false) {
    this.interfaceName = interfaceName;
    this.continueOnHandledFlag = continueOnHandledFlag;
    this.handlers = [];
    this.handlersSorted = false;
    this.traceHook = null;

    // Tương đương Proxy.newProxyInstance(_clazz.getClassLoader(), new Class[]{_clazz}, this)
    this.extensionHandlerProxy = new Proxy(
      {},
      {
        get: (_target, methodName) => {
          if (typeof methodName !== 'string') return undefined;
          return (...args) => this.invoke(methodName, args);
        },
      }
    );
  }

  getProxy() {
    return this.extensionHandlerProxy;
  }

  registerHandler(handler) {
    const exists = this.handlers.some((h) => h.constructor === handler.constructor);
    if (!exists) {
      this.handlers.push(handler);
      this.handlersSorted = false;
    }
    return !exists;
  }

  getHandlers() {
    if (!this.handlersSorted) {
      this.handlers.sort((a, b) => a.getPriority() - b.getPriority());
      this.handlersSorted = true;
    }
    return this.handlers;
  }

  continueOnHandled() {
    return this.continueOnHandledFlag;
  }

  shouldContinue(result) {
    if (result != null) {
      if (result === ExtensionResultStatusType.HANDLED_STOP) return false;
      if (result === ExtensionResultStatusType.HANDLED && !this.continueOnHandled()) return false;
    }
    return true;
  }

  /**
   * Tương đương ExtensionManager.invoke(Object proxy, Method method, Object[] args) (dòng 173-195)
   */
  invoke(methodName, args) {
    let notHandled = true;
    for (const handler of this.getHandlers()) {
      if (!handler.isEnabled()) continue;
      if (typeof handler[methodName] !== 'function') continue;

      const result = handler[methodName](...args);
      if (this.traceHook) {
        this.traceHook({
          manager: this.interfaceName,
          handler: handler.constructor.name,
          priority: handler.getPriority(),
          methodName,
          result,
        });
      }
      if (result !== ExtensionResultStatusType.NOT_HANDLED) {
        notHandled = false;
      }
      if (!this.shouldContinue(result)) {
        break;
      }
    }
    return notHandled ? ExtensionResultStatusType.NOT_HANDLED : ExtensionResultStatusType.HANDLED;
  }
}
