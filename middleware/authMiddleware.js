const jwt = require ('jsonwebtoken');
const Admin = require('../model/adminModel');

const protect = async (req,res,next) => {
    try{
        const token = req.cookies.token;
        if(!token){
            return res.status(401).json({
                message: 'Authentication required'
            })
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const admin = await Admin.findById(decoded.id)
        if(!admin){
            return res.status(401).json({
                message: 'Invalid authentication'
            })
        }

        req.admin = admin;
        next();

    }
    catch(error){
        console.error('Authentication error:', error);
        return res.status(401).json({
            message: 'Invalid or expired token'
        })

    }
}

module.exports = {protect}