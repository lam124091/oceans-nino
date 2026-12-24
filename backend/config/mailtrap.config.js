import dotenv from "dotenv";
import { MailtrapClient } from "mailtrap";

dotenv.config();

const mailtrapClient = new MailtrapClient({
  token: process.env.MAILTRAP_API_TOKEN,
});

const sender = {
  email: "hello@demomailtrap.co",
  name: "Lam",
};

export { mailtrapClient, sender };

// const recipients = [    // Sau này danh sách người nhận sẽ là dynamic (user have just signed up)
//   {
//     email: "lam124091@gmail.com",
//   }
// ];

// client
//   .send({
//     from: sender,
//     to: recipients,
//     subject: "You are awesome!",
//     text: "Congrats for sending test email with Mailtrap!!!",
//     category: "Integration Test",
//   })
//   .then(console.log, console.error);
