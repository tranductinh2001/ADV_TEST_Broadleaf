/**
 * MÔ PHỎNG:
 * 1) openadmin/web/rulebuilder/dto/FieldData.java (Joshua Bloch Builder — bỏ Director)
 * 2) openadmin/server/service/persistence/module/criteria/RestrictionFactoryImpl.java (Prototype clone())
 */

const PRIVATE_TOKEN = Symbol('FieldDataPrivateCtor');

export class FieldData {
  constructor(builder, token) {
    if (token !== PRIVATE_TOKEN) {
      throw new Error('Không được new FieldData() trực tiếp; phải dùng FieldData.Builder');
    }
    this.fieldLabel = builder._fieldLabel;
    this.fieldName = builder._fieldName;
    this.operators = builder._operators;
    this.options = builder._options;
    this.fieldType = builder._fieldType;
  }

  static get Builder() {
    return class FieldDataBuilder {
      constructor() {
        this._fieldLabel = null;
        this._fieldName = null;
        this._operators = null;
        this._options = 'EMPTY_COLLECTION';
        this._fieldType = null;
      }
      label(v) { this._fieldLabel = v; return this; }
      name(v) { this._fieldName = v; return this; }
      operators(v) { this._operators = v; return this; }
      options(v) { this._options = v; return this; }
      type(v) { this._fieldType = v; return this; }
      build() {
        // Giống Broadleaf thật (FieldData.java:108-110): build() không validate thiếu trường bắt buộc!
        return new FieldData(this, PRIVATE_TOKEN);
      }
    };
  }
}

export class Restriction {
  constructor(type, predicateType) {
    this.type = type;
    this.predicateType = predicateType;
    this.fieldPath = null;
    this.filterValue = null;
  }
  clone() {
    const copy = new Restriction(this.type, this.predicateType);
    copy.fieldPath = this.fieldPath;
    copy.filterValue = this.filterValue;
    return copy;
  }
}

export class RestrictionFactoryImpl {
  constructor() {
    this.restrictionPrototypes = new Map([
      ['STRING_LIKE', new Restriction('STRING_LIKE', 'LIKE')],
      ['NUMERIC_GT', new Restriction('NUMERIC_GT', 'GREATER_THAN')],
    ]);
  }

  getRestriction(type, propertyId, value) {
    const proto = this.restrictionPrototypes.get(type);
    if (!proto) throw new Error(`Không có bản mẫu bộ lọc '${type}'`);
    const cloned = proto.clone();
    cloned.fieldPath = propertyId;
    cloned.filterValue = value;
    return cloned;
  }
}

export function runPatternRuleAndFilterTest({
  omitOperatorsInBuilder = false,
  queryAValue = 15,
  queryBValue = 'Habanero',
  products = [],
}) {
  const builder = new FieldData.Builder()
    .label('rule_customerVipTier')
    .name('vipTier')
    .type('STRING');

  if (!omitOperatorsInBuilder) {
    builder.operators('blcOperators_Text');
  }
  const builtField = builder.build();
  const builderMissingWarning =
    builtField.operators == null
      ? 'Hạn chế giống Broadleaf thật: FieldData.Builder.build() cho phép tạo xong dù thiếu operators — chỉ lỗi khi Spring khởi động validate!'
      : null;

  // Prototype clone(): 2 truy vấn song song tạo 2 bản sao độc lập
  const factory = new RestrictionFactoryImpl();
  const rA = factory.getRestriction('NUMERIC_GT', 'price', Number(queryAValue));
  const rB = factory.getRestriction('STRING_LIKE', 'name', String(queryBValue));

  const matchesA = products.filter((p) => p[rA.fieldPath] > rA.filterValue);
  const matchesB = products.filter((p) =>
    String(p[rB.fieldPath]).toLowerCase().includes(rB.filterValue.toLowerCase())
  );

  return {
    builderResult: builtField,
    builderMissingWarning,
    filterIsolation: 'ISOLATED_CLONES',
    queryA: { restriction: rA, count: matchesA.length, items: matchesA.map((p) => p.name) },
    queryB: { restriction: rB, count: matchesB.length, items: matchesB.map((p) => p.name) },
  };
}
