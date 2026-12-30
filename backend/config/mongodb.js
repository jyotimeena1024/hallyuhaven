import mongoose from "mongoose";

let connecting;

// Reuses one connection, and tries again on the next request if it failed.
const connectDB = () => {
    if (mongoose.connection.readyState === 1) return Promise.resolve();
    connecting ??= mongoose
        .connect(`${process.env.MONGODB_URI}/HALLYUHAVEN`, { serverSelectionTimeoutMS: 8000 })
        .then(() => console.log("DB Connected"))
        .finally(() => { connecting = undefined; });
    return connecting;
}
export default connectDB;
