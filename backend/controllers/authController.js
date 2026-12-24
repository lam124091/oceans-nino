import crypto from "crypto";
import bcrypt from "bcryptjs";

import {
  sendPasswordResetEmail,
  sendResetPasswordSuccessEmail,
  sendVerificationEmail,
  sendWelcomeEmail,
} from "../mail/emails.js";
import Account from "../models/account.model.js";
import User from "../models/user.model.js";
import generateTokenAndSetCookie from "../utils/generateTokenAndSetCookie.js";

const checkAuth = async (req, res) => {
  try {
    // Tìm account từ cái accountId lấy từ token lên, token của thằng nào thì lấy accountId của thằng đó
    const account = await Account.findById(req.accountId);
    if (!account) {
      return res
        .status(401)
        .json({ success: false, message: "Unauthorized - Account not found" });
    }

    const user = await User.findOne({ accountId: account._id });
    res.status(200).json({
      success: true,
      account,
      user,
    });
  } catch (error) {
    console.error("Error checking auth:", error);
    res.status(500).json({
      success: false,
      message: "An error occurred while checking authentication",
    });
  }
};

const signUp = async (req, res) => {
  const { email, password, name } = req.body; // const email = req.body.email;

  try {
    if (!email || !password || !name) {
      return res
        .status(400)
        .json({ success: false, message: "All fields are required" });
    } // nếu if có 1 return và return ngắn thì ghi cùng dòng, nếu dài thì dùng { } rồi tí ctrls là tự format

    const accountAlreadyExists = await Account.findOne({ email }); // Đã tương tác với DB là sẽ thông qua Internet nên phải dùng await để chờ kết quả

    if (accountAlreadyExists) {
      return res
        .status(409)
        .json({ success: false, message: "Account already exists" });
    }

    // I. Nếu thỏa hết dk thì tạo account mới, tuy nhiên khi lưu pass vào DB thì phải hash pass trước (để bảo mật)
    const hashedPassword = await bcrypt.hash(password, 10); // 10 là số lần hash (salt rounds), càng cao thì càng bảo mật nhưng tốn thời gian
    const emailVerificationOtp = Math.floor(
      100000 + Math.random() * 900000,
    ).toString(); // Tạo token xác thực email (6 chữ số ngẫu nhiên) gửi về client, email
    const emailVerificationOtpExpiresAt = new Date(
      Date.now() + 24 * 60 * 60 * 1000,
    ); // Tạo thời gian hết hạn cho token xác thực email (24 giờ từ thời điểm tạo token - lúc người dùng bấm nút đăng ký) gửi về client

    const account = new Account({
      email,
      password: hashedPassword, // account.password = hashedPassword;
      emailVerificationOtp,
      emailVerificationOtpExpiresAt,
    });
    await account.save(); // Lưu account vào DB (await để chờ mongoose lưu xong account vào DB)

    // II. Có account._id rồi thì tạo và lưu User của account này (rollback xóa Account nếu bước tạo User fail)
    const user = new User({
      accountId: account._id, // account._id là ObjectId của obj Account mà biến tc account vừa tạo đag tc tới
      name,
    });
    try {
      await user.save();
    } catch (userError) {
      await Account.findByIdAndDelete(account._id);
      throw userError;
    }

    // IV. Gửi mail xác thực email
    // Nếu cố tình không đợi (không await) mà chạy res 200 về cho client mà thực tế k gửi dc mail thì kq trả về và kq thực tế sẽ khác nhau
    await sendVerificationEmail(email, emailVerificationOtp);

    // V. Loại các trường bảo mật rồi mới gửi về client, cụ thể:
    // res.status(201).json({
    //     success: true,
    //     message: "User registered successfully. Please check your email to verify your account.",
    //     user: {
    //         ...user._doc,   // user (blue) đag tc đến obj hiện tại (được tạo bằng mongoose) đang chạy chtr ở đây là đang đăng ký tk
    //                         // thì obj này có prop+value của nó, các phương thức của mongoose (save(), findOne(), validate(), toObject())
    //                         // các thuộc tính quản lý trạng thái (isNew, isModified, isSelected, isDeleted, isInit, _doc)
    //                         // user._doc là obj nội bộ (_doc là thuộc tính nội bộ của Mongoose)
    //                         // chứa dữ liệu của Document nên có thể dùng ... để bóng tách từng prop trong obj user._doc ra,
    //                         //  rồi bỏ vào obj mới này, tuy nhiên cách này đã lấy thuộc tính nội bộ của mongoose nên không an toàn (_doc)
    //                         // có thể bị thay đổi trong các phiên bản mongoose khác nhau
    //         password: undefined, // Không gửi password về client (undefined sẽ không được gửi về client)
    //     }
    // })

    // 5.1 Tại sao phải đưa về Obj JS thuần (plain JS object)
    // Model Account bên kia đang tạo ra Collection (const Account = mongoose.model("Account", accountSchema);)
    // Biến Account đang tham chiếu tới cả cái Collection accounts này cho nên nó có
    // các phương thức của Collection (Account.findOne(), Account.findById(), Account.deleteMany() ...)
    // => Khi ta tạo 1 instance account của Account thì biến này đag tc tới một Mongoose Document (1 bản ghi) trong Collection accounts
    // Cho nên nó có các phương thức của Document (account.save(), account.validate(), account.toObject() ...)
    // và các thuộc tính quản lý trạng thái của Document (account.isNew, account.isModified, ...)
    // => Nên ta cần đưa cái Mongoose Document này về Obj JS thuần (plain JS object) bằng account.toObject()

    // 5.2 Loại bỏ các trường nhạy cảm ntn?
    // password: _ là cú pháp Object Destructuring (ES6)
    // để lấy ra prop password của obj (đc tc bởi account) và gán vào biến _ (đ xài biến này nữa)
    // (_ = account.password (cụ thể hơn là const _ = account.toObject().password))

    // Nếu vậy thì phải ghi chung một ngoặc, không thể tách ra làm 2 dòng
    // kiểu const _ = obj.password rồi sau đó mới const { ...conLai } = obj được.
    // Vậy thì const {} mà bên trái dấu = nghĩa là Destructuring (Bóc tách)
    // bên phải dấu = nghĩa là tọa obj mới (const user = { password: "123" };)

    // Cú pháp ...accountWithoutPassword (Rest Operator của ES6) nó làm những việc như sau:
    // nó thực sự tạo ra một obj mới (được tc bởi accountWithoutPassword)
    // các thuộc tính của obj này được tạo ra từ việc copy toàn bộ thuộc tính trừ các thuộc tính đã được bóc tách ra trước đó
    // Nghĩa là nó nhân bản toàn bộ các biến tham chiếu (thuộc tính - key)
    // của obj gốc vào cái obj mới trên Heap và tham chiếu tới giá trị gốc.

    // Như đã biết tất cả các kiểu dữ liệu (data type) trong JS đều là reference type trừ smi
    // (Engine không cấp phát vùng nhớ riêng để các biến tc trỏ tới nữa,
    // mà nhúng thẳng giá trị số vào bên trong con trỏ của từng biến luôn.)
    // Nhưng riêng các thằng string, number, boolean (và 4 thằng kia) đều là bất biến
    // Nghĩa là khi gán cho nó giá trị mới thì nó không ghi đè lên vùng nhớ cũ
    // mà bắt buộc phải tạo ra vùng nhớ mới chứa giá trị mới
    // Thế mới hiểu, tại sao nó tham chiếu obj (Collection) thì 1 trong 2 thằng
    // đổi giá trị thuộc tính trên Heap thì thằng kia cũng đổi theo
    // Thực chất là nó không hề đổi mà thằng kia đổi và thằng này thì tham chiếu tới
    // Còn tại sao bọn kia cũng là biến tham chiếu nhưng không đổi
    // mặc dù là cùng tham chiếu chung tới giá trị của thuộc tính?
    // Chính là vì nó bất biến như đã phân tích từ trước
    // Nó thật sự tham chiếu chung vì chỉ copy thuộc tính chứ không phải value
    // Đặt các thuộc tính đó vào obj mới, lần lượt cho tham chiếu đến giá trị gốc tương ứng
    // Khi giá trị thuộc tính của obj mới thay đổi thì nó buộc
    // phải tạo ra vùng nhớ mới chứa giá trị mới chứ không được ghi đè lên vùng nhớ cũ
    // Đó là lí do tại sao thằng mới thay đổi không ảnh hưởng tới thằng gốc
    // const { password: _, ...accountWithoutPassword } = account.toObject();

    // 5.3 Cách này thì tác động thẳng lên obj gốc, xóa các trường nhạy cảm đi
    // const safeAccount = account.toObject();
    // delete safeAccount.password;

    res.status(201).json({
      success: true,
      message:
        "Account registered successfully. Please check your email to verify your account.",
      // Truyền 2 thẳng doc account và user, res.json() gọi JSON.stringify() rồi kích hoạt JSON.transform
      account, // account: accountWithoutPassword, nếu dùng cách 2
      user,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const verifyEmail = async (req, res) => {
  const { verificationOtp } = req.body; // const verificationOtp = req.body.verificationOtp;

  try {
    // I. Tìm account có mã otp trùng với mã otp mà người dùng gửi lên, nếu có thì phải chưa hết hạn
    const account = await Account.findOne({
      emailVerificationOtp: verificationOtp,
      emailVerificationOtpExpiresAt: { $gt: new Date() },
    });

    if (!account) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired verification code",
      });
    }

    // II. Nếu tìm thấy xác thực email thành true và xóa luôn mã otp cũng như thời gian của nó khỏi doc
    account.isEmailVerified = true;
    account.emailVerificationOtp = undefined;
    account.emailVerificationOtpExpiresAt = undefined;
    await account.save();

    // III. Tạo token và đặt vào cookie (lúc này mới chính thức cho đăng nhập)
    generateTokenAndSetCookie(res, account._id);

    // IV. Tìm tên User tương ứng để truyền vào email chào mừng
    const user = await User.findOne({ accountId: account._id });
    await sendWelcomeEmail(account.email, user?.name);

    res.status(200).json({
      success: true,
      message: "Email verified successfully. Welcome to BALLER CONNECT!",
      account,
      user, // trả luôn user cho frontend tiện hiển thị giống bên logIn
      // account: {
      //   ...account.toObject(), // Chuyển obj mongoose thành plain JS obj rồi spread để bóc tách từng prop của obj này ra cho vào obj mới
      //   password: undefined, // Không gửi password về client
      // },
    });
  } catch (error) {
    console.error("Error verifying email:", error);
    res.status(500).json({
      success: false,
      message: "An error occurred while verifying email",
    });
  }
};

const logIn = async (req, res) => {
  const { email, password: rawPassword } = req.body; // email = req.body.email; rawPassword = req.body.password;

  try {
    // 1. Kiểm tra xem có account với email này không, nếu có thì lấy luôn password lên Server để tí kiểm tra psw Account.findOne({ email: email })
    // email 1 là tên field trong MongoDB, email 2 là biến email lấy từ req.body
    const account = await Account.findOne({ email }).select("+password");

    if (!account)
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });

    // 2. Nếu có account với email này thì kiểm tra tiếp psw xem có đúng không
    const isPasswordValid = await bcrypt.compare(rawPassword, account.password);

    if (!isPasswordValid)
      return res
        .status(401)
        .json({ success: false, message: "Invalid email or password" });

    // 3. Xác thực người dùng xong thì kiểm tra xem email đã xác thực chưa
    if (!account.isEmailVerified) {
      return res.status(403).json({
        success: false,
        code: "EMAIL_NOT_VERIFIED", // Phân biệt với 403 banned account, 403 chưa đủ quyền truy cập (role)
        message: "Email not verified. Please verify your email first.",
      });
    }

    // 4. Nếu đúng hết thì kiểm tra xem account có bị khóa không -> Chắc đưa lên đầu đi
    // if (account.isLocked) {
    //   return res.status(403).json({
    //     success: false,
    //     message:
    //       "Your account has been locked. Please contact support for assistance.",
    //   });
    // }

    // 5. Nếu đúng hết thì cho đăng nhập, tao token từ chính account._id của thằng đang muon đăng nhập và đặt trong Cookie
    generateTokenAndSetCookie(res, account._id);

    // Set lại value cho thời điểm đăng nhập lần cuối là ngay bây giờ
    account.lastLoginAt = new Date();
    await account.save();

    // const { password: _, ...userWithoutPassword } = account.toObject();

    // Lay luon user de hien thong tin ra trang chu vdu user_name o goc phai, thay vi chay them 1API nua
    const user = await User.findOne({ accountId: account._id });

    res.status(200).json({
      success: true,
      message: "Đăng nhập thành công",
      account,
      user,
    });
  } catch (error) {
    console.error("Error logging in:", error); // dev dưới local thì dùng clg hoặc cnosole.error(), còn prod thì dùng logger (winston, morgan, bunyan) để log ra file
    res.status(400).json({ success: false, message: error.message });
  }
};

