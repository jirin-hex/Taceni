require ('dotenv').config();
const bcrypt = require('bcrypt');
const Admin = require("../model/adminModel");
const dbConn = require("../config/db")
const mongoose = require('mongoose');

const createAdmin = async () =>{
    try{
        const username = process.env.ADMIN_USERNAME;
        const password = process.env.ADMIN_PASSWORD;

        if(!username || !password){
            throw new Error('ADMIN_USERNAME and ADMIN_PASSWORD are required');
        }
        await dbConn();
        const existingAdmin = await Admin.findOne();
        if(existingAdmin){
            console.log('an admin account already exists');
            return;
        }
        const hashedPassword = await bcrypt.hash(password,12);

        await Admin.create({
            username,
            password: hashedPassword
        });
        console.log('Admin account created successfully');

    }
    catch(error){
        console.error('Admin Creation Failed', error.message);
        process.exitCode = 1;

    }
    finally{
        await mongoose.disconnect()
    }
}

createAdmin();