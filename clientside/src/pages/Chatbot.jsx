import React, { useContext, useMemo, useState } from "react";
import axios from "axios";
import { AppContext } from "../context/AppContext";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

const Chatbot = () => {
  const { backendUrl } = useContext(AppContext);
  const navigate = useNavigate();

  const [messages, setMessages] = useState([
    {
      role: "bot",
      text: "Hi! Tell me your symptoms and relevant history, and I will suggest the best doctor speciality.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [suggestedDoctors, setSuggestedDoctors] = useState([]);

  const chatHistory = useMemo(
    () => messages.filter((m) => m.role !== "system").map((m) => m.text),
    [messages]
  );

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const userText = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", text: userText }]);
    setLoading(true);

    try {
      const { data } = await axios.post(backendUrl + "/api/user/chatbot-consultation", {
        message: userText,
        history: chatHistory,
      });

      if (!data.success) {
        toast.error(data.message || "Could not process symptoms");
        setSuggestedDoctors([]);
        return;
      }

      setSuggestedDoctors(data.doctors || []);

      setMessages((prev) => [
        ...prev,
        {
          role: "bot",
          text: data.responseText,
        },
        {
          role: "bot",
          text:
            (data.doctors || []).length > 0
              ? "I found matching doctors below. You can book instantly."
              : "I could not find available doctors right now.",
        },
        {
          role: "system",
          text: "Medical emergency warning",
        },
      ]);
    } catch (error) {
      console.log(error);
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="border rounded-xl p-4 sm:p-6 bg-white shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl sm:text-2xl font-semibold text-gray-800">
            Symptom Assistant
          </h1>
          <button
            onClick={() => navigate("/doctors")}
            className="text-sm border rounded-full px-4 py-2 hover:bg-primary hover:text-white transition-all"
          >
            View Doctors
          </button>
        </div>

        <p className="text-sm text-gray-500 mb-4">
          Share symptoms, duration, age, previous conditions, and medicines you take.
        </p>

        <div className="h-[420px] overflow-y-auto border rounded-lg p-3 bg-gray-50 space-y-3">
          {messages.map((msg, index) => (
            <div
              key={index}
              className={`whitespace-pre-line text-sm p-3 rounded-lg max-w-[90%] ${
                msg.role === "user"
                  ? "ml-auto bg-primary text-white"
                  : msg.role === "bot"
                  ? "bg-white border text-gray-700"
                  : "bg-amber-50 border border-amber-200 text-amber-700"
              }`}
            >
              {msg.role === "system"
                ? "If symptoms are severe (chest pain, breathing difficulty, stroke signs), seek emergency care immediately."
                : msg.text}
            </div>
          ))}
          {loading && (
            <div className="bg-white border text-gray-600 text-sm p-3 rounded-lg w-fit">
              Thinking...
            </div>
          )}
        </div>

        <div className="mt-4 flex gap-2">
          <textarea
            rows={3}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="flex-1 border rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            placeholder="Example: I have stomach pain and acidity for 2 weeks, worse after meals."
          />
          <button
            onClick={sendMessage}
            className="self-end bg-primary text-white px-5 py-3 rounded-lg text-sm disabled:opacity-60"
            disabled={loading}
          >
            Send
          </button>
        </div>

        {suggestedDoctors.length > 0 && (
          <div className="mt-6 border rounded-lg p-4 bg-gray-50">
            <p className="text-sm font-semibold text-gray-700 mb-3">
              Recommended Doctors
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {suggestedDoctors.map((doc) => (
                <div key={doc._id} className="border rounded-lg bg-white p-3">
                  <div className="flex gap-3">
                    <img
                      src={doc.image}
                      alt={doc.name}
                      className="w-14 h-14 rounded-full object-cover bg-blue-50"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-800 truncate">{doc.name}</p>
                      <p className="text-xs text-gray-500">{doc.speciality}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {doc.experience} | ${doc.fees}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => navigate(`/appointment/${doc._id}`)}
                    className="mt-3 w-full border rounded-md py-2 text-sm hover:bg-primary hover:text-white transition-all"
                  >
                    Book Now
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Chatbot;
