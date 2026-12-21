import express from "express"; // const express = require("express"); nếu là CommonJS còn import là ES6 thì dùng import
import dotenv from "dotenv";
import cookieParser from "cookie-parser";

import connectDB from "./config/db.config.js";

import authRoutes from "./routes/auth-route.js"; // export default nên import dùng tên gì cũng được

dotenv.config(); // Load biến môi trường .env vào process.env (là một object chứa các biến môi trường của hệ thống)

const app = express(); // biến tc app đag tc đến kq trả về của hàm createApplication (là 1 obj có các method và thuộc tính của app Express)
const PORT = process.env.PORT || 3000; // process là một object toàn cục trong Node.js, chứa các thông tin về tiến trình hiện tại

// Middlewares
app.use(express.json()); // parse HTTP body Req có định dạng là JSON thành Obj (nếu có)
app.use(cookieParser()); // Cookie: token=eyJ...; theme=dark -> req.cookies = { token: "eyJ...", theme: "dark" } (nếu có)

// Routes
app.use("/api/auth", authRoutes);

// connectDB() xong trước rồi mới mở server lắng nghe req từ client
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
});
