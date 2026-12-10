const API_BASE_URL = "/api";

async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        credentials: "include",
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers,
        },
    });

    const text = await response.text();

    let result = {};

    if (text) {
        try {
            result = JSON.parse(text);
        } catch {
            throw new Error("Invalid response from server. Please try again.");
        }
    }

    if (!response.ok) {
        throw new Error(result.message || "Something went wrong");
    }

    return result.data;
}

export async function loginUser(email, password) {
    return apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
    });
}

export async function registerUser(name, email, password) {
    return apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify({ name, email, password }),
    });
}

export async function logoutUser() {
    return apiRequest("/auth/logout", {
        method: "POST",
    });
}

export async function getCurrentUser() {
    return apiRequest("/auth/me", {
        method: "GET",
    });
}

export async function calculateRoutes(origin, destination) {
    return apiRequest("/routes/alternatives", {
        method: "POST",
        body: JSON.stringify({
            origin,
            destination,
        }),
    });
}

export async function respondToDispatch(requestId, action) {
    return apiRequest(`/operators/dispatch/${requestId}/respond`, {
        method: "POST",
        body: JSON.stringify({ action }),
    });
}

export async function createEmergency(emergencyData) {
    return apiRequest("/emergencies", {
        method: "POST",
        body: JSON.stringify(emergencyData),
    });
}

export async function getEmergencies() {
    return apiRequest("/emergencies?limit=100", {
        method: "GET",
    });
}

export async function getVehicles() {
    return apiRequest("/vehicles", {
        method: "GET",
    });
}
