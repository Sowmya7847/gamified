const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false, // true for 465, false for other ports
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

const sendEmail = async (toEmail, subject, htmlContent) => {
    try {
        await transporter.sendMail({
            from: `"NCERT LMS" <${process.env.EMAIL_USER}>`,
            to: toEmail,
            subject: subject,
            html: htmlContent
        });
        console.log(`Email sent to ${toEmail}: ${subject}`);
    } catch (error) {
        console.error('Error sending email:', error.message);
    }
};

const getBaseStyle = () => `
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
        .container { max-width: 600px; margin: 20px auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px; box-shadow: 0 4px 8px rgba(0,0,0,0.1); }
        .header { background-color: #1d4ed8; color: #fff; padding: 15px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { padding: 20px; }
        .footer { text-align: center; font-size: 12px; color: #777; margin-top: 20px; padding-top: 20px; border-top: 1px solid #ddd; }
        .btn { display: inline-block; padding: 10px 20px; background-color: #1d4ed8; color: #ffffff !important; text-decoration: none; border-radius: 5px; margin-top: 15px; font-weight: bold; }
    </style>
`;

exports.sendWelcomeEmail = async (toEmail, userName, role) => {
    const subject = `Welcome to NCERT LMS, ${userName}!`;
    const html = `
        <!DOCTYPE html>
        <html>
        <head>${getBaseStyle()}</head>
        <body>
            <div class="container">
                <div class="header">
                    <h2>Welcome to NCERT LMS</h2>
                </div>
                <div class="content">
                    <p>Dear ${userName},</p>
                    <p>Welcome to the NCERT Learning Management System. Your account has been successfully created with the role of <strong>${role}</strong>.</p>
                    <p>We are thrilled to have you on board. Start exploring our resources and features to enhance your learning experience.</p>
                    <a href="${process.env.BASE_URL || 'http://localhost:3000'}" class="btn">Go to Dashboard</a>
                </div>
                <div class="footer">
                    &copy; ${new Date().getFullYear()} NCERT LMS. All rights reserved.
                </div>
            </div>
        </body>
        </html>
    `;
    await sendEmail(toEmail, subject, html);
};

exports.sendTeacherApprovalEmail = async (toEmail, teacherName, status) => {
    const subject = `Your Teacher Account Status: ${status.toUpperCase()}`;
    let message = '';
    
    if (status === 'approved') {
        message = 'Congratulations! Your teacher account has been approved. You can now log in and access your dashboard to create courses, assignments, and more.';
    } else if (status === 'rejected') {
        message = 'We regret to inform you that your application for a teacher account has been rejected at this time.';
    } else if (status === 'suspended') {
        message = 'Your teacher account has been temporarily suspended. Please contact the administration for further details.';
    }

    const html = `
        <!DOCTYPE html>
        <html>
        <head>${getBaseStyle()}</head>
        <body>
            <div class="container">
                <div class="header">
                    <h2>Account Status Update</h2>
                </div>
                <div class="content">
                    <p>Dear ${teacherName},</p>
                    <p>${message}</p>
                    ${status === 'approved' ? `<a href="${process.env.BASE_URL || 'http://localhost:3000'}" class="btn">Login Now</a>` : ''}
                </div>
                <div class="footer">
                    &copy; ${new Date().getFullYear()} NCERT LMS. All rights reserved.
                </div>
            </div>
        </body>
        </html>
    `;
    await sendEmail(toEmail, subject, html);
};

exports.sendAssignmentReminderEmail = async (toEmail, studentName, assignmentTitle, dueDate) => {
    const subject = `Reminder: Assignment Due Soon - ${assignmentTitle}`;
    const formattedDate = new Date(dueDate).toLocaleString();
    const html = `
        <!DOCTYPE html>
        <html>
        <head>${getBaseStyle()}</head>
        <body>
            <div class="container">
                <div class="header">
                    <h2>Assignment Reminder</h2>
                </div>
                <div class="content">
                    <p>Dear ${studentName},</p>
                    <p>This is a reminder that your assignment <strong>"${assignmentTitle}"</strong> is due on <strong>${formattedDate}</strong>.</p>
                    <p>Please ensure you complete and submit it before the deadline to avoid any penalties.</p>
                    <a href="${process.env.BASE_URL || 'http://localhost:3000'}" class="btn">View Assignment</a>
                </div>
                <div class="footer">
                    &copy; ${new Date().getFullYear()} NCERT LMS. All rights reserved.
                </div>
            </div>
        </body>
        </html>
    `;
    await sendEmail(toEmail, subject, html);
};

exports.sendTestResultEmail = async (toEmail, studentName, testTitle, score, percentage) => {
    const subject = `Your Test Results: ${testTitle}`;
    const html = `
        <!DOCTYPE html>
        <html>
        <head>${getBaseStyle()}</head>
        <body>
            <div class="container">
                <div class="header">
                    <h2>Test Results Available</h2>
                </div>
                <div class="content">
                    <p>Dear ${studentName},</p>
                    <p>The results for <strong>"${testTitle}"</strong> have been published.</p>
                    <div style="background-color: #f3f4f6; padding: 15px; border-radius: 5px; margin: 15px 0;">
                        <p style="margin: 0;"><strong>Score:</strong> ${score}</p>
                        <p style="margin: 0;"><strong>Percentage:</strong> ${percentage}%</p>
                    </div>
                    <p>Keep up the good work and continue learning!</p>
                </div>
                <div class="footer">
                    &copy; ${new Date().getFullYear()} NCERT LMS. All rights reserved.
                </div>
            </div>
        </body>
        </html>
    `;
    await sendEmail(toEmail, subject, html);
};

exports.sendPasswordResetEmail = async (toEmail, userName, resetLink) => {
    const subject = `Password Reset Request`;
    const html = `
        <!DOCTYPE html>
        <html>
        <head>${getBaseStyle()}</head>
        <body>
            <div class="container">
                <div class="header">
                    <h2>Password Reset</h2>
                </div>
                <div class="content">
                    <p>Dear ${userName},</p>
                    <p>We received a request to reset your password. You can reset it by clicking the button below:</p>
                    <a href="${resetLink}" class="btn">Reset Password</a>
                    <p style="margin-top: 20px; font-size: 13px; color: #666;">If you did not request a password reset, please ignore this email.</p>
                </div>
                <div class="footer">
                    &copy; ${new Date().getFullYear()} NCERT LMS. All rights reserved.
                </div>
            </div>
        </body>
        </html>
    `;
    await sendEmail(toEmail, subject, html);
};

exports.sendLiveClassReminderEmail = async (toEmail, studentName, classTitle, scheduledAt, meetingLink) => {
    const subject = `Live Class Reminder: ${classTitle}`;
    const formattedDate = new Date(scheduledAt).toLocaleString();
    const html = `
        <!DOCTYPE html>
        <html>
        <head>${getBaseStyle()}</head>
        <body>
            <div class="container">
                <div class="header">
                    <h2>Live Class Starting Soon</h2>
                </div>
                <div class="content">
                    <p>Dear ${studentName},</p>
                    <p>This is a reminder that the live class <strong>"${classTitle}"</strong> is scheduled for <strong>${formattedDate}</strong>.</p>
                    <p>Please be ready to join a few minutes early.</p>
                    <a href="${meetingLink}" class="btn">Join Class</a>
                </div>
                <div class="footer">
                    &copy; ${new Date().getFullYear()} NCERT LMS. All rights reserved.
                </div>
            </div>
        </body>
        </html>
    `;
    await sendEmail(toEmail, subject, html);
};
