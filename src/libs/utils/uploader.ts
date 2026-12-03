/** FILE YUKLASH UCHUN */

import path from "path";
import fs from "fs";
import multer from "multer";
import { v4 } from "uuid";

/* MULTER IMAGE UPLOADER */
function getTargetImageStorage(address: any) {
  return multer.diskStorage({
    destination: function (req, file, cb) {
      const destination = path.resolve(process.cwd(), "uploads", address);
      fs.mkdirSync(destination, { recursive: true });
      cb(null, destination);
    },
    filename: function (req, file, cb) {
      console.log(file);
      const extension = path.parse(file.originalname).ext; // file'ni nomini
      const random_name = v4() + extension; // o'zgartirib yuklash uchun
      cb(null, random_name);
    },
  });
}

type UploaderOptions = {
  imagesOnly?: boolean;
};

// makeUploader: function > create "multer obj"
const makeUploader = (address: string, options: UploaderOptions = {}) => {
  const storage = getTargetImageStorage(address);
  return multer({
    storage,
    fileFilter: options.imagesOnly
      ? (_req, file, callback) => {
          if (file.mimetype.startsWith("image/")) callback(null, true);
          else callback(new Error("Only image files can be uploaded."));
        }
      : undefined,
  }); // qayerga file yuklab berishini korsatyapmiz(tepadagi storage)
};

export default makeUploader;
