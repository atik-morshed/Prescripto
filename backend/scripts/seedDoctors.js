import "dotenv/config";
import path from "path";
import { fileURLToPath } from "url";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import { v2 as cloudinary } from "cloudinary";
import doctorModel from "../models/doctorModel.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const doctorsSeed = [
  {
    id: "doc1",
    name: "Dr. Richard James",
    speciality: "General physician",
    degree: "MBBS",
    experience: "4 Years",
    fees: 50,
    address: { line1: "17th Cross, Richmond", line2: "Circle, Ring Road, London" },
  },
  {
    id: "doc2",
    name: "Dr. Emily Larson",
    speciality: "Gynecologist",
    degree: "MBBS",
    experience: "3 Years",
    fees: 60,
    address: { line1: "27th Cross, Richmond", line2: "Circle, Ring Road, London" },
  },
  {
    id: "doc3",
    name: "Dr. Sarah Patel",
    speciality: "Dermatologist",
    degree: "MBBS",
    experience: "1 Years",
    fees: 30,
    address: { line1: "37th Cross, Richmond", line2: "Circle, Ring Road, London" },
  },
  {
    id: "doc4",
    name: "Dr. Christopher Lee",
    speciality: "Pediatricians",
    degree: "MBBS",
    experience: "2 Years",
    fees: 40,
    address: { line1: "47th Cross, Richmond", line2: "Circle, Ring Road, London" },
  },
  {
    id: "doc5",
    name: "Dr. Jennifer Garcia",
    speciality: "Neurologist",
    degree: "MBBS",
    experience: "4 Years",
    fees: 50,
    address: { line1: "57th Cross, Richmond", line2: "Circle, Ring Road, London" },
  },
  {
    id: "doc6",
    name: "Dr. Andrew Williams",
    speciality: "Neurologist",
    degree: "MBBS",
    experience: "4 Years",
    fees: 50,
    address: { line1: "57th Cross, Richmond", line2: "Circle, Ring Road, London" },
  },
  {
    id: "doc7",
    name: "Dr. Christopher Davis",
    speciality: "General physician",
    degree: "MBBS",
    experience: "4 Years",
    fees: 50,
    address: { line1: "17th Cross, Richmond", line2: "Circle, Ring Road, London" },
  },
  {
    id: "doc8",
    name: "Dr. Timothy White",
    speciality: "Gynecologist",
    degree: "MBBS",
    experience: "3 Years",
    fees: 60,
    address: { line1: "27th Cross, Richmond", line2: "Circle, Ring Road, London" },
  },
  {
    id: "doc9",
    name: "Dr. Ava Mitchell",
    speciality: "Dermatologist",
    degree: "MBBS",
    experience: "1 Years",
    fees: 30,
    address: { line1: "37th Cross, Richmond", line2: "Circle, Ring Road, London" },
  },
  {
    id: "doc10",
    name: "Dr. Jeffrey King",
    speciality: "Pediatricians",
    degree: "MBBS",
    experience: "2 Years",
    fees: 40,
    address: { line1: "47th Cross, Richmond", line2: "Circle, Ring Road, London" },
  },
  {
    id: "doc11",
    name: "Dr. Zoe Kelly",
    speciality: "Gastroenterologist",
    degree: "MBBS",
    experience: "4 Years",
    fees: 50,
    address: { line1: "57th Cross, Richmond", line2: "Circle, Ring Road, London" },
  },
  {
    id: "doc12",
    name: "Dr. Patrick Harris",
    speciality: "Neurologist",
    degree: "MBBS",
    experience: "4 Years",
    fees: 50,
    address: { line1: "57th Cross, Richmond", line2: "Circle, Ring Road, London" },
  },
  {
    id: "doc13",
    name: "Dr. Chloe Evans",
    speciality: "General physician",
    degree: "MBBS",
    experience: "4 Years",
    fees: 50,
    address: { line1: "17th Cross, Richmond", line2: "Circle, Ring Road, London" },
  },
  {
    id: "doc14",
    name: "Dr. Ryan Martinez",
    speciality: "Gynecologist",
    degree: "MBBS",
    experience: "3 Years",
    fees: 60,
    address: { line1: "27th Cross, Richmond", line2: "Circle, Ring Road, London" },
  },
  {
    id: "doc15",
    name: "Dr. Amelia Hill",
    speciality: "Dermatologist",
    degree: "MBBS",
    experience: "1 Years",
    fees: 30,
    address: { line1: "37th Cross, Richmond", line2: "Circle, Ring Road, London" },
  },
];

const connect = async () => {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing in backend/.env");
  }

  await mongoose.connect(process.env.MONGODB_URI);

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_SECRET_KEY,
  });
};

const run = async () => {
  await connect();

  const defaultPassword = await bcrypt.hash("Doctor@123", 10);
  const about =
    "Committed to delivering comprehensive care focused on prevention, timely diagnosis, and effective treatment plans.";

  for (const item of doctorsSeed) {
    const localImagePath = path.resolve(
      __dirname,
      "../../clientside/src/assets",
      `${item.id}.png`
    );

    const uploaded = await cloudinary.uploader.upload(localImagePath, {
      resource_type: "image",
      folder: "prescripto/doctors",
      public_id: item.id,
      overwrite: true,
    });

    const email = `${item.id}@prescripto.com`;

    await doctorModel.findOneAndUpdate(
      { email },
      {
        name: item.name,
        email,
        password: defaultPassword,
        image: uploaded.secure_url,
        speciality: item.speciality,
        degree: item.degree,
        experience: item.experience,
        about,
        available: true,
        fees: item.fees,
        address: item.address,
        date: Date.now(),
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    console.log(`Seeded ${item.id} (${item.name})`);
  }

  const total = await doctorModel.countDocuments();
  console.log(`Done. Total doctors in database: ${total}`);

  await mongoose.connection.close();
};

run().catch(async (error) => {
  console.error("Seed failed:", error.message);
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
  process.exit(1);
});
