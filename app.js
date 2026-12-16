const express = require('express');

require('dotenv').config();
const cloudinary = require('./config/cloudinary')
const messageRoutes = require('./routes/messageRoutes');
const adminRoutes = require('./routes/adminRoutes');
const authRoutes = require('./routes/authRoutes');
const app = express();
const dbConn = require('./config/db');
const cookieParser = require('cookie-parser');
const path = require('path');


app.use(express.static(path.join(__dirname, 'views', 'public')));
app.use(express.json());
app.use(cookieParser());


app.use('/api/admin/messages',adminRoutes);

app.use('/api/messages',messageRoutes);

app.use('/api/auth',authRoutes)
const PORT = process.env.PORT || 5000;
console.log('PORT VALUE:', PORT);




const startServer = async () =>{
    try{
        await dbConn();
        app.listen(PORT, () =>{
            console.log(`Server running on port ${PORT}`);
        })
    }
    catch(error){
        console.error('Failed to start server:', error.message);
        process.exit(1);
    }
}





// Log the configuration
// console.log(cloudinary.config());

startServer();