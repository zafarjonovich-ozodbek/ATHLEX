import { Types } from "mongoose";
import {
  ProductCollection,
  ProductGender,
  ProductMeasurement,
  ProductStatus,
} from "../enums/product.enum";

// "DATABASE"dan qaytayotkan malumot
export interface Product {
  _id: Types.ObjectId;
  productStatus: ProductStatus;
  productCollection: ProductCollection;
  productGender?: ProductGender;
  productName: string;
  productPrice: number;
  productLeftCount: number;
  productSize?: ProductMeasurement | "SMALL" | "NORMAL" | "LARGE";
  productDesc?: string;
  productImages: string[];
  productViews: number;
  createdAt: Date;
  updatedAt: Date;
}

// "QUERY"
export interface ProductInquiry {
  order: string;
  page: number;
  limit: number;
  productCollection?: ProductCollection;
  productGender?: ProductGender;
  search?: string;
}

// "FRONTEND"da 'create' qilib kiritayotkan malumotlarimiz
export interface ProductInput {
  productStatus?: ProductStatus;
  productCollection: ProductCollection;
  productGender?: ProductGender;
  productName: string;
  productPrice: number;
  productLeftCount: number;
  productSize: ProductMeasurement;
  productDesc?: string;
  productImages: string[];
  productViews?: number;
}

// "FRONTEND"da update qilayotgan product
export interface ProductUpdateInput {
  _id: Types.ObjectId;
  productStatus?: ProductStatus;
  productCollection?: ProductCollection;
  productGender?: ProductGender;
  productName?: string;
  productPrice?: number;
  productLeftCount?: number;
  productSize?: ProductMeasurement;
  productDesc?: string;
  productImages?: string[];
  productViews?: number;
}
