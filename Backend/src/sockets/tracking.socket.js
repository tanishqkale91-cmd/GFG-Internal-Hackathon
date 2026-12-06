
const activeVehicles = new Map();

// Register vehicle tracking events
export const registerTrackingSocket = (io) => {

    io.on("connection", (socket) => {
        console.log("Vehicle tracking client connected:", socket.id);

        // Start tracking a vehicle
        socket.on("startTracking", (vehicleData) => {
            const { vehicleId, latitude, longitude } = vehicleData || {};

            if (
                !vehicleId ||
                !Number.isFinite(latitude) ||
                !Number.isFinite(longitude) ||
                latitude < -90 ||
                latitude > 90 ||
                longitude < -180 ||
                longitude > 180
            ) {
                socket.emit("trackingError", {
                    message: "Invalid vehicle ID or coordinates"
                });
                return;
            }

            const vehicle = {
                vehicleId,
                latitude,
                longitude,
                updatedAt: new Date()
            };

            activeVehicles.set(vehicleId, vehicle);

            socket.join(`vehicle:${vehicleId}`);

            io.emit("vehicleLocationUpdate", vehicle);

            console.log("Vehicle tracking started:", vehicleId);
        });

        // Update vehicle location
        socket.on("updateLocation", (locationData) => {
            const { vehicleId, latitude, longitude } = locationData || {};

            if (
                !vehicleId ||
                !Number.isFinite(latitude) ||
                !Number.isFinite(longitude) ||
                latitude < -90 ||
                latitude > 90 ||
                longitude < -180 ||
                longitude > 180
            ) {
                socket.emit("trackingError", {
                    message: "Invalid location update"
                });
                return;
            }

            const vehicle = {
                vehicleId,
                latitude,
                longitude,
                updatedAt: new Date()
            };

            activeVehicles.set(vehicleId, vehicle);

            io.emit("vehicleLocationUpdate", vehicle);
        });

        // Get all active vehicle locations
        socket.on("getActiveVehicles", () => {
            socket.emit(
                "activeVehicles",
                Array.from(activeVehicles.values())
            );
        });

        socket.on("disconnect", () => {
            console.log("Vehicle tracking client disconnected:", socket.id);
        });
    });
};