import express from "express";
import memberController from "./controller/member.controller";
import uploader from "./libs/utils/uploader";
import productController from "./controller/product.controller";
import orderController from "./controller/order.controller";
const router = express.Router();

router.get("/", (_req, res) => res.render("landing"));

/** MEMBER */
router.get("/member/admin", memberController.getAdmin);

router.post("/member/signup", memberController.signup);

router.post("/member/login", memberController.login);

router.post(
  "/member/logout",
  memberController.verifyAuth,
  memberController.logout,
);

router.get(
  "/member/detail",
  memberController.verifyAuth,
  memberController.getMemberDetail,
);

router.post(
  "/member/update",
  memberController.verifyAuth,
  uploader("members").single("memberImage"),
  memberController.updateMember,
);

/** PRODUCT **/
router
  .get("/product/all", productController.getProducts)
  .get(
    "/product/:id",
    memberController.retrievAuth,
    productController.getProduct,
  );

/** ORDER */
router
  .post(
    "/order/create",
    memberController.verifyAuth,
    orderController.createOrder,
  )

  .get("/order/all", memberController.verifyAuth, orderController.getMyOrders)

  .post(
    "/order/update",
    memberController.verifyAuth,
    orderController.updateOrder,
  );

export default router;
