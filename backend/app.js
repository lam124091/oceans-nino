import cookieParser from "cookie-parser";
import cors from "cors";
import dotenv from "dotenv";
import express from "express"; // const express = require("express"); nếu là CommonJS còn import là ES6 thì dùng import

import connectDB from "./config/db.config.js";
import adminRoute from "./routes/admin-route.js";
import authRoutes from "./routes/auth-route.js"; // export default nên import dùng tên gì cũng được
import bookingRoute from "./routes/booking-route.js";
import courtReviewRoute from "./routes/court-review-route.js";
import courtRoutes from "./routes/court-route.js";
import matchRoutes from "./routes/match-route.js";
import notificationRoutes from "./routes/notification-routes.js";
import paymentRoute from "./routes/payment-route.js";
import playerReviewRoute from "./routes/player-review-route.js";
import playerRoutes from "./routes/player-route.js";
import postRoutes from "./routes/post-routes.js";
import practiceRoutes from "./routes/practice-route.js";
import promotionRoute from "./routes/promotion-route.js";
import teamRequestRoutes from "./routes/team-request-route.js";
import teamRoutes from "./routes/team-route.js";
import wishlistRoute from "./routes/wishlist-routes.js";

dotenv.config(); // Load biến môi trường .env vào process.env (là một object chứa các biến môi trường của hệ thống)

const app = express(); // biến tc app đag tc đến kq trả về của hàm createApplication (là 1 obj có các method và thuộc tính của app Express)
const PORT = process.env.PORT || 3000; // process là một object toàn cục trong Node.js, chứa các thông tin về tiến trình hiện tại

// Middlewares
// CORS configuration
const corsOptions = {
  origin: "http://localhost:5173", // Cho phép origin này (origin của Fe) gửi request đến server
  // methods: ["GET", "POST", "PUT", "DELETE"], // Cho phép các phương thức này gửi request đến server
  credentials: true, // Cho phép gửi cookie
};
app.use(cors(corsOptions));
app.use(express.json()); // parse HTTP body Req có định dạng là JSON thành Obj (nếu có)
app.use(cookieParser()); // parse Cookie: token=eyJ...; theme=dark thành req.cookies = { token: "eyJ...", theme: "dark" } (nếu có)

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/players", playerRoutes);
app.use("/api/courts", courtRoutes);
app.use("/api/promotions", promotionRoute);
app.use("/api/bookings", bookingRoute);
app.use("/api/payments", paymentRoute);
app.use("/api/teams", teamRoutes);
app.use("/api/team-requests", teamRequestRoutes);
app.use("/api/practices", practiceRoutes);
app.use("/api/matches", matchRoutes);
app.use("/api/wishlists", wishlistRoute);
app.use("/api/admin", adminRoute);
app.use("/api/court-reviews", courtReviewRoute);
app.use("/api/player-reviews", playerReviewRoute);
app.use("/api/posts", postRoutes);
app.use("/api/notifications", notificationRoutes);

// connectDB() xong trước rồi mới mở server lắng nghe req từ client
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
});
