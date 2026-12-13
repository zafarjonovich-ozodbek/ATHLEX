import { Error as MongooseError, Types } from "mongoose";
import { shapeIntoMongooseObjectId } from "../libs/config";
import { isProductGender, isProductMeasurementValid, ProductCollection, ProductStatus } from "../libs/enums/product.enum";
import { ViewGroup } from "../libs/enums/view.enum";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { T } from "../libs/types/common";
import {
  Product,
  ProductInput,
  ProductInquiry,
  ProductUpdateInput,
} from "../libs/types/product";
import { ViewInput } from "../libs/types/view";
import ProductModel from "../schema/Product.model";
import ViewService from "./View.Service";

class ProductService {
  private readonly productModel;
  public viewService;

  constructor() {
    this.productModel = ProductModel;
    this.viewService = new ViewService();
  }

  /** SPA */
  public async getProducts(inquiry: ProductInquiry): Promise<Product[]> {
    const match: T = { productStatus: ProductStatus.PROCESS }; // PROCESS'dagi productlarnigina korsat

    if (inquiry.productCollection)
      match.productCollection = inquiry.productCollection;
    if (inquiry.productCollection === ProductCollection.CLOTHES && isProductGender(inquiry.productGender))
      match.productGender = inquiry.productGender;
    if (inquiry.search) {
      match.productName = { $regex: new RegExp(inquiry.search, "i") }; // "i" - FLEG
    }

    const sort: T =
      inquiry.order === "productPrice" // "dynamic key"ni xosil qilyapmiz
        ? { [inquiry.order]: 1, _id: 1 }
        : { [inquiry.order]: -1, _id: -1 }; // asending/desending

    const result = await this.productModel
      .aggregate([
        // pipeline'larni create
        { $match: match },
        { $sort: sort },
        { $skip: (inquiry.page * 1 - 1) * inquiry.limit }, // 'page va limit' ni "skip" qilb "pagination"ni create
        { $limit: inquiry.limit * 1 }, // osha page'dagi 'limit=3' productni olib beradi
      ])
      .exec();
    if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

    return result as Product[];
  }

  public async getProduct(
    memberId: Types.ObjectId | null,
    id: string,
  ): Promise<Product> {
    const productId = shapeIntoMongooseObjectId(id);

    let result = await this.productModel
      .findOne({ _id: productId, productStatus: ProductStatus.PROCESS })
      .exec();
    if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

    if (memberId) {
      // 1 - firts view?
      const input: ViewInput = {
        // @ts-ignore
        memberId: memberId,
        viewRefId: productId,
        viewGroup: ViewGroup.PRODUCT,
      };
      const existView = await this.viewService.checkViewExistence(input);

      // 2 - "DATABASE COLLECTION"ga qo'shadi
      console.log("EXIST:", !!existView);
      if (!existView) {
        await this.viewService.insertMemberView(input);

        // 3 - view log +1
        result = await this.productModel
          .findByIdAndUpdate(
            productId,
            { $inc: { productViews: +1 } },
            { new: true },
          )
          .exec();
      }
    }

    return result as Product;
  }

  /** SSR */
  public async getAllProducts(): Promise<Product[]> {
    const result = await this.productModel.find().sort({ createdAt: -1, _id: -1 }).exec();
    if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

    return result as Product[];
  }

  public async getProductStats() {
    const counts = await this.productModel.aggregate<{
      _id: ProductStatus;
      count: number;
    }>([
      { $match: { productStatus: { $in: [ProductStatus.PROCESS, ProductStatus.PAUSE] } } },
      { $group: { _id: "$productStatus", count: { $sum: 1 } } },
    ]).exec();

    const active = counts.find(({ _id }) => _id === ProductStatus.PROCESS)?.count ?? 0;
    const inactive = counts.find(({ _id }) => _id === ProductStatus.PAUSE)?.count ?? 0;
    return { total: active + inactive, active, inactive };
  }

