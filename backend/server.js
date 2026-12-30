import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import express from  'express'
import cors from 'cors'
import 'dotenv/config'
import connectDB from './config/mongodb.js'
import connectCloudinary from './config/cloudinary.js'
import userRouter from './routes/userRoute.js'
import productRouter from './routes/productRoute.js'
import cartRouter from './routes/cartRoute.js'
import orderRouter from './routes/orderRoute.js'
// App config 
const app = express()
const port = process.env.PORT || 4000
connectCloudinary()
// middlewares 
app.use(express.json())
app.use(cors())
app.use('/uploads', express.static('uploads'))
app.use('/api', async (req, res, next) => {
    try {
        await connectDB()
        next()
    } catch (error) {
        console.error('Database connection failed:', error.message)
        res.status(503).json({ success: false, message: 'The shop cannot reach its database. Please try again shortly.' })
    }
})
// api endpoints
app.use('/api/user',userRouter)
app.use('/api/product',productRouter)
app.use('/api/cart',cartRouter)
app.use('/api/order',orderRouter)

// When the shop and admin pages have been built, serve them from this server too.
const built = (app) => fileURLToPath(new URL(`../${app}/dist`, import.meta.url))
for (const [path, folder] of [['/admin', built('admin')], ['/', built('frontend')]]) {
    if (!existsSync(folder)) continue
    app.use(path, express.static(folder))
    app.use(path, (req, res, next) => {
        if (req.method !== 'GET' || req.originalUrl.startsWith('/api')) return next()
        res.sendFile('index.html', { root: folder })
    })
}

app.get('/',(req,res)=>{
    res.send("API Working")
})
app.listen(port,()=> console.log('Server started on PORT :'+ port))
