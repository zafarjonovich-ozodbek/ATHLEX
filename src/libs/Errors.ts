// ERROR HANDLING:
export enum HttpCode {
  OK = 200,
  CREATED = 201,
  NOT_MODIFIED = 304,
  BAD_REQUEST = 400,
  UNAUTHORIZED = 401,
  FORBIDDEN = 403,
  NOT_FOUND = 404,
  CONFLICT = 409,
  INTERNAL_SERVER_ERROR = 500,
}

export enum Message {
  SOMETHING_WENT_WRONG = "Something went wrong!",
  NO_DATA_FOUND = "No data is found!",
  PRODUCT_IMAGE_REQUIRED = "Select at least one image before creating the product.",
  INVALID_PRODUCT_GENDER = "Select Male, Female, or Unisex for Gym Wear.",
  INVALID_PRODUCT_SIZE = "Select a valid size or weight for this collection.",
  INVALID_PRODUCT_DETAILS = "Check the product details and try again.",
  DUPLICATE_PRODUCT = "A product with this name and size or weight already exists.",
  CREATE_FAILED = "Create is failed!",
  UPDATE_FAILED = "update is failed!",

  NO_MEMBER_NICK = "No member with that nickname!",
  TOKEN_CREATION_FAILED = "Token creation error",
  BLOCKED_USER = "You habe been blocked, contact the restaurant!",
  USED_NICK_PHONE = "You are inserting already used nick or number!",
  WRONG_PASSWORD = "Wrong password,  please try again!",
  NOT_AUTHENTICATED = "You are not authenticated, Please login first!",
}

class Errors extends Error {
  // classni "Errors" deb nomladik va "JavaScript" ichida 'build-in' bo'lgan "Error"ga 'extends' qildik
  public code: HttpCode;
  public message: Message;

  static standart = {
    code: HttpCode.INTERNAL_SERVER_ERROR,
    message: Message.SOMETHING_WENT_WRONG,
  };

  constructor(statusCode: HttpCode, statusMessage: Message) {
    super();
    this.code = statusCode;
    this.message = statusMessage;
  }
}

export default Errors;