  public async createNewProduct(input: ProductInput): Promise<Product> {
    if (!isProductMeasurementValid(input.productCollection, input.productSize)) {
      throw new Errors(HttpCode.BAD_REQUEST, Message.INVALID_PRODUCT_SIZE);
    }

    const { productGender, ...product } = input;
    if (product.productCollection === ProductCollection.CLOTHES && !isProductGender(productGender)) {
      throw new Errors(HttpCode.BAD_REQUEST, Message.INVALID_PRODUCT_GENDER);
    }

    try {
      return (await this.productModel.create(
        product.productCollection === ProductCollection.CLOTHES
          ? { ...product, productGender }
          : product,
      )) as Product;
    } catch (err) {
      console.error("Error, model: createNewProduct:", err);
      if (err instanceof MongooseError.ValidationError) {
        throw new Errors(HttpCode.BAD_REQUEST, Message.INVALID_PRODUCT_DETAILS);
      }
      if (typeof err === "object" && err !== null && "code" in err && err.code === 11000) {
        throw new Errors(HttpCode.CONFLICT, Message.DUPLICATE_PRODUCT);
      }
      throw err;
    }
  }

  public async updateChosenProduct(
    id: string,
    input: ProductUpdateInput,
  ): Promise<Product> {
    const productId = shapeIntoMongooseObjectId(id);
    const fields = [
      "productCollection", "productSize", "productGender", "productStatus", "productName",
      "productPrice", "productLeftCount", "productDesc", "productImages", "productViews",
    ] as const;
    const changes = Object.fromEntries(
      fields.filter((field) => Object.prototype.hasOwnProperty.call(input, field)).map((field) => [field, input[field]]),
    );
    const changesCollection = "productCollection" in changes;
    const changesMeasurement = changesCollection || "productSize" in changes;
    const changesGender = "productGender" in changes;
    const checksCurrent = changesMeasurement || changesGender;
    const filter: T = { _id: productId };
    let unsetGender = false;

    if (checksCurrent) {
      const current = await this.productModel
        .findById(productId)
        .select("productCollection productSize productGender")
        .lean()
        .exec();
      if (!current) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

      const collection = changesCollection ? changes.productCollection : current.productCollection;
      if (changesMeasurement) {
        const size = "productSize" in changes ? changes.productSize : current.productSize;
        if (!isProductMeasurementValid(collection, size)) {
          throw new Errors(HttpCode.BAD_REQUEST, Message.INVALID_PRODUCT_SIZE);
        }
        changes.productCollection = collection;
        changes.productSize = size;
      }

      if (collection === ProductCollection.CLOTHES) {
        const enteringGymWear = current.productCollection !== ProductCollection.CLOTHES;
        if ((enteringGymWear || changesGender) && !isProductGender(changes.productGender)) {
          throw new Errors(HttpCode.BAD_REQUEST, Message.INVALID_PRODUCT_GENDER);
        }
      } else if (changesCollection || changesGender) {
        delete changes.productGender;
        unsetGender = true;
      }

      filter.productCollection = current.productCollection ?? null;
      filter.productSize = current.productSize ?? null;
      filter.productGender = current.productGender ?? null;
    }

    const update = unsetGender
      ? { $set: changes, $unset: { productGender: 1 } }
      : { $set: changes };

    let result;
    try {
      result = await this.productModel
        .findOneAndUpdate(filter, update, { new: true, runValidators: true })
        .exec();
    } catch (err) {
      if (err instanceof MongooseError.ValidationError || err instanceof MongooseError.CastError) {
        throw new Errors(HttpCode.BAD_REQUEST, Message.INVALID_PRODUCT_DETAILS);
      }
      if (typeof err === "object" && err !== null && "code" in err && err.code === 11000) {
        throw new Errors(HttpCode.CONFLICT, Message.DUPLICATE_PRODUCT);
      }
      throw err;
    }

    if (!result) {
      throw new Errors(
        checksCurrent ? HttpCode.CONFLICT : HttpCode.NOT_FOUND,
        Message.UPDATE_FAILED,
      );
    }

    return result as Product;
  }
}

export default ProductService;
