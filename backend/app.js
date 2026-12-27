import cookieParser from "cookie-parser";
import cors from "cors";
import dotenv from "dotenv";
import express from "express"; // const express = require("express"); nếu là CommonJS còn import là ES6 thì dùng import

import connectDB from "./config/db.config.js";
import authRoutes from "./routes/auth-route.js"; // export default nên import dùng tên gì cũng được

import courtRoutes from "./routes/court-route.js";
import playerRoutes from "./routes/player-route.js";
import promotionRoute from "./routes/promotion-route.js";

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

// connectDB() xong trước rồi mới mở server lắng nghe req từ client
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
});
