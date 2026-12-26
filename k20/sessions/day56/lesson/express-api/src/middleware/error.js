import multer from "multer";
import { logger } from "../logger.js";

export const notFound = (req, res) => {
  res.status(404).json({
    message: "Không tìm thấy tài nguyên.",
  });
};

export const errorHanlder = (error, req, res, next) => {
  if (req.headersSent) return next(error);

  const status =
    error instanceof multer.MulterError ? 400 : (error.status ?? 500);
  logger.level = "error";
  if (status >= 500) {
    req.log.error({ err: error }, "Lỗi server.");
    return res.status(500).json("Có lỗi xảy ra, vui lòng thử lại sau.");
  }

  const message =
    error.code === "LIMIT_FILE_SIZE" ? "File tối đa 2MB" : error.message;
  res.status(status).json({ message });
};
