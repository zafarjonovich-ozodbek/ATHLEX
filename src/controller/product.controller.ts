import { unlink } from "node:fs/promises";
import { Request as ExpressRequest, Response as ExpressResponse } from "express";
import { isProductGender, ProductCollection } from "../libs/enums/product.enum";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { T } from "../libs/types/common";
import { AdminRequest, ExtendedRequest } from "../libs/types/member";
import { ProductInput, ProductInquiry } from "../libs/types/product";
import ProductService from "../models/Product.service";

const productService = new ProductService();

const productController: T = {};

/** SPA */
productController.getProducts = async (req: ExpressRequest, res: ExpressResponse) => {
  try {
    const { order, page, limit, productCollection, productGender, search } = req.query;
    const inquiry: ProductInquiry = {
      order: String(order),
      page: Number(page),
      limit: Number(limit),
    };

    if (typeof productCollection === "string") {
      inquiry.productCollection = productCollection as ProductCollection;
    }

    if (inquiry.productCollection === ProductCollection.CLOTHES && productGender !== undefined) {
      if (!isProductGender(productGender)) {
        throw new Errors(HttpCode.BAD_REQUEST, Message.INVALID_PRODUCT_GENDER);
      }
      inquiry.productGender = productGender;
    }

    if (search) inquiry.search = String(search);
    const result = await productService.getProducts(inquiry);
    res.status(HttpCode.OK).json(result);
  } catch (err) {
    console.log("Error, getProducts:", err);
    if (err instanceof Errors) res.status(err.code).json(err);
    else res.status(Errors.standart.code).json(Errors.standart);
  }
};

productController.getProduct = async (req: ExtendedRequest, res: Response) => {
  try {
    console.log("getProduct");
    const { id } = req.params; // distrak
    const memberId = req.member?._id ?? null, //+token.id
      result = await productService.getProduct(memberId, id);

    //@ts-ignore
    res.status(HttpCode.OK).json(result);
  } catch (err) {
    console.log("Error, getProduct:", err); //@ts-ignore
    if (err instanceof Errors)
      //@ts-ignore
      res.status(err.code).json(err); //@ts-ignore
    else res.status(Errors.standart.code).json(Errors.standart);
  }
};

/** SSR */

productController.getNewProduct = (_req: AdminRequest, res: ExpressResponse) => {
  res.render("product-create", { pageTitle: "Add Product" });
};

productController.createNewProduct = async (
  req: AdminRequest,
  res: ExpressResponse,
) => {
  try {
    if (!req.files?.length) {
      throw new Errors(HttpCode.BAD_REQUEST, Message.PRODUCT_IMAGE_REQUIRED);
    }

    const data: ProductInput = {
      ...req.body,
      productImages: req.files.map((file) => `/uploads/products/${file.filename}`),
    };

    await productService.createNewProduct(data);
    res.redirect(303, "/admin/product/all");
  } catch (err) {
    console.log("Error, createNewProduct:", err);
    const error = err instanceof Errors ? err : Errors.standart;
    await Promise.allSettled((req.files ?? []).map((file) => unlink(file.path)));
    res.status(error.code).render("product-create", {
      pageTitle: "Add Product",
      uploadError: error.message,
      formValues: req.body,
    });
  }
};

productController.getAllProducts = async (req: ExpressRequest, res: ExpressResponse) => {
  try {
    res.vary("Accept");
    if (req.get("Accept") === "application/json") {
      res.set("Cache-Control", "no-store");
      return res.json({ productStats: await productService.getProductStats() });
    }

    const [products, productStats] = await Promise.all([
      productService.getAllProducts(),
      productService.getProductStats(),
    ]);
    res.render("products", { products, productStats });
  } catch (err) {
    console.log("Error, getAllProducts:", err);
    if (err instanceof Errors) res.status(err.code).json(err);
    else res.status(Errors.standart.code).json(Errors.standart);
  }
};

productController.updateChosenProduct = async (req: Request, res: Response) => {
  try {
    console.log("updateChosenProduct"); // @ts-ignore
    const id = req.params.id; // @ts-ignore
    const result = await productService.updateChosenProduct(id, req.body); // @ts-ignore

    res.status(HttpCode.OK).json({ data: result });
  } catch (err) {
    console.log("Error, updateChosenProduct:", err); // @ts-ignore
    if (err instanceof Errors)
      // @ts-ignore
      res.status(err.code).json(err); // @ts-ignore
    else res.status(Errors.standart.code).json(Errors.standart);
  }
};

export default productController;
