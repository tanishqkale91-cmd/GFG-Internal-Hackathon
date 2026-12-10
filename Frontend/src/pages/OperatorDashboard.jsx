import { useEffect, useState } from "react";
import { socket } from "../services/socket";
import { respondToDispatch } from "../services/api";

export default function OperatorDashboard() {
  const [offer, setOffer] = useState(null);
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("Waiting for dispatch offers...");

  useEffect(() => {
    const handleOffer = (incomingOffer) => {
      setOffer(incomingOffer);
      setMessage("New emergency assignment received");
      setLoading(false);
    };

    socket.on("dispatch:offer", handleOffer);

    return () => {
      socket.off("dispatch:offer", handleOffer);
    };
  }, []);

  useEffect(() => {
    if (!offer?.expiresAt) return;

    const updateCountdown = () => {
      const remaining = Math.max(
        0,
        Math.ceil((new Date(offer.expiresAt).getTime() - Date.now()) / 1000)
      );

      setSecondsRemaining(remaining);

      if (remaining === 0) {
        setOffer(null);
        setMessage("Offer expired. Waiting for another assignment...");
      }
    };

    updateCountdown();

    const interval = setInterval(updateCountdown, 1000);

    return () => clearInterval(interval);
  }, [offer]);

  const handleResponse = async (action) => {
    if (!offer || loading) return;

    const currentOffer = offer;
    setLoading(true);

    if (action === "declined") {
      setOffer(null);
      setMessage("Offer declined. Looking for the next available assignment...");
    }

    try {
      const result = await respondToDispatch(currentOffer.requestId, action);

      if (action === "accepted") {
        setOffer(null);
        setMessage("Assignment accepted. Your dispatch is confirmed.");
      } else {
        setMessage(result.message || "Offer declined successfully.");
      }
    } catch (error) {
      if (action === "declined") {
        setOffer(currentOffer);
      }

      setMessage(error.message || "Unable to process your response.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#092328] p-5 md:p-8">
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <p className="text-xs tracking-[0.25em] text-[#729B91] mb-2">
            OPERATOR CONSOLE
          </p>
          <h1 className="text-3xl font-bold text-[#D8E8E2]">
            Dispatch Center
          </h1>
          <p className="text-sm text-[#8BBBB2] mt-2">
            Manage incoming emergency assignments.
          </p>
        </div>

        {!offer ? (
          <div className="glass-panel rounded-2xl p-8 text-center">
            <div className="w-16 h-16 rounded-full bg-[#12544F] flex items-center justify-center mx-auto mb-5">
              <span className="text-3xl">📡</span>
            </div>
            <h2 className="text-xl font-semibold text-[#D8E8E2] mb-2">
              No Active Assignment
            </h2>
            <p className="text-sm text-[#8BBBB2]">{message}</p>
            <div className="mt-6 flex items-center justify-center gap-2 text-xs text-[#729B91]">
              <span className="w-2 h-2 rounded-full bg-[#2A835F] animate-pulse" />
              Listening for dispatch offers
            </div>
          </div>
        ) : (
          <div className="glass-panel rounded-2xl p-6 md:p-8">
            <div className="flex items-center justify-between gap-4 mb-6">
              <div>
                <p className="text-xs tracking-widest text-[#729B91]">
                  INCOMING REQUEST
                </p>
                <h2 className="text-2xl font-bold text-[#D8E8E2] mt-1">
                  {offer.emergencyType?.replaceAll("_", " ").toUpperCase()}
                </h2>
              </div>
              <div className="text-right">
                <p className="text-xs text-[#729B91]">Respond within</p>
                <p className={`text-3xl font-bold tabular-nums ${secondsRemaining <= 10 ? "text-red-400" : "text-[#8BBBB2]"}`}>
                  {secondsRemaining}s
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              <div className="bg-[#10383A] rounded-xl p-4">
                <p className="text-xs text-[#729B91] mb-1">Vehicle</p>
                <p className="text-lg font-semibold text-[#D8E8E2]">
                  {offer.callSign}
                </p>
                <p className="text-sm text-[#8BBBB2]">
                  {offer.vehicleType?.replaceAll("_", " ")}
                </p>
              </div>

              <div className="bg-[#10383A] rounded-xl p-4">
                <p className="text-xs text-[#729B91] mb-1">Priority</p>
                <p className="text-lg font-semibold text-[#D8E8E2] capitalize">
                  {offer.priority}
                </p>
              </div>

              <div className="bg-[#10383A] rounded-xl p-4 sm:col-span-2">
                <p className="text-xs text-[#729B91] mb-1">Pickup Location</p>
                <p className="text-[#D8E8E2]">
                  {offer.pickupLocation?.address || "Location coordinates available"}
                </p>
              </div>

              <div className="bg-[#10383A] rounded-xl p-4 sm:col-span-2">
                <p className="text-xs text-[#729B91] mb-1">Destination</p>
                <p className="text-[#D8E8E2]">
                  {offer.destination?.address || "Destination coordinates available"}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => handleResponse("accepted")}
                disabled={loading || secondsRemaining === 0}
                className="flex-1 rounded-xl bg-[#2A835F] hover:bg-[#347F65] disabled:opacity-50 text-white font-semibold py-3 transition"
              >
                {loading ? "Processing..." : "Accept Assignment"}
              </button>

              <button
                onClick={() => handleResponse("declined")}
                disabled={loading || secondsRemaining === 0}
                className="flex-1 rounded-xl border border-[#729B91] text-[#A5C1BB] hover:bg-[#10383A] disabled:opacity-50 font-semibold py-3 transition"
              >
                Decline
              </button>
            </div>
          </div>
        )}

        <p className="text-center text-xs text-[#729B91] mt-6">
          {message}
        </p>
      </div>
    </div>
  );
}