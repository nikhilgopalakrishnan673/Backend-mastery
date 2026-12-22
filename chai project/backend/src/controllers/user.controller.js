import {asyncHandler} from "../utils/asyncHandler.js";
import {ApiError} from "../utils/ApiError.js"
import {User} from "../models/user.model.js"
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import bcrypt from "bcryptjs";


const generateAccessAndRefreshTokens=async(userId)=>{
    try {
        const user = await User.findById(userId)
        const accessToken = user.generateAccessToken()
        const refreshToken = user.generateRefreshToken()

        user.refreshToken = refreshToken
        await user.save({ validateBeforeSave:false })

        return {accessToken,refreshToken} 

    } catch (error) {
        throw new ApiError(400,"Something went wromg while generating token")
    }
}

const registerUser = asyncHandler(async (req,res)=>{
    // get the uservdetails by req body
    //check them if they are empty
    //also check if the user exists . by find one
    //check for images and avatar
    //store them in cloudinary and get the respone url
    //create an user object
    //give res without password and refresh token 
    //check for user creation
    //return res

    
    const{username,email,fullName,password}=req.body
    console.log("email:",email);


    if(
        [fullName,email,password,username].some((field)=>{
            return !field || field.trim()===""
        })
    ){
        throw new ApiError(400,"All fields are required")
    }
    const existingUser= await User.findOne({
        $or:[{ email },{ username }]
    })


    if(existingUser){
        throw new ApiError(409,"User already exists")
    }


    const avatarLocalPath = req.files?.avatar?.[0]?.path;
    const coverImageLocalPath = req.files?.coverImage?.[0]?.path;

    if(!avatarLocalPath){
        throw new ApiError(400,"Avatar file is required")
    }

    const avatar=await uploadOnCloudinary(avatarLocalPath) 
    const coverImage =coverImageLocalPath? await uploadOnCloudinary(coverImageLocalPath) : null;

    if(!avatar){
        throw new ApiError(400,"Avatar file is required")
    }

    const user = await User.create({
        fullName,
        avatar:avatar.url,
        coverImage:coverImage?.url || "",
        username:username.toLowerCase(),
        email,
        password
    })

    const createdUser = await User.findById(user._id).select(
        "-password  -refreshToken"
    )

    if(!createdUser){
        throw new ApiError(500,"Something went wrong while registering the user")
    }

    return res.status(201).json(
        new ApiResponse(201,createdUser,"User registered successfully")
    )

})

const loginUser = asyncHandler(async (req,res)=>{
    const {email,password,username}=req.body

    if (!email || !username && !password){
        throw new ApiError(400,"Enter all the credentials")
    }

    const user = await User.findOne({
         $or: [{email},{username}]
        })

        if(!user){
            throw new ApiError(400,"Ivalid credentials")
        }

        const isPasswordValid= await bcrypt.compare(password,user.password)

        if(!isPasswordValid){
            throw new ApiError(401,"Invalid user credentials")
        }

        const {accessToken,refreshToken}=await generateAccessAndRefreshTokens(user._id)

        const loggedInUser = await User.findById(user._id).select("-password -refreshToken")

        const options ={
            httpOnly:true,
            secure:true
        }

        return res
        .status(200)
        .cookie("accessToken",accessToken,options)
        .cookie("refreshToken",refreshToken,options)
        .json( 
            new ApiResponse(
                200,
            {
                user:loggedInUser,accessToken,refreshToken
            },
            "User logged in successfully"
          )
        )


})

const logoutUser = asyncHandler(async(req,res)=>{
    await User.findByIdAndUpdate(
        req.user._id,
        {
           $set:{
            refreshToken:undefined
           }
        },
        {
           new:true
        }
     )

     const options={
        httpOnly:true,
        secure:true
     }

     return res
     .status(200)
     .clearCookie("accessToken",options)
     .clearCookie("refreshToken",options)
     .json(new ApiResponse(200,{},"User logged Out"))
})

const refreshAccessToken= asyncHandler(async (req,res)=>{
    const incomingRefreshToken = req.cookies.refreshToken || req.body.refreshToken

    if (!incomingRefreshToken){
        throw new ApiError(401,"Unauthorized request")
    }

   try {
     const decodedToken = jwt.verify(incomingRefreshToken,process.env.REFRESH_TOKEN_SECRET)
 
     const user = await User.findById(decodedToken?._id)
 
     if(!user){
         throw new ApiError(401,"Invalid refresh token")
     }
 
     if(incomingRefreshToken !== user?.refreshToken){
         throw new ApiError(401,"Refresh token is expired or used")
     }
 
     const options={
         httpOnly:true,
         secure:true
     }
 
     const {accessToken,newRefreshToken} = await generateAccessAndRefreshTokens(user._id)
 
     return res
     .status(200)
     .cookie("accessToken",accessToken,options)
     .cookie("refreshToken",newRefreshToken,options)
     .json(new ApiResponse(200,{accessToken,refreshToken:newRefreshToken},"Access token refreshed"))
   } catch (error) {
    throw new ApiError(401, error?.message || "Invalid refresh Token")
    
   }
})

export {registerUser , loginUser ,logoutUser, refreshAccessToken}