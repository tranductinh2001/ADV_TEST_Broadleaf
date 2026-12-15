/**
 * MÔ PHỎNG: core/workflow/
 * - Activity.java / BaseActivity.java
 * - SequenceProcessor.java (dòng 70-130)
 * - state/ActivityStateManagerImpl.java (dòng 115-130: ngăn xếp LIFO RollbackHandler)
 */

export class ProcessContext {
  constructor(seedData) {
    this.seedData = seedData;
    this.stopped = false;
  }
  getSeedData() {
    return this.seedData;
  }
  setSeedData(data) {
    this.seedData = data;
  }
  stopProcess() {
    this.stopped = true;
  }
  isStopped() {
    return this.stopped;
  }
}

export class BaseActivity {
  constructor(order = 0, name = null) {
    this.order = order;
    this.beanName = name || this.constructor.name;
    this.rollbackHandler = null;
    this.automaticallyRegisterRollbackHandler = false;
  }
  getOrder() {
    return this.order;
  }
  getBeanName() {
    return this.beanName;
  }
  shouldExecute(_context) {
    return true;
  }
  async execute(_context) {
    throw new Error('Activity phải cài đặt execute(context)');
  }
  setRollbackHandler(handler) {
    this.rollbackHandler = handler;
  }
  getRollbackHandler() {
    return this.rollbackHandler;
  }
  setAutomaticallyRegisterRollbackHandler(flag) {
    this.automaticallyRegisterRollbackHandler = flag;
  }
  getAutomaticallyRegisterRollbackHandler() {
    return this.automaticallyRegisterRollbackHandler;
  }
}

/**
 * Command Stack (LIFO) quản lý các RollbackHandler của từng Activity đã chạy thành công.
 */
export class ActivityStateManager {
  constructor() {
    this.stack = [];
  }

  registerState(activity, context, rollbackHandler) {
    this.stack.push({ activity, context, rollbackHandler });
  }

  async rollbackAllState(trace, rollbackExecuted) {
    while (this.stack.length > 0) {
      const { activity, context, rollbackHandler } = this.stack.pop();
      const msg = await rollbackHandler.rollbackState(activity, context);
      rollbackExecuted.push(msg);
      trace.push({
        step: `Rollback: ${rollbackHandler.constructor.name}`,
        detail: msg,
        status: 'ROLLBACK',
        source: 'SequenceProcessor.js',
      });
    }
  }

  clearAllState() {
    this.stack = [];
  }
}

export class SequenceProcessor {
  constructor(beanName, processContextFactory, activities = []) {
    this.beanName = beanName;
    this.processContextFactory = processContextFactory;
    // Sắp xếp theo trường `order` (không phụ thuộc thứ tự khai báo), giống OrderComparator.sort(activities)
    this.activities = [...activities].sort((a, b) => a.getOrder() - b.getOrder());
    this.autoRollbackOnError = true;
  }

  async doActivities(seedData, trace, rollbackExecuted) {
    const stateManager = new ActivityStateManager();
    let context = this.processContextFactory(seedData);

    try {
      for (const activity of this.activities) {
        if (!activity.shouldExecute(context)) {
          trace.push({
            step: `${activity.getBeanName()} (order=${activity.getOrder()})`,
            detail: 'shouldExecute()=false → Bỏ qua bước này.',
            status: 'SKIPPED',
            source: 'SequenceProcessor.js',
          });
          continue;
        }

        try {
          context = await activity.execute(context);
        } catch (err) {
          trace.push({
            step: `${activity.getBeanName()} (order=${activity.getOrder()})`,
            detail: `Gặp lỗi: ${err.message}`,
            status: 'ERROR',
            source: 'SequenceProcessor.js',
          });
          if (this.autoRollbackOnError) {
            await stateManager.rollbackAllState(trace, rollbackExecuted);
          }
          throw err;
        }

        if (context.isStopped()) {
          trace.push({
            step: `${activity.getBeanName()} (order=${activity.getOrder()})`,
            detail: 'context.stopProcess() → Ngắt chuỗi pipeline.',
            status: 'STOPPED',
            source: 'SequenceProcessor.js',
          });
          break;
        }

        if (activity.getRollbackHandler() && activity.getAutomaticallyRegisterRollbackHandler()) {
          stateManager.registerState(activity, context, activity.getRollbackHandler());
        }
      }
      return context;
    } finally {
      stateManager.clearAllState();
    }
  }
}
