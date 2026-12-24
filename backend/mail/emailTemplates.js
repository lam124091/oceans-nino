const VERIFICATION_EMAIL_TEMPLATE = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Verify Your Email</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f4f4;">
  <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #222222; max-width: 600px; margin: 20px auto; background-color: #ffffff; border: 1px solid #e0e0e0; border-radius: 6px; overflow: hidden;">
    
    <div style="background-color: #4CAF50; padding: 20px; text-align: center;">
      <h1 style="color: #ffffff; margin: 0; font-size: 24px;">Verify Your Email</h1>
    </div>

    <div style="background-color: #f9f9f9; padding: 24px;">
      <p style="margin-top: 0; color: #222222;">Hello,</p>
      <p style="color: #222222;">Thank you for signing up with <strong>BALLER CONNECT</strong>! Your verification code is:</p>
      
      <div style="text-align: center; margin: 28px 0; padding: 14px; background-color: #eef9ee; border: 1px dashed #4CAF50; border-radius: 6px;">
        <span style="font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #2e7d32;">{verificationOtp}</span>
      </div>

      <p style="color: #222222;">Enter this code on the verification page to complete your registration.</p>
      <p style="color: #222222;">This code will expire in <strong>15 minutes</strong> for security reasons.</p>
      <p style="color: #444444;">If you didn't create an account with us, please ignore this email.</p>
      <p style="margin-bottom: 0; color: #222222;">Best regards,<br><strong>BALLER CONNECT Team</strong></p>
    </div>

    <div style="text-align: center; padding: 16px 20px; background-color: #ffffff; border-top: 1px solid #eeeeee; color: #666666; font-size: 12px;">
      <p style="margin: 0;">This is an automated message, please do not reply to this email.</p>
    </div>

  </div>
</body>
</html>
`;

const WELCOME_EMAIL_TEMPLATE = `
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml">

