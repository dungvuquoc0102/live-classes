// src/middleware/error.js
import multer from "multer";

export const notFound = (req, res) => {
  res.status(404).json({ message: "Không tìm thấy tài nguyên." });
};

export const errorHandler = (error, req, res, next) => {
  if (res.headersSent) return next(error);

  const status =
    error instanceof multer.MulterError ? 400 : (error.status ?? 500);

  if (status >= 500) {
    req.log.error({ err: error }, "Lỗi server.");
    return res
      .status(500)
      .json({ message: "Có lỗi xảy ra, vui lòng thử lại sau." });
  }

  const message =
    error.code === "LIMIT_FILE_SIZE" ? "File tối đa 2MB" : error.message;
  res.status(status).json({ message });
};
