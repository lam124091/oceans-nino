import transporter from "../config/nodemailer.config.js";

import {
  VERIFICATION_EMAIL_TEMPLATE,
  WELCOME_EMAIL_TEMPLATE,
  PASSWORD_RESET_REQUEST_TEMPLATE,
  PASSWORD_RESET_SUCCESS_TEMPLATE,
} from "./emailTemplates.js";

const sendVerificationEmail = async (email, verificationOtp) => {
  try {
    const info = await transporter.sendMail({
      from: `"Ocean's Nino" <${process.env.EMAIL_USER}>`, // Nodemailer quy định người gửi trong prop from của sendMail()
      to: email, // Email người nhận (không dùng mảng recipient = [{ email: "<EMAIL>" }] như Mailtrap API)
      subject: "Xác thực địa chỉ Email của bạn",
      html: VERIFICATION_EMAIL_TEMPLATE.replace(
        "{verificationOtp}",
        verificationOtp,
      ),
      category: "Email Verification", // Thêm category để phân loại email trong Mailtrap (Nếu dùng Mailtrap)
    });

    console.log("Verification email sent successfully:", info.messageId);
  } catch (error) {
    console.error("Error sending verification email:", error);
    throw new Error(`Error sending verification email: ${error.message}`);
  }
};

const sendWelcomeEmail = async (email, name) => {
  try {
    const getStartedLink =
      "https://github.com/lam124091/mern-note/tree/main/frontend/src/components";

    // Thay thế các placeholder trong Template HTML
    const htmlContent = WELCOME_EMAIL_TEMPLATE.replaceAll("{{name}}", name)
      .replaceAll("{{company_name}}", "Ocean's Nino")
      .replaceAll("{{next_step_link}}", "http://localhost:5000")
      .replaceAll("{{get_started_link}}", getStartedLink)
      .replaceAll("{{onboarding_video_link}}", "http://localhost:5000");

    const info = await transporter.sendMail({
      from: `"Ocean's Nino" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "Chào mừng bạn đến với Ocean's Nino!",
      html: htmlContent,
    });

    console.log("Welcome email sent successfully:", info.messageId);
  } catch (error) {
    console.error("Error sending welcome email:", error); // debug purpose
    throw new Error(`Error sending welcome email: ${error.message}`);
  }
};

const sendPasswordResetEmail = async (email, resetPasswordLink) => {
  try {
    const htmlContent = PASSWORD_RESET_REQUEST_TEMPLATE.replaceAll(
      "{{reset_password_link}}",
      resetPasswordLink,
    ).replaceAll("{{company_name}}", "Ocean's Nino");

    const info = await transporter.sendMail({
      from: `"Ocean's Nino" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "Yêu cầu đặt lại mật khẩu",
      html: htmlContent,
      category: "Password Reset Request",
    });

    console.log("Reset password email sent successfully:", info.messageId);
  } catch (error) {
    console.error("Error sending reset password email:", error);
    throw new Error(`Error sending reset password email: ${error.message}`);
  }
};

const sendResetPasswordSuccessEmail = async (email) => {
  try {
    const htmlContent = PASSWORD_RESET_SUCCESS_TEMPLATE.replaceAll(
      "{{company_name}}",
      "Ocean's Nino",
    );

    const info = await transporter.sendMail({
      from: `"Ocean's Nino" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "Mật khẩu của bạn đã được đặt lại thành công",
      html: htmlContent,
      category: "Password Reset Success",
    });

    console.log(
      "Reset password success email sent successfully:",
      info.messageId,
    );
  } catch (error) {
    console.error("Error sending reset password success email:", error);
    throw new Error(
      `Error sending reset password success email: ${error.message}`,
    );
  }
};

export {
  sendVerificationEmail,
  sendWelcomeEmail,
  sendPasswordResetEmail,
  sendResetPasswordSuccessEmail,
};
