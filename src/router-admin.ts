import express from "express";
import adminController from "./controller/admin.controller";
import makeUploader from "./libs/utils/uploader";
import productController from "./controller/product.controller";
const routerAdmin = express.Router();

/** ADMIN */
routerAdmin.get("/", adminController.goHome);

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
  makeUploader("products").array("productImages", 5), // UPLOADER M-W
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
