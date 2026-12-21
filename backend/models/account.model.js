import mongoose from "mongoose";

const hideSensitiveFields = (_, ret) => {
  delete ret.password; // Luôn ẩn dù dev hay prod cũng không cần nhìn chuỗi hash
  // delete ret.emailVerificationOtp;
  // delete ret.emailVerificationOtpExpiresAt;
  // delete ret.resetPasswordToken;
  // delete ret.resetPasswordTokenExpiresAt;
  return ret;
};

const accountSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true, // Chuyển email thành chữ thường để tránh trùng lặp do khác chữ hoa/chữ thường
      trim: true,
    },
    password: {
      type: String,
      required: true,
      select: false, // Mặc định không trả về khi query (find, findOne, findById)
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ["pending", "active", "suspended", "banned"],
      default: "active", // Tạm để active để không vướng logic của tutorial
    },
    roleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Role",
      default: null,
    },
    // Mới đăng ký chưa đăng nhập thì lastLoginAt sẽ là null, lỡ họ bỏ ngang ở màn OTP và không quay lại thì sao
    // Còn đăng nhập lần đầu thì lastLoginAt sẽ được cập nhật thành thời điểm đó, và cứ mỗi lần đăng nhập thì lastLoginAt sẽ được cập nhật lại
    lastLoginAt: {
      type: Date,
      default: null,
    },
    emailVerificationOtp: {
      type: String, // Mã OTP xác thực email
      select: false,
    },
    emailVerificationOtpExpiresAt: {
      type: Date, // OTP, API, URL, ID thì gg style guide kk chỉ viết hoa chữ đầu tiên
      select: false,
    },
    resetPasswordToken: {
      type: String,
      select: false,
    },
    resetPasswordTokenExpiresAt: {
      type: Date,
      select: false,
    },
  },
  {
    timestamps: true, // Tự động thêm createdAt và updatedAt vào mỗi document
    toJSON: {
      transform: hideSensitiveFields,
    },
  },
);

const Account = mongoose.model("Account", accountSchema);

export default Account;

// Nếu dự án phát triển lớn hơn và có nhiều loại token (ví dụ: Refresh Token, Device Token, OTP SMS),
// Lúc đó có thể tách ra một collection riêng tên là Token chứa userId, token, type, expiresAt.
// (userId sẽ ref đến _id của User chính là ObjectId của document trong collection User)

//----------------------------------------------------------------------------//

// I. Trường KHÔNG NÊN để default

// 1. Thông tin bắt buộc phải do người dùng nhập: email, password, username...
// Những trường này cần dùng required: true.

// 2. Các trường Token/OTP:
// Token là dữ liệu "ngắn hạn" (chỉ xuất hiện khi có sự kiện gửi mail, xong việc là biến mất).
// Viết resetPasswordToken: String đã tự động coi giá trị ban đầu là undefined (không tồn tại trong document cho đến khi được gán)
// và xóa hẳn nó (undefined) khi đã xác thực xong.

// II. Trường NÊN để default
// Nếu dữ liệu đó có một trạng thái ban đầu cố định khi vừa tạo tài khoản thì mới dùng default.

// Trạng thái ban đầu của tài khoản: isActive: { type: Boolean, default: false } (mới đăng ký thì chưa kích hoạt).

// Phân quyền người dùng: role: { type: String, default: 'user' } (đăng ký mặc định là user thường, không phải admin).

// Số lượng/Giá trị khởi tạo: viewCount: { type: Number, default: 0 }, points: { type: Number, default: 0 }.

// Trường thời gian dạng mốc: lastLogin: { type: Date, default: null } (chưa đăng nhập lần nào).

//----------------------------------------------------------------------------//

// const userSchema = new mongoose.Schema({
//     email: {
//         type: String,
//         required: true,
//         unique: true
//     },

//     passwordHash: {
//         type: String,
//         required: true
//     },

//     role: {
//         type: String,
//         enum: ["PLAYER", "ADMIN"],
//         default: "PLAYER"
//     },

//     status: {
//         type: String,
//         enum: ["ACTIVE", "BLOCKED"],
//         default: "ACTIVE"
//     }
// }, {
//     timestamps: true
// });

// use ref
// const playerSchema = new mongoose.Schema({
//     userId: {
//         type: mongoose.Schema.Types.ObjectId,
//         ref: "User",
//         required: true,
//         unique: true
//     },

//     name: {
//         type: String,
//         required: true
//     },

//     position: String,

//     skillLevel: String,

//     bio: String,

//     avatar: String
// });
