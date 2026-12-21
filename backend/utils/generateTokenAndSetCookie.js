import jwt from "jsonwebtoken";

const generateTokenAndSetCookie = (res, accountId) => {
  // Mã hóa chính accountId (payload của user đó) thành 1 chuỗi JWT token bằng jwt.sign có gắn secret key từ server
  const token = jwt.sign({ accountId }, process.env.JWT_SECRET, {
    expiresIn: "7d", // hiệu lực 7 ngày.
  });

  // Đặt token vào Cooki "token", HTTP res Header Set-Cookie: token=fdJ... và trả về cho client
  res.cookie("token", token, {
    // tham số thứ 1 là tên cookie, tham số thứ 2 là giá trị cookie (JWT token mới tạo), tham số thứ 3 là các tùy chọn cookie
    httpOnly: true, // Cookie chỉ có thể được truy cập bởi server (không thể truy cập bằng JS trên trình duyệt, browser k đọc đc cookie = document.cookie) nên ngăn chặn được các cuộc tấn công XSS (Cross-Site Scripting)
    secure: process.env.NODE_ENV === "production", // Chỉ gửi cookie qua HTTPS (hoặc localhost) trong môi trường production
    sameSite: "strict", // Cookie chỉ được gửi trong chính trang web đó (1 site - ngăn chặn CSRF)
    maxAge: 7 * 24 * 60 * 60 * 1000, // Cookie có hiệu lực 7 ngày.
  });

  return token; // Trả về token để có thể sử dụng trong các trường hợp khác (ví dụ: gửi mail xác thực)
};

export default generateTokenAndSetCookie;
