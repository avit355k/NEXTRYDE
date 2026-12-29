'use server';
import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
})

interface SendMailOptions {
    to: string;
    subject: string;
    text?: string;
    html?: string;
}

export const sendMail = async ({ to, subject, text, html }: SendMailOptions) => {
    try {
        await transporter.sendMail({
            from: `"NextRyde" <${process.env.SMTP_USER}>`,
            to,
            subject,
            text,
            html,
        })
    } catch (error) {
      console.error("Error sending email:", error);
    }
}