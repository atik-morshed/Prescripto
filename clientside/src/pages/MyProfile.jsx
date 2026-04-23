import React, { useContext, useState } from "react";
import { AppContext } from "../context/AppContext";
import { assets } from "../assets/assets";
import axios from "axios";
import { toast } from "react-toastify";

const MyProfile = () => {
  const { userData, setUserData, token, backendUrl, loadUserProfileData } =
    useContext(AppContext);

  const [isEdit, setIsEdit] = useState(false);
  const [image, setImage] = useState(false);

  const healthProfile = userData.healthProfile || {
    allergies: "",
    conditions: "",
    medications: "",
    previousVisits: "",
  };

  const consentToShare = userData.consentToShare || {
    allergies: true,
    conditions: true,
    medications: true,
    previousVisits: true,
  };

  const updateUserProfileData = async () => {
    try {
      const formData = new FormData();

      formData.append("name", userData.name);
      formData.append("phone", userData.phone);
      formData.append("address", JSON.stringify(userData.address));
      formData.append("gender", userData.gender);
      formData.append("dob", userData.dob);
      formData.append("healthProfile", JSON.stringify(healthProfile));
      formData.append("consentToShare", JSON.stringify(consentToShare));

      image && formData.append("image", image);

      const { data } = await axios.post(
        backendUrl + "/api/user/update-profile",
        formData,
        { headers: { token } }
      );

      if (data.success) {
        toast.success(data.message);
        await loadUserProfileData();
        setIsEdit(false);
        setImage(false);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      console.log(error);
      toast.error(error.message);
    }
  };

  return (
    userData && (
      <div className="max-w-lg flex flex-col gap-2 text-sm">
        {isEdit ? (
          <label htmlFor="image">
            <div className="inline-block relative cursor-pointer">
              <img
                className="w-36 rounded opacity-75"
                src={image ? URL.createObjectURL(image) : userData.image}
                alt=""
              />
              <img
                className="w-10 absolute bottom-12 right-12"
                src={image ? "" : assets.upload_icon}
                alt=""
              />
            </div>
            <input
              onChange={(e) => setImage(e.target.files[0])}
              type="file"
              id="image"
              hidden
            />
          </label>
        ) : (
          <img className="w-36 rounded" src={userData.image} alt="" />
        )}

        {isEdit ? (
          <input
            className="bg-gray-50 text-3xl font-medium max-w-60 mt-4"
            type="text"
            value={userData.name}
            onChange={(e) =>
              setUserData((prev) => ({ ...prev, name: e.target.value }))
            }
          />
        ) : (
          <p className="font-medium text-3xl text-neutral-800 mt-4">
            {userData.name}
          </p>
        )}

        <hr className="bg-zinc-400 h-[1px] border-none" />
        <div>
          <p className="text-neutral-500 underline mt-3">CONTACT INFORMATION</p>
          <div className="grid grid-cols-[1fr_3fr] gap-y-2.5 mt-3 text-neutral-700">
            <p className="font-medium">Email id:</p>
            <p className="text-blue-500">{userData.email}</p>

            <p className="font-medium">Phone:</p>
            {isEdit ? (
              <input
                className="bg-gray-100 max-w-52"
                type="text"
                value={userData.phone}
                onChange={(e) =>
                  setUserData((prev) => ({ ...prev, phone: e.target.value }))
                }
              />
            ) : (
              <p className="text-blue-400">{userData.phone}</p>
            )}

            <p className="font-medium">Address:</p>
            {isEdit ? (
              <p>
                <input
                  className="bg-gray-50"
                  onChange={(e) =>
                    setUserData((prev) => ({
                      ...prev,
                      address: { ...prev.address, line1: e.target.value },
                    }))
                  }
                  value={userData.address.line1}
                  type="text"
                />
                <br />
                <input
                  className="bg-gray-50"
                  onChange={(e) =>
                    setUserData((prev) => ({
                      ...prev,
                      address: { ...prev.address, line2: e.target.value },
                    }))
                  }
                  value={userData.address.line2}
                  type="text"
                />
              </p>
            ) : (
              <p className="text-gray-500">
                {userData.address.line1}
                <br />
                {userData.address.line2}
              </p>
            )}
          </div>
        </div>
        <div>
          <p className="text-neutral-500 underline mt-3">BASIC INFORMATION</p>
          <div className="grid grid-cols-[1fr_3fr] gap-y-2.5 mt-3 text-neutral-700">
            <p className="font-medium">Gender:</p>
            {isEdit ? (
              <select
                className="max-w-20 bg-gray-100"
                onChange={(e) =>
                  setUserData((prev) => ({ ...prev, gender: e.target.value }))
                }
                value={userData.gender}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            ) : (
              <p className="text-gray-400">{userData.gender}</p>
            )}
            <p className="font-medium">Birthday:</p>
            {isEdit ? (
              <input
                className="max-w-28 bg-gray-100"
                type="date"
                onChange={(e) =>
                  setUserData((prev) => ({ ...prev, dob: e.target.value }))
                }
                value={userData.dob}
              />
            ) : (
              <p className="text-gray-400">{userData.dob}</p>
            )}
          </div>
        </div>

        <div>
          <p className="text-neutral-500 underline mt-3">HEALTH PROFILE</p>
          <div className="grid grid-cols-[1fr_3fr] gap-y-2.5 mt-3 text-neutral-700">
            <p className="font-medium">Allergies:</p>
            {isEdit ? (
              <input
                className="bg-gray-100"
                type="text"
                placeholder="Dust, pollen, peanuts"
                value={healthProfile.allergies}
                onChange={(e) =>
                  setUserData((prev) => ({
                    ...prev,
                    healthProfile: {
                      ...healthProfile,
                      allergies: e.target.value,
                    },
                  }))
                }
              />
            ) : (
              <p className="text-gray-500">{healthProfile.allergies || "Not provided"}</p>
            )}

            <p className="font-medium">Conditions:</p>
            {isEdit ? (
              <input
                className="bg-gray-100"
                type="text"
                placeholder="Diabetes, hypertension"
                value={healthProfile.conditions}
                onChange={(e) =>
                  setUserData((prev) => ({
                    ...prev,
                    healthProfile: {
                      ...healthProfile,
                      conditions: e.target.value,
                    },
                  }))
                }
              />
            ) : (
              <p className="text-gray-500">{healthProfile.conditions || "Not provided"}</p>
            )}

            <p className="font-medium">Medications:</p>
            {isEdit ? (
              <input
                className="bg-gray-100"
                type="text"
                placeholder="Current medicines"
                value={healthProfile.medications}
                onChange={(e) =>
                  setUserData((prev) => ({
                    ...prev,
                    healthProfile: {
                      ...healthProfile,
                      medications: e.target.value,
                    },
                  }))
                }
              />
            ) : (
              <p className="text-gray-500">{healthProfile.medications || "Not provided"}</p>
            )}

            <p className="font-medium">Previous visits:</p>
            {isEdit ? (
              <input
                className="bg-gray-100"
                type="text"
                placeholder="Previous diagnoses or surgeries"
                value={healthProfile.previousVisits}
                onChange={(e) =>
                  setUserData((prev) => ({
                    ...prev,
                    healthProfile: {
                      ...healthProfile,
                      previousVisits: e.target.value,
                    },
                  }))
                }
              />
            ) : (
              <p className="text-gray-500">{healthProfile.previousVisits || "Not provided"}</p>
            )}
          </div>
        </div>

        <div>
          <p className="text-neutral-500 underline mt-3">CONSENT TO SHARE</p>
          <div className="grid grid-cols-[1fr_3fr] gap-y-2.5 mt-3 text-neutral-700">
            <p className="font-medium">Allergies:</p>
            {isEdit ? (
              <input
                type="checkbox"
                checked={Boolean(consentToShare.allergies)}
                onChange={(e) =>
                  setUserData((prev) => ({
                    ...prev,
                    consentToShare: {
                      ...consentToShare,
                      allergies: e.target.checked,
                    },
                  }))
                }
              />
            ) : (
              <p className="text-gray-500">{consentToShare.allergies ? "Shared" : "Private"}</p>
            )}

            <p className="font-medium">Conditions:</p>
            {isEdit ? (
              <input
                type="checkbox"
                checked={Boolean(consentToShare.conditions)}
                onChange={(e) =>
                  setUserData((prev) => ({
                    ...prev,
                    consentToShare: {
                      ...consentToShare,
                      conditions: e.target.checked,
                    },
                  }))
                }
              />
            ) : (
              <p className="text-gray-500">{consentToShare.conditions ? "Shared" : "Private"}</p>
            )}

            <p className="font-medium">Medications:</p>
            {isEdit ? (
              <input
                type="checkbox"
                checked={Boolean(consentToShare.medications)}
                onChange={(e) =>
                  setUserData((prev) => ({
                    ...prev,
                    consentToShare: {
                      ...consentToShare,
                      medications: e.target.checked,
                    },
                  }))
                }
              />
            ) : (
              <p className="text-gray-500">{consentToShare.medications ? "Shared" : "Private"}</p>
            )}

            <p className="font-medium">Previous visits:</p>
            {isEdit ? (
              <input
                type="checkbox"
                checked={Boolean(consentToShare.previousVisits)}
                onChange={(e) =>
                  setUserData((prev) => ({
                    ...prev,
                    consentToShare: {
                      ...consentToShare,
                      previousVisits: e.target.checked,
                    },
                  }))
                }
              />
            ) : (
              <p className="text-gray-500">{consentToShare.previousVisits ? "Shared" : "Private"}</p>
            )}
          </div>
        </div>

        <div className="mt-10">
          {isEdit ? (
            <button
              className="border border-primary px-8 py-2 rounded-full hover:bg-primary hover:text-white transition-all"
              onClick={updateUserProfileData}
            >
              Save information
            </button>
          ) : (
            <button
              className="border border-primary px-8 py-2 rounded-full hover:bg-primary hover:text-white transition-all"
              onClick={() => setIsEdit(true)}
            >
              Edit
            </button>
          )}
        </div>
      </div>
    )
  );
};

export default MyProfile;
