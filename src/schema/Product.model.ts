import mongoose, { Schema } from "mongoose"; // "Schema class"ni chaqirib oldik
import {
  ProductCollection,
  ProductGender,
  isProductMeasurementValid,
  ProductStatus,
  productCollectionOptions,
} from "../libs/enums/product.enum";

const productSchema = new Schema(
  {
    productStatus: {
      type: String,
      enum: ProductStatus,
      default: ProductStatus.PAUSE,
    },

    productCollection: {
      type: String,
      enum: ProductCollection,
      required: true,
    },

    productGender: {
      type: String,
      enum: Object.values(ProductGender),
      required(this: { productCollection?: string }) {
        return this.productCollection === ProductCollection.CLOTHES;
      },
    },

    productName: {
      type: String,
      required: true,
    },

    productPrice: {
      type: Number,
      required: true,
    },

    productLeftCount: {
      type: Number,
      required: true,
    },

    productSize: {
      type: String,
      required: true,
      enum: [...new Set(Object.values(productCollectionOptions).flatMap(({ values }) => values))],
      validate: {
        validator(this: { productCollection?: string } | mongoose.Query<unknown, unknown>, value: string) {
          if (this instanceof mongoose.Query) {
            return isProductMeasurementValid(
              this.get("productCollection") ?? this.getFilter().productCollection,
              value,
            );
          }
          return isProductMeasurementValid(this.productCollection, value);
        },
        message: "Select a valid size or weight for this collection.",
      },
    },

    productDesc: {
      type: String,
    },

    productImages: {
      type: [String],
      default: [],
    },

    productViews: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }, //updatedAt, createdAt
);

productSchema.index(
  { productName: 1, productSize: 1, productVolume: 1 },
  { unique: true },
);

export default mongoose.model("Product", productSchema);
