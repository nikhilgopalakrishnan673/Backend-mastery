import mongoose, { Schema } from "mongoose"
import jwt from "jsonwebtoken"
import bcrypt from "bcryptjs"
const userSchema= new mongoose.Schema(
    {
        username:{
            type:String,
            required:true,
            unique:true,
            lowercase:true,
            trim:true,
            index:true
        },
        email:{
            type:String,
            required:true,
            unique:true,
            lowercase:true,
            trim:true,
        },
        fullName:{
            type:String,
            required:true,
            trim:true,
            index:true
        },
        avatar:{
            type:String , //cloudinary URL
            required:true,      
        },
        coverImage:{
            type:String,
            required:true
        },
        watchHistory:[
            {
                type:Schema.Types.ObjectId,
                ref:"Video"
            }
        ],
        password:{
            type:String,
            required:[true,"Password is required"]
        },
        refreshtokens:{
            type:String
        }
        
    },{timpestamps:true})

userSchema.pre("save",async function (req,res,next){
    if(this.isModified("password")) return next();

    this.password = bcrypt.hash(this.password,10)
    next()

})

userSchema.methods.ispasswordCorrect = async function(password){
    return await bcrypt.compare(password, this.password)
}

userSchema.methods.generateRefreshToken = function(){
       return jwt.sign(
        {
           _id: this._id,
           email:this.email,
           username:this.username,
           fullName:this.fullName
        },
        process.env.REFRESH_TOKEN_SECRET,
        {
            expiresIn:process.env.REFRESH_TOKEN_EXPIRY
        }
    )

}

userSchema.methods.generateAccessToken = function(){
   return jwt.sign(
        {
           _id: this._id,
           email:this.email,
           username:this.username,
           fullName:this.fullName
        },
        process.env.ACCESS_TOKEN_SECRET,
        {
            expiresIn:process.env.ACCESS_TOKEN_EXPIRY
        }
    )
}

export const User = mongoose.model("User",userSchema)