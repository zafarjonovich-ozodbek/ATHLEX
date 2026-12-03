import express from "express";
import adminController from "./controller/admin.controller";
import makeUploader from "./libs/utils/uploader";
import productController from "./controller/product.controller";
const routerAdmin = express.Router();
const uploadProductImages = makeUploader("products", { imagesOnly: true }).array(
  "productImages",
  5,
);

/** ADMIN */
routerAdmin.get("/", adminController.goHome);
routerAdmin.get("/product/new", adminController.verifyRestaurant, (_req, res) => res.render("product-create", { pageTitle: "Add Product" }));

routerAdmin.get("/signup", adminController.getSignup).post(
  "/signup",
  makeUploader("members").single("memberImage"), // req.file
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
