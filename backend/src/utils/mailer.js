import nodemailer from "nodemailer";

export const sendMatchEmail = async (to, itemTitle, itemRef) => {
  console.log(`\n========================================`);
  console.log(`📧 AUTO-EMAIL SENT TO: ${to}`);
  console.log(`Subject: Item Found - ${itemTitle}`);
  console.log(`Message: Good news! An item matching your description was just found and logged. Reference: ${itemRef}. Please visit the Lost & Found desk.`);
  console.log(`========================================\n`);

  // To actually send emails, uncomment this and add your SMTP credentials to .env
  /*
  let transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });
  await transporter.sendMail({
    from: '"KSG Lost & Found" <noreply@ksg.ac.ke>',
    to,
    subject: `Item Found: ${itemTitle}`,
    text: `Good news! An item matching your description was found. Reference: ${itemRef}. Please visit the desk.`,
  });
  */
};