<head>
  <title></title>
  <!--[if !mso]><!-- -->
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <!--<![endif]-->
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style type="text/css">
    #outlook a { padding: 0; }
    .ReadMsgBody { width: 100%; }
    .ExternalClass { width: 100%; }
    .ExternalClass * { line-height: 100%; }
    body { margin: 0; padding: 0; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { border-collapse: collapse; mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
  </style>
  <!--[if !mso]><!-->
  <style type="text/css">
    @media only screen and (max-width:480px) {
      @-ms-viewport { width: 320px; }
      @viewport { width: 320px; }
    }
  </style>
  <!--<![endif]-->
  <link href="https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;600&display=swap" rel="stylesheet" type="text/css">
  <style type="text/css">
    @import url('https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;600&display=swap');
  </style>
  <style type="text/css">
    @media only screen and (max-width:595px) {
      .container { width: 100% !important; }
      .button { display: block !important; width: auto !important; }
    }
  </style>
</head>

<body style="font-family: 'Open Sans', Arial, sans-serif; background: #E5E5E5; margin: 0; padding: 0;">
  <table width="100%" cellspacing="0" cellpadding="0" border="0" align="center" bgcolor="#F6FAFB">
    <tbody>
      <tr>
        <td valign="top" align="center">
          <table class="container" width="600" cellspacing="0" cellpadding="0" border="0">
            <tbody>
              <!-- HEADER TITLE -->
              <tr>
                <td style="padding: 40px 20px 20px 20px; text-align: center; font-size: 21px; color: #A34B37; font-weight: bold;">
                  {{company_name}} - NỀN TẢNG KẾT NỐI NGƯỜI CHƠI BÓNG RỔ TRỰC TUYẾN
                </td>
              </tr>

              <!-- BANNER IMAGE (Khu vực chèn ảnh bên dưới Tiêu đề) -->
              <tr>
                <td align="center" style="padding: 0 0 20px 0;">
                  <img src="https://images.unsplash.com/photo-1546519638-68e109498ffc?w=600&auto=format&fit=crop" alt="Baller Connect" width="100%" style="max-width: 600px; height: auto; display: block; border-radius: 8px 8px 0 0;" />
                </td>
              </tr>

              <!-- MAIN CONTENT -->
              <tr>
                <td class="main-content" style="padding: 40px 30px; color: #000000;" bgcolor="#ffffff">
                  <table width="100%" cellspacing="0" cellpadding="0" border="0">
                    <tbody>
                      <!-- LỜI CHÀO -->
                      <tr>
                        <td style="padding: 0 0 16px 0; font-size: 18px; line-height: 150%; font-weight: bold; color: #000000;">
                          Chào mừng, {{name}}!
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 0 0 24px 0; font-size: 16px; line-height: 150%; color: #333333;">
                          Cảm ơn bạn đã chọn ứng dụng Baller Connect của chúng tôi! Chúng tôi rất vui khi có bạn cùng tham gia.
                        </td>
                      </tr>

                      <!-- PHẦN 1: KÍCH HOẠT / NEXT STEP -->
                      <tr>
                        <td style="padding: 0 0 12px 0; font-size: 16px; line-height: 150%; font-weight: 600; color: #000000;">
                          Để bắt đầu hãy bấm vào nút "Next Step" dưới đây:
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 0 0 32px 0;">
                          <a class="button" href="{{next_step_link}}" title="Next Step" style="width: 100%; background: #4C83EE; text-decoration: none; display: block; padding: 14px 0; color: #ffffff; font-size: 16px; text-align: center; font-weight: bold; border-radius: 6px;">Next Step</a>
                        </td>
                      </tr>

                      <!-- ĐƯỜNG PHÂN CÁCH GIỮA 2 PHẦN -->
                      <tr>
                        <td style="padding: 0 0 32px 0;">
                          <div style="border-top: 1px solid #E2E8F0; width: 100%;"></div>
                        </td>
                      </tr>

                      <!-- PHẦN 2: TRỢ GIÚP & SẢN PHẨM KHÁC -->
                      <tr>
                        <td style="padding: 0 0 16px 0; font-size: 15px; line-height: 150%; font-weight: 600; color: #4A5568;">
                          Nếu bạn cần bất kỳ sự trợ giúp nào, hãy kiểm tra các tài nguyên của chúng tôi:
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 0 0 12px;">
                          <a style="display: block; padding: 20px 24px; border-radius: 6px; background-color: #F8FAFC; border: 1px solid #E2E8F0; text-decoration: none;" href="{{get_started_link}}">
                            <table width="100%" cellspacing="0" cellpadding="0" border="0">
                              <tr>
                                <td style="font-size: 14px; font-weight: bold; color: #2D3748;">Note app with React</td>
                                <td align="right" style="font-size: 16px; color: #4C83EE; font-weight: bold;">→</td>
                              </tr>
                            </table>
                          </a>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 0 0 20px;">
                          <a style="display: block; padding: 20px 24px; border-radius: 6px; background-color: #F8FAFC; border: 1px solid #E2E8F0; text-decoration: none;" href="{{onboarding_video_link}}">
                            <table width="100%" cellspacing="0" cellpadding="0" border="0">
                              <tr>
                                <td style="font-size: 14px; font-weight: bold; color: #2D3748;">Trang chủ ứng dụng</td>
                                <td align="right" style="font-size: 16px; color: #4C83EE; font-weight: bold;">→</td>
                              </tr>
                            </table>
                          </a>
                        </td>
                      </tr>

                    </tbody>
                  </table>
                </td>
              </tr>

              <!-- FOOTER -->
              <tr>
                <td style="padding: 24px 0 48px; text-align: center;">
                  <span style="font-size: 13px; color: #8B949F;">© 2026 BALLER CONNECT. All rights reserved.</span>
                </td>
              </tr>

            </tbody>
          </table>
        </td>
      </tr>
    </tbody>
  </table>
</body>
</html>
`;

const PASSWORD_RESET_REQUEST_TEMPLATE = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reset Your Password</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f4f4;">
  <div style="font-family: 'Open Sans', Arial, sans-serif; line-height: 1.6; color: #222222; max-width: 600px; margin: 20px auto; background-color: #ffffff; border: 1px solid #e0e0e0; border-radius: 6px; overflow: hidden;">
    
    <div style="background-color: #4CAF50; padding: 20px; text-align: center;">
      <h1 style="color: #ffffff; margin: 0; font-size: 24px;">Password Reset</h1>
    </div>

    <div style="background-color: #f9f9f9; padding: 24px;">
      <p style="margin-top: 0; color: #222222;">Hello,</p>
      <p style="color: #222222;">We received a request to <strong>reset your password</strong> for your <strong>{{company_name}}</strong> account. If you didn't make this request, please ignore this email.</p>
      <p style="color: #222222;">To reset your password, click the button below:</p>

      <div style="text-align: center; margin: 28px 0;">
        <a href="{{reset_password_link}}" style="background-color: #4CAF50; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Reset Password</a>
      </div>

      <p style="color: #222222;">This link will expire in <strong>1 hour</strong> for security reasons.</p>
      <p style="margin-bottom: 0; color: #222222;">Best regards,<br><strong>{{company_name}}</strong></p>
    </div>

    <div style="text-align: center; padding: 16px 20px; background-color: #ffffff; border-top: 1px solid #eeeeee; color: #666666; font-size: 12px;">
      <p style="margin: 0;">This is an automated message, please do not reply to this email.</p>
    </div>

  </div>
</body>
</html>
`;

const PASSWORD_RESET_SUCCESS_TEMPLATE = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Password Reset Successful</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f4f4;">
  <div style="font-family: 'Open Sans', Arial, sans-serif; line-height: 1.6; color: #222222; max-width: 600px; margin: 20px auto; background-color: #ffffff; border: 1px solid #e0e0e0; border-radius: 6px; overflow: hidden;">
    
    <div style="background-color: #4CAF50; padding: 20px; text-align: center;">
      <h1 style="color: #ffffff; margin: 0; font-size: 24px;">Password Reset Successful</h1>
    </div>

    <div style="background-color: #f9f9f9; padding: 24px;">
      <p style="margin-top: 0; color: #222222;">Hello,</p>
      <p style="color: #222222;">We're writing to confirm that your <strong>BALLER CONNECT</strong> password has been <strong>successfully reset</strong>.</p>
      
      <div style="text-align: center; margin: 28px 0;">
        <div style="background-color: #4CAF50; color: #ffffff; width: 54px; height: 54px; line-height: 54px; border-radius: 50%; display: inline-block; font-size: 28px; font-weight: bold;">
          &#10003;
        </div>
      </div>

      <p style="color: #222222;">If you did not initiate this password reset, please <strong>contact our support team immediately</strong>.</p>
      <p style="color: #222222; margin-bottom: 8px;">For security reasons, we recommend that you:</p>
      <ul style="color: #333333; margin-top: 0; padding-left: 20px;">
        <li>Use a strong, unique password</li>
        <li>Enable two-factor authentication if available</li>
        <li>Avoid using the same password across multiple sites</li>
      </ul>
      <p style="color: #222222;">Thank you for helping us keep your account secure.</p>
      <p style="margin-bottom: 0; color: #222222;">Best regards,<br><strong>{{company_name}}</strong></p>
    </div>

    <div style="text-align: center; padding: 16px 20px; background-color: #ffffff; border-top: 1px solid #eeeeee; color: #666666; font-size: 12px;">
      <p style="margin: 0;">This is an automated message, please do not reply to this email.</p>
    </div>

  </div>
</body>
</html>
`;

export {
  VERIFICATION_EMAIL_TEMPLATE,
  WELCOME_EMAIL_TEMPLATE,
  PASSWORD_RESET_REQUEST_TEMPLATE,
  PASSWORD_RESET_SUCCESS_TEMPLATE,
};
// Còn {{company_name}} trong email template không hề liên quan đến {} trong JSX?

// PASSWORD_RESET_SUCCESS_TEMPLATE chỉ là một chuỗi văn bản (string) bình thường.
// Cố tình gõ {{company_name}} làm ký hiệu đánh dấu (placeholder)
// để sau đó dùng hàm .replaceAll("{{company_name}}", "Ocean's Nino") tìm và thay thế chuỗi đó thôi.
// Sở dĩ người ta hay dùng 2 dấu ngoặc {{ }} là theo thói quen của các template engine (như Handlebars, Mustache)
// để tránh bị trùng với dấu { } của CSS hoặc JS nằm sẵn trong chuỗi HTML.
// Đổi thành [COMPANY_NAME] hay @@@TEN_CONG_TY@@@ rồi .replaceAll() vẫn chạy bình thường.
