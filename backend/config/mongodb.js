import mongoose from "mongoose";

const connectDB = async () => {
  mongoose.connection.on("connected", () => console.log("Database Connected"));

  const atlasTemplate =
    "mongodb+srv://atik:<db_password>@cluster0.lq8gqki.mongodb.net/prescripto";

  const mongoUri = process.env.MONGODB_URI
    ? process.env.MONGODB_URI
    : atlasTemplate.replace(
        "<db_password>",
        encodeURIComponent(process.env.DB_PASSWORD || "")
      );

  await mongoose.connect(mongoUri);
};

export default connectDB;