const logOut = async (_, res) => {
  // Xóa cookie chứa token (JWT) trên trình duyệt client,
  // Tên cookie phải trùng với tên cookie mà đã đặt trong hàm generateTokenAndSetCookie() (res.cookie("token", token, ...))
  res.clearCookie("token");
  res.status(200).json({ success: true, message: "Logged out successfully" });
};

const forgotPassword = async (req, res) => {
  const { email } = req.body;

  try {
    const account = await Account.findOne({ email });

    if (!account)
      return res
        .status(400)
        .json({ success: false, message: "Không tồn tại người dùng" });

    // Có tk thật thì bắt đầu rs mk, đầu tiên là tạo token
    const resetPasswordToken = crypto.randomBytes(20).toString("hex");
    const resetPasswordTokenExpiresAt = new Date(
      Date.now() + 1 * 60 * 60 * 1000,
    ); // 1 hours from người dùng gửi req

    account.resetPasswordToken = resetPasswordToken;
    account.resetPasswordTokenExpiresAt = resetPasswordTokenExpiresAt;
    await account.save();

    // Gửi email chứa button rs pw, có thể gửi kèm token đó vào đây
    // Nhưng chỉ cần bấm nút được gửi về email của mình là tự động có token đúng trên URL rồi
    // Không cần phải tự gõ mã xác thực email này là của mình như lúc đăng ký tk nữa
    // vì email đã tồn tại trong hệ thống rồi, đã xác thực rồi
    // Nên là gửi kèm URL luôn, tí nữa bấm btn Xác nhận mk mới là tự động lấy thẳng token này luôn.
    await sendPasswordResetEmail(
      account.email, // Truyền email vào để hàm gửi biết gửi tới hộp thư nào
      `${process.env.CLIENT_URL}/reset-password/${resetPasswordToken}`, // `http://localhost:5173/reset-password/${resetPasswordToken}`
    );

    res.status(200).json({
      success: true,
      message: "Password reset link sent to your email",
    });
  } catch (error) {
    console.error("Error occurred while sending reset password email:", error);
    res.status(500).json({
      success: false,
      message: "An error occurred while sending reset password email",
    });
  }
};

