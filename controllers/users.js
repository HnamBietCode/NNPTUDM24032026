let userModel = require("../schemas/users");
let bcrypt = require('bcrypt')
let jwt = require('jsonwebtoken')
let fs = require('fs')

module.exports = {
    CreateAnUser: async function (username, password, email, role, session, fullName, avatarUrl, status, loginCount) {
        let newItem = new userModel({
            username: username,
            password: password,
            email: email,
            fullName: fullName,
            avatarUrl: avatarUrl,
            status: status,
            role: role,
            loginCount: loginCount
        });
        await newItem.save({ session });
        return newItem;
    },
    GetAllUser: async function () {
        return await userModel
            .find({ isDeleted: false })
    },
    GetUserById: async function (id) {
        try {
            return await userModel
                .findOne({
                    isDeleted: false,
                    _id: id
                }).populate('role')
        } catch (error) {
            return false;
        }
    },
    GetUserByEmail: async function (email) {
        try {
            return await userModel
                .findOne({
                    isDeleted: false,
                    email: email
                })
        } catch (error) {
            return false;
        }
    },
    GetUserByToken: async function (token) {
        try {
            let user = await userModel
                .findOne({
                    isDeleted: false,
                    forgotPasswordToken: token
                })
            if (user.forgotPasswordTokenExp > Date.now()) {
                return user;
            }
            return false;
        } catch (error) {
            return false;
        }
    },
    QueryLogin: async function (username, password) {
        if (!username || !password) {
            return false;
        }
        let user = await userModel.findOne({
            username: username,
            isDeleted: false
        })
        if (user) {
            if (user.lockTime && user.lockTime > Date.now()) {
                return false;
            } else {
                if (bcrypt.compareSync(password, user.password)) {
                    user.loginCount = 0;
                    await user.save();
                    let token = jwt.sign({
                        id: user.id
                    }, 'secret', {
                        expiresIn: '1d'
                    })
                    return token;
                } else {
                    //sai pass
                    user.loginCount++;
                    if (user.loginCount == 3) {
                        user.loginCount = 0;
                        user.lockTime = Date.now() + 3_600_000;
                    }
                    await user.save();
                    return false;
                }
            }
        } else {
            return false;
        }
    },
    ChangePassword: async function (user, oldPassword, newPassword) {
        if (bcrypt.compareSync(oldPassword, user.password)) {
            user.password = newPassword;
            await user.save();
            return true;
        } else {
            return false;
        }
    },
    ImportUsersFromExcel: async function (filePath) {
        const ExcelJS = require('exceljs');
        const roleModel = require("../schemas/roles");
        const { generateRandomPassword } = require("../utils/passwordGenerator");
        const { sendMail } = require("../utils/sendMail");
        
        // 1. Ensure 'user' role exists
        let userRole = await roleModel.findOne({ name: 'user', isDeleted: false });
        if (!userRole) {
            userRole = new roleModel({ name: 'user', description: 'Regular User' });
            await userRole.save();
        }

        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.readFile(filePath);
        const worksheet = workbook.getWorksheet(1);
        
        let results = { success: 0, failed: 0, errors: [] };

        const rows = [];
        worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
            if (rowNumber > 1) { // Skip header
                rows.push(row);
            }
        });
        
        for (const row of rows) {
            try {
                // Column A (1) is username, Column B (2) is email
                const usernameCell = row.getCell(1).value;
                const emailCell = row.getCell(2).value;
                
                let username = usernameCell;
                if (usernameCell && typeof usernameCell === 'object') {
                    username = usernameCell.result || usernameCell.text || usernameCell;
                }

                let email = emailCell;
                if (emailCell && typeof emailCell === 'object') {
                    email = emailCell.result || emailCell.text || emailCell;
                }
                
                if (!username || !email) {
                    continue;
                }

                const password = generateRandomPassword(16);
                
                // Check if user already exists
                let user = await userModel.findOne({ username, isDeleted: false });
                if (user) {
                    user.email = email;
                    user.password = password; // Pre-save hook will hash it
                    await user.save();
                } else {
                    user = new userModel({
                        username,
                        email,
                        password,
                        role: userRole._id,
                        status: true
                    });
                    await user.save();
                }

                // Send email
                await sendMail(email, username, password);
                results.success++;
            } catch (error) {
                results.failed++;
                results.errors.push(`${error.message} for row`);
            }
        }

        return results;
    }
}