import mongoose from "mongoose";

import { USER_GENDERS } from "../constants/enums.js";
import addressSchema from "./schemas/address.schema.js";

const userSchema = new mongoose.Schema(
  {
    accountId: {
      // không embed cả Account vào để không lộ hashPass, ...
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
      required: true,
      unique: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    dateOfBirth: {
      type: Date,
      default: null,
    },
    phone: {
      type: String,
      trim: true,
      unique: true,
      sparse: true, // Cho phép nhiều user chưa cập nhật SĐT (null/undefined)
    },
    avatar: {
      type: String,
      default: null,
    },
    gender: {
      type: String,
      enum: USER_GENDERS,
      default: null,
    },
    address: {
      type: addressSchema,
      default: null, // Mới đăng ký thì chưa có địa chỉ thì address sẽ là null
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

// Tự động tính tuổi từ dateOfBirth khi trả dữ liệu ra API (user.toJSON() hoặc JSON.stringify(user)), không lưu cứng vào DB
userSchema.virtual("age").get(function () {
  if (!this.dateOfBirth) return null;

  const today = new Date();
  const dob = new Date(this.dateOfBirth);

  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth(); // Tính chênh lệch tháng giữa ngày hiện tại và ngày sinh

  // Nếu tháng hiện tại nhỏ hơn tháng sinh hoặc cùng tháng nhưng ngày hiện tại nhỏ hơn ngày sinh thì giảm 1 tuổi
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age;
});

const User = mongoose.model("User", userSchema);
export default User;

// const u = new User({ accountId: "65f1...", name: "  Lâm  " }),
// luồng chạy đi thẳng vào hàm dựng dòng mongoose.model("User", userSchema). Quá trình diễn ra trên RAM:

// Tạo vỏ Document trên RAM: User là class kế thừa từ mongoose.Document.
// Từ khóa new cấp phát một object rỗng trên bộ nhớ RAM và nạp toàn bộ cấu hình của userSchema vào object đó.

// Tự sinh _id: Ngay lúc này (chưa hề đụng tới DB), Mongoose tự tạo một mã ObjectId mới và gán sẵn vào u._id.

// Quét từng field trong userSchema để khớp dữ liệu:

// Field có truyền vào (accountId, name): Mongoose tự ép kiểu (Cast) và chạy các bộ lọc sơ cấp.
// Ví dụ: accountId đang là String sẽ bị ép thành mongoose.Types.ObjectId; name có trim: true nên tự động bị cắt khoảng trắng thành "Lâm".

// Field không truyền vào (dateOfBirth, avatar, gender, address): Nó nhìn vào default trong schema và tự điền null vào.
// Riêng phone không khai báo default nên bị bỏ trống (undefined).

// Field lạ (truyền dư trường không có trong userSchema): Mongoose tự động vứt bỏ, không nhét vào object u.

// Móc sẵn hàm virtual("age"): Hàm tính tuổi được gắn vào prototype của object u.
// Nếu ngay dòng dưới bạn console.log(u.age), hàm get() bên userSchema sẽ chạy tức thì và trả về null (vì dateOfBirth đang là null).

// Trả object u về cho biến bên file gọi: Hàm dựng kết thúc.

// Kết thúc 5 bước trên, dữ liệu vẫn nằm 100% trên RAM, chưa hề kiểm tra luật required hay enum,
// và MongoDB chưa biết gì cả. Chỉ khi bạn gọi tiếp await u.save(), Mongoose mới chạy validate (required, enum),
// tự gắn createdAt + updatedAt, rồi mới bắn lệnh ghi xuống MongoDB.

// Khi JS Engine (V8 của Node.js) chạy tới dòng const u = new User(...), nó thực hiện đúng 4 bước tuần tự:
// JS Engine chạy tới dòng này thì xin một vùng nhớ động trên Heap và tạo ngay một object rỗng {} nằm tại đó.
// trong JavaScript diễn ra gộp chứ không tách rời: cấp phát vùng nhớ trên Heap và tạo object rỗng
// theo tư duy C++/Java của bạn: toán tử new vừa cấp phát Heap vừa đẻ ra cái vỏ rỗng,
// sau đó hàm User(...) mới nhảy vào điền ruột cho cái vỏ đó.

// 1. Cấp phát Heap & tạo object rỗng {}: JS Engine xin một vùng nhớ động trên Heap và tạo ngay một object rỗng {} nằm tại đó.

// 2. Nối Prototype: Nó gắn liên kết ngầm ([[Prototype]]) của object rỗng vừa tạo trỏ tới User.prototype
// (nhờ bước này mà lát sau u mới gọi được .save() hay .age).

// 3. Chạy thân hàm dựng User (bind this): Lúc này code bên trong constructor User mới bắt đầu chạy.
// Nó ép từ khóa this trỏ thẳng vào cái object rỗng trên Heap ở bước 1, rồi mới nhồi dữ liệu vào (this._id = ..., this.name = ...).

// 4. Trả địa chỉ về Stack: Hàm dựng chạy xong, địa chỉ vùng nhớ trên Heap được trả về và lưu vào biến tham chiếu u nằm trên Stack.

// Nếu ghép 2 góc nhìn (JS Engine bên dưới và logic của Mongoose bên trên) lại thì chúng khớp 1-1 như sau:
// JS Engine tạo {} trên Heap + nối Prototype -> Tương ứng với việc tạo vỏ Document và có sẵn hàm virtual("age")
// (vì Mongoose đã gắn sẵn các virtual vào User.prototype từ lúc chạy dòng mongoose.model(...)).

// JS Engine chạy thân hàm dựng User (gán this = {}) -> Chính là lúc code bên trong Mongoose chạy:
// đầu tiên nó gán this._id = new ObjectId(), sau đó chạy vòng lặp quét từng field trong userSchema để ép kiểu,
// trim, điền default, và gán vào this.<tên_field>.

// JS Engine trả địa chỉ vùng nhớ trên Heap về Stack -> Biến u ở file gọi nhận được tham chiếu trỏ tới object hoàn chỉnh đó.

// TÓM LẠI
// lệnh new chỉ mới cấp phát vùng nhớ động trên RAM và tạo object rỗng, chưa hề đụng tới DB.
// muốn lưu thật xuống MongoDB thì nhớ gọi thêm await u.save()
// (hoặc lười thì dùng thẳng hàm static: await User.create({ name: "Nguyễn Văn A", ... }) cho gọn một dòng).