const resetPassword = async (req, res) => {
  // Lấy vé xác nhận và mật khẩu muốn đổi gửi lên
  // Lấy token từ URL params (reset-password/:token)
  // params là một thuộc tính của req (req.params) chứa các tham số trong URL (params cũng là obj chứa các tham số)
  // ví dụ: /reset-password/abc123 thì req.params = { accessToken: "abc123" }
  const { token } = req.params;
  const { password } = req.body;

  try {
    // Tìm account từ cái token hợp lệ này (chính là thằng đang muốn đổi mk)
    const account = await Account.findOne({
      resetPasswordToken: token,
      resetPasswordTokenExpiresAt: { $gt: Date.now() },
    }).select("+resetPasswordToken +resetPasswordTokenExpiresAt");

    if (!account)
      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset password token",
      });

    // Có tồn tại account có token hợp lệ (đang muốn đổi mk) thì đổi mk mới (mk được hash)
    const hashedPassword = await bcrypt.hash(password, 12);
    account.password = hashedPassword;
    account.resetPasswordToken = undefined;
    account.resetPasswordTokenExpiresAt = undefined;
    await account.save();

    // Đổi pw thành công thì gửi mail cho họ biết
    await sendResetPasswordSuccessEmail(account.email);

    res
      .status(200)
      .json({ success: true, message: "Password reset successfully" });
  } catch (error) {
    console.error("Error occurred while resetting password:", error);
    res.status(500).json({
      success: false,
      message: "An error occurred while resetting password",
    });
  }
};

export {
  signUp,
  verifyEmail,
  logIn,
  checkAuth,
  logOut,
  forgotPassword,
  resetPassword,
};
