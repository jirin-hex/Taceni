const mongoose = require('mongoose');
const dbConn = async ()=>{
  try{
    await mongoose.connect(process.env.MONGO_URI)
    console.log('MongoDb connected Successfully');
  }
  catch(error){
    console.error('MongoDb connection Failed:', error.message);
    throw error;
  }
};

module.exports = dbConn