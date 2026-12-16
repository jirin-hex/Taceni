const Admin = require('../model/adminModel');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const loginAdmin = async (req,res) =>{
    console.log('login request recieved');
    try{
        const {username,password} = req.body
        if(!username || !password){
            return res.status(400).json({
                message: 'Missing Field(s)'
            })
        }
        const admin = await Admin.findOne({username});
        if(!admin){
            return res.status(404).json({
                message: 'Not found'
            })
        }

        const isPasswordValid = await bcrypt.compare(password,admin.password);
        if(!isPasswordValid){
            return res.status(401).json({
                message: 'Invalid username or password'
            })
        }

        const token = jwt.sign(
            {id: admin._id},
            process.env.JWT_SECRET,
            {expiresIn: '1h'}
        );

        res.cookie('token',token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 60 * 60 * 1000
        });

        return res.status(200).json({
            message: 'Login Successful'
        })

        
    }
    catch(error){
        console.error('Login error:', error);
        return res.status(500).json({
            message: 'An error occurred,try again later',
        })
    }
}

const logoutAdmin = (req, res) => {
    res.clearCookie('token', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict'
    });

    return res.status(200).json({
        message: 'Logout successful'
    });
};

module.exports = {loginAdmin,logoutAdmin}