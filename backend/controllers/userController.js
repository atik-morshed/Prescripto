import validator from "validator";
import bycrypt from "bcrypt";
import userModel from "../models/userModel.js";
import jwt from "jsonwebtoken";
import { v2 as cloudinary } from "cloudinary";
import doctorModel from "../models/doctorModel.js";
import appointmentModel from "../models/appointmentModel.js";

// API to register user
const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.json({ success: false, message: "Missing Details" });
    }

    // validating email format
    if (!validator.isEmail(email)) {
      return res.json({ success: false, message: "enter a valid email" });
    }

    // validating strong password
    if (password.length < 8) {
      return res.json({ success: false, message: "enter a strong password" });
    }

    const existingUser = await userModel.findOne({ email });
    if (existingUser) {
      return res.json({ success: false, message: "User already exists" });
    }

    // hashing user password
    const salt = await bycrypt.genSalt(10);
    const hashedPassword = await bycrypt.hash(password, salt);

    const userData = {
      name,
      email,
      password: hashedPassword,
    };

    const newUser = new userModel(userData);
    const user = await newUser.save();

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);

    res.json({ success: true, token });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API for user login
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await userModel.findOne({ email });

    if (!user) {
      return res.json({ success: false, message: "User does not exist" });
    }

    const isMatch = await bycrypt.compare(password, user.password);

    if (isMatch) {
      const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
      res.json({ success: true, token });
    } else {
      res.json({ success: false, message: "Invalid credentials" });
    }
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API to get user profile data
const getProfile = async (req, res) => {
  try {
    const { userId } = req.body;
    const useData = await userModel.findById(userId).select("-password");

    res.json({ success: true, user: useData });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API to update user profile
const updateProfile = async (req, res) => {
  try {
    const {
      userId,
      name,
      phone,
      address,
      dob,
      gender,
      healthProfile,
      consentToShare,
    } = req.body;
    const imageFile = req.file;

    if (!name || !phone || !dob || !gender) {
      return res.json({ success: false, message: "Data Missing" });
    }

    await userModel.findByIdAndUpdate(userId, {
      name,
      phone,
      address: JSON.parse(address),
      dob,
      gender,
      healthProfile: healthProfile ? JSON.parse(healthProfile) : undefined,
      consentToShare: consentToShare ? JSON.parse(consentToShare) : undefined,
    });

    if (imageFile) {
      // upload image to cloudinary
      const imageUpload = await cloudinary.uploader.upload(imageFile.path, {
        resource_type: "image",
      });
      const imageURL = imageUpload.secure_url;

      await userModel.findByIdAndUpdate(userId, { image: imageURL });
    }

    res.json({ success: true, message: "Profile Updated" });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API to book appointment
const bookAppointment = async (req, res) => {
  try {
    const { userId, docId, slotDate, slotTime } = req.body;

    const docData = await doctorModel.findById(docId).select("-password");

    if (!docData.available) {
      return res.json({ success: false, message: "Doctor not available" });
    }

    let slots_booked = docData.slots_booked;

    // checking for slot availability
    if (slots_booked[slotDate]) {
      if (slots_booked[slotDate].includes(slotTime)) {
        return res.json({ success: false, message: "Slot not available" });
      } else {
        slots_booked[slotDate].push(slotTime);
      }
    } else {
      slots_booked[slotDate] = [];
      slots_booked[slotDate].push(slotTime);
    }

    const userData = await userModel.findById(userId).select("-password");
    const userDataObject = userData.toObject();

    const consent = userDataObject.consentToShare || {};
    const health = userDataObject.healthProfile || {};

    const sharedHealthProfile = {
      allergies: consent.allergies ? health.allergies || "Not provided" : "Not shared by patient",
      conditions: consent.conditions ? health.conditions || "Not provided" : "Not shared by patient",
      medications: consent.medications ? health.medications || "Not provided" : "Not shared by patient",
      previousVisits: consent.previousVisits ? health.previousVisits || "Not provided" : "Not shared by patient",
    };

    userDataObject.healthProfile = sharedHealthProfile;
    userDataObject.healthSummary = `Allergies: ${sharedHealthProfile.allergies}. Conditions: ${sharedHealthProfile.conditions}. Medications: ${sharedHealthProfile.medications}. Previous visits: ${sharedHealthProfile.previousVisits}.`;

    delete docData.slots_booked;

    const appointmentData = {
      userId,
      docId,
      userData: userDataObject,
      docData,
      amount: docData.fees,
      slotTime,
      slotDate,
      date: Date.now(),
    };

    const newAppointment = new appointmentModel(appointmentData);
    await newAppointment.save();

    // save new slots data in docData
    await doctorModel.findByIdAndUpdate(docId, { slots_booked });

    res.json({ success: true, message: "Appointment Booked" });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API to get user appointments for frontend my-appointments page
const listAppointment = async (req, res) => {
  try {
    const { userId } = req.body;
    const appointments = await appointmentModel.find({ userId });

    res.json({ success: true, appointments });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API to cancel appointment
const cancelAppointment = async (req, res) => {
  try {
    const { userId, appointmentId } = req.body;

    const appointmentData = await appointmentModel.findById(appointmentId);

    // verify appointment user
    if (appointmentData.userId !== userId) {
      return res.json({ success: false, message: "Unauthorized action" });
    }

    await appointmentModel.findByIdAndUpdate(appointmentId, {
      cancelled: true,
    });

    // releasing doctor slot

    const { docId, slotDate, slotTime } = appointmentData;

    const doctorData = await doctorModel.findById(docId);

    let slots_booked = doctorData.slots_booked;

    slots_booked[slotDate] = slots_booked[slotDate].filter(
      (e) => e !== slotTime
    );

    await doctorModel.findByIdAndUpdate(docId, { slots_booked });

    res.json({ success: true, message: "Appointment Cancelled" });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API to mark appointment payment as completed
const payAppointment = async (req, res) => {
  try {
    const { userId, appointmentId } = req.body;

    const appointmentData = await appointmentModel.findById(appointmentId);
    if (!appointmentData) {
      return res.json({ success: false, message: "Appointment not found" });
    }

    if (appointmentData.userId !== userId) {
      return res.json({ success: false, message: "Unauthorized action" });
    }

    if (appointmentData.cancelled) {
      return res.json({ success: false, message: "Appointment is cancelled" });
    }

    if (appointmentData.payment) {
      return res.json({ success: true, message: "Payment already done" });
    }

    await appointmentModel.findByIdAndUpdate(appointmentId, { payment: true });

    res.json({ success: true, message: "Payment done" });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API to submit review and rating for a completed appointment
const reviewAppointment = async (req, res) => {
  try {
    const { userId, appointmentId, rating, comment } = req.body;

    if (!appointmentId || !rating) {
      return res.json({ success: false, message: "Missing details" });
    }

    const numericRating = Number(rating);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.json({ success: false, message: "Rating must be between 1 and 5" });
    }

    const appointmentData = await appointmentModel.findById(appointmentId);
    if (!appointmentData) {
      return res.json({ success: false, message: "Appointment not found" });
    }

    if (appointmentData.userId !== userId) {
      return res.json({ success: false, message: "Unauthorized action" });
    }

    if (appointmentData.cancelled) {
      return res.json({ success: false, message: "Cancelled appointments cannot be reviewed" });
    }

    if (!appointmentData.isCompleted) {
      return res.json({ success: false, message: "Review is allowed after appointment completion" });
    }

    if (appointmentData.rating > 0) {
      return res.json({ success: false, message: "Review already submitted" });
    }

    await appointmentModel.findByIdAndUpdate(appointmentId, {
      rating: numericRating,
      reviewComment: comment ? String(comment).trim() : "",
      reviewedAt: Date.now(),
    });

    const reviews = await appointmentModel.find({
      docId: appointmentData.docId,
      rating: { $gt: 0 },
      cancelled: false,
    });

    const reviewsCount = reviews.length;
    const total = reviews.reduce((sum, item) => sum + item.rating, 0);
    const averageRating = reviewsCount ? Number((total / reviewsCount).toFixed(1)) : 0;

    await doctorModel.findByIdAndUpdate(appointmentData.docId, {
      rating: averageRating,
      reviewsCount,
    });

    res.json({ success: true, message: "Review submitted" });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// API to suggest best doctor speciality based on symptom chat input
const chatbotConsultation = async (req, res) => {
  try {
    const { message = "", history = [] } = req.body;

    const historyText = Array.isArray(history)
      ? history
          .map((item) => (typeof item === "string" ? item : item?.text || ""))
          .join(" ")
      : "";

    const combinedText = `${historyText} ${message}`.toLowerCase();
    if (!combinedText.trim()) {
      return res.json({
        success: false,
        message: "Please share symptoms and brief history first",
      });
    }

    const specialityRules = [
      {
        speciality: "Dermatologist",
        keywords: ["skin", "rash", "acne", "itch", "eczema", "psoriasis", "pimple", "hairfall", "allergy"],
      },
      {
        speciality: "Gynecologist",
        keywords: ["period", "pregnan", "pcos", "pelvic", "menstrual", "ovary", "uterus", "gyne"],
      },
      {
        speciality: "Pediatricians",
        keywords: ["child", "kid", "baby", "infant", "newborn", "teen"],
      },
      {
        speciality: "Neurologist",
        keywords: ["headache", "migraine", "seizure", "numb", "nerve", "stroke", "memory", "dizziness", "tingling"],
      },
      {
        speciality: "Gastroenterologist",
        keywords: ["stomach", "abdomen", "gas", "acidity", "ulcer", "diarrhea", "constipation", "vomit", "liver", "digestion"],
      },
      {
        speciality: "General physician",
        keywords: ["fever", "cold", "cough", "flu", "infection", "weakness", "fatigue", "pain", "body ache"],
      },
    ];

    const specialityScores = {};
    specialityRules.forEach((rule) => {
      specialityScores[rule.speciality] = 0;
      rule.keywords.forEach((keyword) => {
        if (combinedText.includes(keyword)) {
          specialityScores[rule.speciality] += 1;
        }
      });
    });

    let bestSpeciality = "General physician";
    let bestScore = -1;
    Object.entries(specialityScores).forEach(([speciality, score]) => {
      if (score > bestScore) {
        bestScore = score;
        bestSpeciality = speciality;
      }
    });

    const recommendedDoctors = await doctorModel
      .find({ speciality: bestSpeciality, available: true })
      .select("name speciality experience fees image rating reviewsCount")
      .sort({ rating: -1, reviewsCount: -1, date: -1 })
      .limit(3);

    const fallbackDoctors =
      recommendedDoctors.length > 0
        ? recommendedDoctors
        : await doctorModel
            .find({ available: true })
            .select("name speciality experience fees image rating reviewsCount")
            .sort({ rating: -1, reviewsCount: -1, date: -1 })
            .limit(3);

    const responseText = `Based on your symptoms/history, you should consult a ${bestSpeciality}. Please note this is not a diagnosis.`;

    res.json({
      success: true,
      responseText,
      speciality: bestSpeciality,
      doctors: fallbackDoctors,
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

export {
  registerUser,
  loginUser,
  getProfile,
  updateProfile,
  bookAppointment,
  listAppointment,
  cancelAppointment,
  payAppointment,
  reviewAppointment,
  chatbotConsultation,
};
