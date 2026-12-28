// Dùng trong các middleware / controller để bắt lỗi rồi chuyển thành HTTP response JSON
// Service → createServiceError(...) → throw
// Controller → catch(error) → sendErrorResponse(res, error) → HTTP response
const sendErrorResponse = (res, error, logLabel = "Request error:") => {
  // Bắt lỗi mongoose validation, cast, duplicate key
  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "Duplicate data",
    });
  }

  const statusCode = error.statusCode || 500;
  if (statusCode >= 500) {
    console.error(logLabel, error);
  }
  return res.status(statusCode).json({
    success: false,
    message: error.message || "Internal server error",
  });
};

export default sendErrorResponse;
