const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    host: "sandbox.smtp.mailtrap.io",
    port: 25,
    secure: false, // Use true for port 465, false for port 587
    auth: {
        user: "e911c054338ba3",
        pass: "70e695d65245b0",
    },
});

module.exports = {
    sendMail: async function (to, username, password) {
        await transporter.sendMail({
            from: 'admin@haha.com',
            to: to,
            subject: "Your Account Credentials",
            text: `Hello ${username},\n\nYour account has been created. Your password is: ${password}\n\nPlease change your password after logging in.`,
            html: `<h3>Hello ${username},</h3>
                   <p>Your account has been created.</p>
                   <p>Your password is: <strong>${password}</strong></p>
                   <p>Please change your password after logging in.</p>`,
        })
    }
}

// Send an email using async/await
