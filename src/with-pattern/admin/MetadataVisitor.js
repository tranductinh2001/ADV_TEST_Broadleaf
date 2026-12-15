/**
 * MÔ PHỎNG: openadmin/dto/visitor/MetadataVisitor.java + PersistencePackageRequest.fromMetadata()
 * Pattern: Visitor (Double Dispatch qua accept(visitor) -> visitor.visit(this))
 */

export class FieldMetadata {
  constructor(fieldName, owningClass) {
    this.fieldName = fieldName;
    this.owningClass = owningClass;
  }
  accept(_visitor) {
    throw new Error('Phải cài đặt accept(MetadataVisitor)');
  }
}

export class BasicFieldMetadata extends FieldMetadata {
  constructor(fieldName, owningClass, foreignKeyClass = null) {
    super(fieldName, owningClass);
    this.foreignKeyClass = foreignKeyClass;
  }
  accept(visitor) {
    return visitor.visitBasicField(this);
  }
}

export class BasicCollectionMetadata extends FieldMetadata {
  constructor(fieldName, owningClass, collectionCeilingEntity) {
    super(fieldName, owningClass);
    this.collectionCeilingEntity = collectionCeilingEntity;
  }
  accept(visitor) {
    return visitor.visitBasicCollection(this);
  }
}

export class AdornedTargetCollectionMetadata extends FieldMetadata {
  constructor(fieldName, owningClass, collectionCeilingEntity, linkedObjectPath) {
    super(fieldName, owningClass);
    this.collectionCeilingEntity = collectionCeilingEntity;
    this.linkedObjectPath = linkedObjectPath;
  }
  accept(visitor) {
    return visitor.visitAdornedTargetCollection(this);
  }
}

export class MapMetadata extends FieldMetadata {
  constructor(fieldName, owningClass, keyPropertyName, targetClass) {
    super(fieldName, owningClass);
    this.keyPropertyName = keyPropertyName;
    this.targetClass = targetClass;
  }
  accept(visitor) {
    return visitor.visitMap(this);
  }
}

export class PersistencePackageRequestBuilderVisitor {
  visitBasicField(fmd) {
    return {
      requestType: 'STANDARD',
      ceilingEntityClassname: fmd.foreignKeyClass || fmd.owningClass,
      dispatchMechanism: 'Double Dispatch: BasicFieldMetadata.accept() → visitBasicField()',
      extraBinding: `fieldName=${fmd.fieldName}`,
    };
  }

  visitBasicCollection(fmd) {
    return {
      requestType: 'STANDARD',
      ceilingEntityClassname: fmd.collectionCeilingEntity,
      dispatchMechanism: 'Double Dispatch: BasicCollectionMetadata.accept() → visitBasicCollection()',
      extraBinding: `collectionCeiling=${fmd.collectionCeilingEntity}`,
    };
  }

  visitAdornedTargetCollection(fmd) {
    return {
      requestType: 'ADORNED',
      ceilingEntityClassname: fmd.collectionCeilingEntity,
      dispatchMechanism: 'Double Dispatch: AdornedTargetCollectionMetadata.accept() → visitAdornedTargetCollection()',
      extraBinding: `linkedPath=${fmd.linkedObjectPath}`,
    };
  }

  visitMap(fmd) {
    return {
      requestType: 'MAP',
      ceilingEntityClassname: fmd.targetClass,
      dispatchMechanism: 'Double Dispatch: MapMetadata.accept() → visitMap()',
      extraBinding: `mapKey=${fmd.keyPropertyName}`,
    };
  }
}

export function buildPersistenceRequestWithVisitor(metadataKind) {
  const catalog = {
    basic: new BasicFieldMetadata('defaultSku', 'ProductImpl', 'org.broadleafcommerce.core.catalog.domain.Sku'),
    collection: new BasicCollectionMetadata('allParentCategoryXrefs', 'ProductImpl', 'org.broadleafcommerce.core.catalog.domain.CategoryProductXref'),
    adorned: new AdornedTargetCollectionMetadata('crossSaleProducts', 'ProductImpl', 'org.broadleafcommerce.core.catalog.domain.CrossSaleProduct', 'product'),
    map: new MapMetadata('skuAttributes', 'SkuImpl', 'name', 'org.broadleafcommerce.core.catalog.domain.SkuAttribute'),
  };
  const md = catalog[metadataKind];
  if (!md) {
    throw new Error(`Không có Metadata cho loại '${metadataKind}'`);
  }
  const visitor = new PersistencePackageRequestBuilderVisitor();
  const result = md.accept(visitor);
  return {
    ...result,
    metadataClass: md.constructor.name,
    instanceofCount: 0,
  };
}
