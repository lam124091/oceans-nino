import express from "express";

import {
  signUp,
  verifyEmail,
  logIn,
  checkAuth,
  logOut,
  forgotPassword,
  resetPassword,
} from "../controllers/authController.js";

import verifyToken from "../middleware/verifyToken.js";

const router = express.Router();

router.get("/check-auth", verifyToken, checkAuth);

router.post("/sign-up", signUp);

router.post("/verify-email", verifyEmail);

router.post("/log-in", logIn);

router.post("/log-out", logOut);

router.post("/forgot-password", forgotPassword);

router.post("/reset-password/:token", resetPassword);

export default router;

// Trong từ điển tiếng Anh, login và logout là danh từ (noun) còn log in và log out là động từ (verb).
// không có signup hay signin chỉ có sign up và sign in (verb)
// Tuy nhiên trong cộng đồng lập trình, thường dùng login, logout, signup (danh từ) để đặt tên cho function
// (Mặc dù là function trong controller hay trong bất kỳ đâu là để chỉ hành động cụ thể, phương thức là hành vi của một lớp)
// Còn đối với API route/path thì dùng kebab-case, không quan tâm là danh hay động từ, chỉ quan tâm là bao nhiêu từ
// (Tất nhiên vẫn ưu tiên noun cho path vì HTTP method đã thể hiện hành vi rồi, ví dụ: POST /api/auth/login là hành vi login)

// Chẳng hạn nếu dùng signup thì path là signup còn nếu dùng signUp thì path là sign-up
