import jwt from "jsonwebtoken";

// Authentication không bắt buộc (dùng cho route public có thể nhận diện user nếu đã login)
const optionalVerifyToken = (req, res, next) => {
  const token = req.cookies?.token;
  if (!token) return next();

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.accountId = decoded.accountId;
  } catch {
    // Token sai/hết hạn thì bỏ qua, coi như khách chưa đăng nhập
  }

  return next();
};

export default optionalVerifyToken;
