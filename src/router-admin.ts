import express from "express";
import { ProductCollection, ProductGender, productCollectionOptions } from "./libs/enums/product.enum";
import adminController from "./controller/admin.controller";
import makeUploader from "./libs/utils/uploader";
import productController from "./controller/product.controller";
const routerAdmin = express.Router();
routerAdmin.use((req, res, next) => {
  res.locals.activeAdminNav = req.path === "/" ? "home" : req.path.split("/")[1].toLowerCase();
  res.locals.productCollectionOptions = productCollectionOptions;
  res.locals.gymWearCollection = ProductCollection.CLOTHES;
  res.locals.productGenderOptions = Object.entries({
    [ProductGender.MALE]: "Male",
    [ProductGender.FEMALE]: "Female",
    [ProductGender.UNISEX]: "Unisex",
  });
  next();
});
const uploadProductImages = makeUploader("products", { imagesOnly: true }).array(
  "productImages",
  5,
);

const uploadSignupImage = makeUploader("members", { imagesOnly: true }).single(
  "memberImage",
);

/** ADMIN */
routerAdmin.get("/", adminController.goHome);
routerAdmin.get("/product/new", adminController.verifyRestaurant, productController.getNewProduct);

routerAdmin.get("/signup", adminController.getSignup).post(
  "/signup",
  (req, res, next) => {
    uploadSignupImage(req, res, (error) => {
      if (!error) return next();

      res.status(400).render("signup", { uploadError: error.message });
    });
  },
  adminController.processSignup,
);

routerAdmin
  .get("/login", adminController.getLogin)
  .post("/login", adminController.processLogin);

routerAdmin.get("/logout", adminController.logout);

routerAdmin.get("/check-me", adminController.checkAuthSession);

/** PRODUCT */
routerAdmin.post(
  "/product/create",
  adminController.verifyRestaurant, // AUTHERIZATION M_W
  (req, res, next) => {
    uploadProductImages(req, res, (error) => {
      if (!error) return next();

      const uploadIssue = error as Error & { code?: string };
      const uploadError =
        uploadIssue.code === "LIMIT_UNEXPECTED_FILE"
          ? "You can upload a maximum of 5 images."
          : uploadIssue.message === "Only image files can be uploaded."
            ? uploadIssue.message
            : "The images could not be uploaded. Please try again.";

      return res.status(400).render("product-create", {
        pageTitle: "Add Product",
        uploadError,
        formValues: req.body,
      });
    });
  },
  productController.createNewProduct,
);

routerAdmin.get(
  "/product/all",
  adminController.verifyRestaurant, // AUTHERIZATION M-W
  productController.getAllProducts,
);

routerAdmin.post(
  "/product/:id",
  adminController.verifyRestaurant,
  productController.updateChosenProduct,
);

/** USER */
routerAdmin.get(
  "/user/all",
  adminController.verifyRestaurant,
  adminController.getUsers,
);

routerAdmin.post(
  "/user/edit",
  adminController.verifyRestaurant,
  adminController.updateChosenUser,
);

export default routerAdmin;
