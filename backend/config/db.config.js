import mongoose from "mongoose";

const connectDB = async () => {
  // Do việc connect với MongoDB tùy thuộc vào tốc độ mạng nên dùng hàm bất đồng bộ để dùng await
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI); // Đợi/Tạm dừng chạy tiếp cho đến khi kết nối xong, nếu ok thì trả về obj dc tc bởi conn
    console.log(`MongoDB Connected: ${conn.connection.host}`); // obj có thuộc tính là hostname và hostaddress của MongoDB server
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1); // Nếu không kết nối được thì thoát luôn khỏi chương trình (1 là exit code with error, 0 là exit code with success)
  }
};

export default connectDB;
