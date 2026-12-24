import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "react-hot-toast";
import { useNavigate } from "react-router-dom";

import { useAuthStore } from "../store/authStore";

const EmailVerificationPage = () => {
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const inputRefs = useRef([]);
  const navigate = useNavigate();

  const { error, isLoading, verifyEmail } = useAuthStore();

  // Hàm xử lý khi người dùng nhập OTP vào từng ô input
  const handleChange = (index, value) => {
    // Chỉ giữ lại chữ số (chặn nhập chữ cái, ký tự đặc biệt)
    const digit = value.replace(/\D/g, "");

    const newCode = [...otp];
    newCode[index] = digit;
    setOtp(newCode);

    // Nhập xong 1 số thì tự nhảy sang ô tiếp theo
    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  // Hàm xử lý khi người dùng ctrl V vào 1 ô input bất kỳ
  const handlePaste = (e) => {
    e.preventDefault(); // Chặn trình duyệt tự dán 1 ký tự vào ô đang chọn
    const pastedData = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);

    if (!pastedData) return; // Clipboard không có số nào thì bỏ qua, giữ nguyên 6 ô cũ

    const newCode = [...otp];
    for (let i = 0; i < 6; i++) {
      newCode[i] = pastedData[i] || "";
    }
    setOtp(newCode);

    const lastFilledIndex = newCode.findLastIndex((digit) => digit !== "");
    const focusIndex = lastFilledIndex < 5 ? lastFilledIndex + 1 : 5;
    inputRefs.current[focusIndex]?.focus();
  };

  // Hàm xử lý khi người dùng nhấn Backspace để xóa số trong ô input
  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1].focus();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const verificationOtp = otp.join("");

    // alert(`OTP entered: ${verificationOtp}`); // For testing purposes

    try {
      await verifyEmail(verificationOtp); // Call the API to verify the email with the OTP
      navigate("/");
      toast.success("Email verified successfully");
    } catch (error) {
      console.log(error);
    }
  };

  // Auto submit when all fields are filled
  useEffect(() => {
    if (otp.every((digit) => digit !== "")) {
      handleSubmit(new Event("submit"));
    }
  }, [otp]);

  return (
    /* Đưa motion.div ra làm thẻ bao ngoài duy nhất, bỏ div thừa */
    <motion.div
      initial={{ opacity: 0, y: -50 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="w-full max-w-md rounded-2xl bg-gray-800/50 p-8 shadow-2xl backdrop-blur-xl"
    >
      <h2 className="mb-6 text-center text-3xl font-bold bg-linear-to-r from-green-400 to-emerald-500 bg-clip-text text-transparent">
        Verify Your Email
      </h2>
      <p className="mb-6 text-center text-gray-300">
        Enter the OTP code that has been sent to your email address.
      </p>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="flex justify-between">
          {otp.map((digit, index) => (
            <input
              key={index}
              ref={(el) => (inputRefs.current[index] = el)}
              type="text"
              inputMode="numeric" // Chỉ được nhập số
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              onPaste={handlePaste}
              onFocus={(e) => e.target.select()}
              /* Đổi bg-gray-700 thành bg-gray-800/50 cho chuẩn style kính mờ */
              className="size-12 rounded-lg border-2 border-gray-600 bg-gray-800/50 text-center text-2xl font-bold text-white transition duration-200 focus:border-green-500 focus:outline-none"
            />
          ))}
        </div>
        {error && <p className="text-red-500 font-semibold mt-2">{error}</p>}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          type="submit"
          disabled={isLoading || otp.some((digit) => !digit)}
          /* v4 focus:ring-green-500/50 */
          className="w-full rounded-lg bg-linear-to-r from-green-500 to-emerald-600 px-4 py-3 
					font-bold text-white shadow-lg transition duration-200 hover:from-green-600 hover:to-emerald-700 
					focus:outline-none focus:ring-2 focus:ring-green-500/50 disabled:opacity-50"
        >
          {isLoading ? "Verifying..." : "Verify Email"}
        </motion.button>
      </form>
    </motion.div>
  );
};

export default EmailVerificationPage;
