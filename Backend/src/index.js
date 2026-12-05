import app from "./app.js"

import mongoose from "mongoose"
import { DB_NAME } from "./constants.js"
import {configDotenv} from "dotenv"
configDotenv()
import connectDB from "./db/connectDB.js"

connectDB().then(() => {
    app.on((error) => {
      console.log("ERROR:",error)
    })

    app.listen(process.env.PORT || 8000, () => {
        console.log(`Server is Running on Port : ${process.env.PORT}`)
    })
}).catch((err) => {
  console.log("Mongo Connection Error",err)
})