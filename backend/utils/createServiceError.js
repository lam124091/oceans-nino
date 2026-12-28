// Tạo lỗi nghiệp vụ trong Service (404 “Team not found” or 409 “Already a member”)
const createServiceError = (message, statusCode, code) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  if (code) error.code = code;
  return error;
};

export default createServiceError;
