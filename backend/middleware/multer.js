import os from "os";
import multer from "multer";

const storage = multer.diskStorage({
  destination: function (req, file, callback) {
    callback(null, os.tmpdir()); // Vercel only allows writes to the temp folder; images go on to Cloudinary
  },
  filename: function (req, file, callback) {
    callback(null, file.originalname);
  },
});

const upload = multer({ storage });
export default upload;
