export enum ProductSize {
  SMALL = "S",
  NORMAL = "M",
  LARGE = "L",
  EX_LARGE = "XL",
  TWO_X_LARGE = "XXL",
  ONE_SIZE = "ONE_SIZE",
}

export enum ProductGender {
  MALE = "MALE",
  FEMALE = "FEMALE",
  UNISEX = "UNISEX",
}

export function isProductGender(value: unknown): value is ProductGender {
  return Object.values(ProductGender).some((gender) => gender === value);
}

//SUPPLEMENT
export enum ProductWeight {
  G100 = "100g",
  G250 = "250g",
  G300 = "300g",
  G500 = "500g",
  KG1 = "1kg",
  KG2 = "2kg",
  KG3 = "3kg",
  KG5 = "5kg",
}

export enum EquipmentWeight {
  KG1 = "1kg",
  KG2 = "2kg",
  KG2_5 = "2.5kg",
  KG5 = "5kg",
  KG10 = "10kg",
  KG15 = "15kg",
  KG20 = "20kg",
  KG25 = "25kg",
  KG30 = "30kg",
}

export enum ProductStatus {
  PAUSE = "PAUSE",
  PROCESS = "PROCESS",
  DELETE = "DELETE",
}

export enum ProductCollection {
  CLOTHES = "CLOTHES",
  SUPPLEMENT = "SUPPLEMENT",
  EQUIPMENT = "EQUIPMENT",
  OTHER = "OTHER",
}

export type ProductMeasurement = ProductSize | ProductWeight | EquipmentWeight;

export const productCollectionOptions: Record<
  ProductCollection,
  { label: string; fieldLabel: string; values: readonly ProductMeasurement[] }
> = {
  [ProductCollection.CLOTHES]: {
    label: "Gym Wear",
    fieldLabel: "Size",
    values: Object.values(ProductSize).filter(
      (size) => size !== ProductSize.ONE_SIZE,
    ),
  },
  [ProductCollection.SUPPLEMENT]: {
    label: "Supplements",
    fieldLabel: "Weight",
    values: Object.values(ProductWeight),
  },
  [ProductCollection.EQUIPMENT]: {
    label: "Equipment",
    fieldLabel: "Weight",
    values: Object.values(EquipmentWeight),
  },
  [ProductCollection.OTHER]: {
    label: "Other",
    fieldLabel: "Size",
    values: [ProductSize.ONE_SIZE],
  },
};

export function isProductMeasurementValid(
  collection: unknown,
  value: unknown,
): boolean {
  if (typeof collection !== "string" || typeof value !== "string") return false;
  if (
    !Object.values(ProductCollection).includes(collection as ProductCollection)
  )
    return false;
  return productCollectionOptions[
    collection as ProductCollection
  ].values.includes(value as ProductMeasurement);
}
