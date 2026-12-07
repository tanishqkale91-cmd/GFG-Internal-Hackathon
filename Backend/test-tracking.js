
import { io } from "socket.io-client";

const socket = io("http://localhost:8000");

socket.on("connect", () => {
    console.log("Connected to emergency route server!");
    
    // Start simulated vehicle tracking
    socket.emit("startTracking", {
        vehicleId: "AMBULANCE-001",
        latitude: 21.1458,
        longitude: 79.0882
    });

    // Simulate the vehicle moving
    let latitude = 21.1458;
    let longitude = 79.0882;

    let count = 0;

    const interval = setInterval(() => {
        latitude += 0.0001;
        longitude += 0.0001;

        socket.emit("updateLocation", {
            vehicleId: "AMBULANCE-001",
            latitude,
            longitude
        });

        console.log("Vehicle location updated:", {
            latitude,
            longitude
        });

        count++;

        if (count === 5) {
            clearInterval(interval);

            socket.emit("getActiveVehicles");

            setTimeout(() => {
                socket.disconnect();
                process.exit(0);
            }, 1000);
        }

    }, 2000);
});

// Receive location updates
socket.on("vehicleLocationUpdate", (vehicle) => {
    console.log("Received vehicle update:", vehicle);
});

// Receive active vehicles
socket.on("activeVehicles", (vehicles) => {
    console.log("Active vehicles:", vehicles);
});

socket.on("trackingError", (error) => {
    console.error("Tracking error:", error);
});

socket.on("connect_error", (error) => {
    console.error("Connection error:", error.message);
});