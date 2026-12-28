import jwt from "jsonwebtoken";

// Authentication: Xac thuc nguoi dung dang nhap chua/co token hop le hay khong
const verifyToken = (req, res, next) => {
  // Lấy Cookie chứa JWT token đã đưa về cho Fe lúc signUp/logIn
  const token = req.cookies.token;

  // Neu khong co Cookie này thi trả về sai (No token provided là chuẩn chug của Be)
  if (!token)
    return res.status(401).json({
      success: false,
      message: "Unauthorized - No token provided",
    });

  try {
    // Neu co thi giai ma token xem signature co giong voi jwt_secret khong
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Giong thi gan accountId cua token nay vao req de ti thang checkAuth() lay ra truy van thong tin ca nhan
    req.accountId = decoded.accountId;
    next();
  } catch (error) {
    // Phân biệt lỗi do token (401) với lỗi sập server (500)
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError"
    ) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized - Invalid or expired token",
      });
    }

    console.log("Error in verifyToken:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

export default verifyToken;

// Frontend
//   │
//   │ GET /api/auth/check-auth
//   ▼
// Browser tự đính kèm:
// Cookie: token=JWT
//   │
//   ▼
//   Be
//   │
//   ▼
// cookieParser()
//   │
//   ▼
// req.cookies = {
//     token: "JWT", otherCookieName: "concac", ...
// }
//   │
//   ▼
// Đưa Cookie chứa JWT cho verifyToken() để xác minh -> Đúng thì đưa accountId tí truyền cho Auth, Sai thì COOK
// 	 │
//   ▼
// check-auth controller
//   │
//   ▼
// Vào trang Home kèm Thông tin cá nhân vì đã qua verifyToken() nghĩa là người dùng đã đăng nhập và token còn hạn rồi
// (Sau này tắt đi mở lại vẫn còn là do Cookie&Toke còn hợp lệ, còn hạn
// Hết hạn thì tự động refreshToken nên cảm giác đăng nhập 1 lần
// là mãi mãi không cần đăng nhập lại để tạo token mới)
