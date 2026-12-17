import dotenv from "dotenv"
dotenv.config({
    path:'.env'
})
import { app } from "./app.js" 
import connectDB from "./db/index.js"





connectDB()
.then(()=>{
    app.listen(process.env.PORT||3000,()=>{
        console.log(`Server is running at port:${process.env.PORT||3000}`)
    })
})
.catch((error)=>{
    console.log(`DB connecttion error`,error)
})