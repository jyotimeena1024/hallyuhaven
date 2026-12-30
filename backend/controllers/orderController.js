import orderModel from "../models/orderModel.js"
import userModel from "../models/userModel.js"
import productModel from "../models/productModel.js"
import razorpay from 'razorpay'

const currency='INR'

const razorpayInstance=new razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret:process.env.RAZORPAY_KEY_SECRET
})

const DELIVERY_FEE=10 // keep in step with delivery_fee in the shop's ShopContext.jsx

// Works out the total from the saved prices, never from what the browser sent.
const orderTotal=async(items)=>{
    if(!Array.isArray(items)||items.length===0) throw new Error("Your cart is empty")
    let total=DELIVERY_FEE
    for(const item of items){
        const product=await productModel.findById(String(item._id))
        if(!product) throw new Error("A product in your cart is no longer available")
        if(!Number.isInteger(item.quantity)||item.quantity<1) throw new Error("Invalid quantity")
        item.price=product.price
        total+=product.price*item.quantity
    }
    return total
}

const placeOrder= async(req,res)=>{
    try {
       const {userId,items,address}=req.body
       const amount=await orderTotal(items)
       const orderData={
        userId,
        items,
        amount,
        address,
        paymentMethod:"COD",
        payment:false,
        date:Date.now()
       }
       const newOrder=new orderModel(orderData)
       await newOrder.save()
       await userModel.findByIdAndUpdate(userId,{cartData:{}})
       res.json({success:true,message:"Order Placed"})
   } catch (error) {
    console.log(error)
    res.json({success:false,message:error.message})
   }
}

const placeOrderRazorpay= async(req,res)=>{
    try {
        const {userId,items,address}=req.body
       const amount=await orderTotal(items)
        const orderData={
            userId,
            items,
            address,
            amount,
            paymentMethod:"Razorpay",
            payment:false,
            date:Date.now()
        }
        const newOrder=new orderModel(orderData)
        await newOrder.save()
        const options={
            amount:Math.round(amount*100),
            currency,
            receipt:newOrder._id.toString()
            }
        await razorpayInstance.orders.create(options,(error,order)=>{
            if(error){
                console.log(error)
                return res.json({success:false,message:error})
            }
            res.json({success:true,order})
        })

    } catch (error) {
       console.log(error)
       res.json({success:false,message:error.message})   
    }
}

const verifyRazorpay=async(req,res)=>{
    try {
        const {userId,razorpay_order_id}=req.body
        const orderInfo=await razorpayInstance.orders.fetch(razorpay_order_id)
        if(orderInfo.status==='paid'){
            await orderModel.findByIdAndUpdate(orderInfo.receipt,{payment:true})
            await userModel.findByIdAndUpdate(userId,{cartData:{}})
            res.json({success:true,message:"Payment Successful"})
        }
        else{
            res.json({success:false,message:"Payment Failed"})
        }
    } catch (error) {
       console.log(error)
       res.json({success:false,message:error.message})
    }
}

const allOrders= async(req,res)=>{
    try {
        const orders=await orderModel.find({})
        res.json({success:true,orders})
    } catch (error) {
       console.log(error)
       res.json({success:false,message:error.message})   
    }
}

const userOrders= async(req,res)=>{
    try {
        const {userId}=req.body
        const orders=await orderModel.find({userId})
        res.json({success:true,orders})
    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message})  
    }
}

const updateStatus= async(req,res)=>{
    try {
        const {orderId,status}=req.body
        await orderModel.findByIdAndUpdate(orderId,{status})
        res.json({success:true,message:'Status Updated'})
    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message}) 
    }
}

export {verifyRazorpay,placeOrder,placeOrderRazorpay,allOrders,updateStatus,userOrders}