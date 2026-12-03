import { Response as ExpressResponse } from "express";
import { ProductCollection } from "../libs/enums/product.enum";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { T } from "../libs/types/common";
import { AdminRequest, ExtendedRequest } from "../libs/types/member";
import { ProductInput, ProductInquiry } from "../libs/types/product";
import ProductService from "../models/Product.service";

const productService = new ProductService();

const productController: T = {};

/** SPA */
productController.getProducts = async (req: Request, res: Response) => {
  try {
    console.log("getProducts"); //@ts-ignore
    const { order, page, limit, productCollection, search } = req.query;
    const inquiry: ProductInquiry = {
      // "QUERY"dan kelayotkan data typeni "SAVE" qiladi
      order: String(order),
      page: Number(page),
      limit: Number(limit),
    };
    if (productCollection) {
      inquiry.productCollection = productCollection as ProductCollection;
    }
    //@ts-ignore
    if (search) inquiry.search = String(search);

    const result = await productService.getProducts(inquiry); //@ts-ignore

    res.status(HttpCode.OK).json(result);
  } catch (err) {
    console.log("Error, getProducts:", err); //@ts-ignore
    if (err instanceof Errors)
      //@ts-ignore
      res.status(err.code).json(err); //@ts-ignore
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

productController.createNewProduct = async (
  req: AdminRequest,
  res: ExpressResponse,
) => {
  try {
    console.log("createNewProduct");
    console.log("req.files:", req.files);

    if (!req.files?.length) {
      return res.status(HttpCode.BAD_REQUEST).render("product-create", {
        pageTitle: "Add Product",
        uploadError: "Select at least one image before creating the product.",
      });
    }

    const data: ProductInput = req.body;
    data.productImages = req.files.map(
      (file) => `/uploads/products/${file.filename}`,
    );

    await productService.createNewProduct(data);

    // @ts-ignore
    res.send(
      `<script> alert("Successful creation!"); window.location.replace('/admin/product/all') </script>`,
    );
  } catch (err) {
    console.log("Error, createNewProduct:", err);
    const message =
      err instanceof Errors ? err.message : Message.SOMETHING_WENT_WRONG; // @ts-ignore
    res.send(
      `<script> alert("${message}"); window.location.replace('/admin/product/all') </script>`,
    );
  }
};

productController.getAllProducts = async (req: Request, res: Response) => {
  try {
    console.log("getAllProducts");
    const data = await productService.getAllProducts();
    console.log("data:", data); //@ts-ignore

    res.render("products", { products: data });
  } catch (err) {
    console.log("Error, getAllProducts:", err); //@ts-ignore
    if (err instanceof Errors)
      //@ts-ignore
      res.status(err.code).json(err); //@ts-ignore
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
