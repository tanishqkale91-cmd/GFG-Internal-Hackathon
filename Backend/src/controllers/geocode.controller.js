import { searchPlaces, reverseGeocode } from "../services/geocode.service.js"
import ApiResponse from "../utils/ApiResponse.js"
import asyncHandler from "../utils/asyncHandler.js"
export const searchGeocode = asyncHandler(async (req, res) => res.status(200).json(new ApiResponse(200, await searchPlaces(String(req.query.q), Number(req.query.limit) || 5))))
export const reverseGeocodeController = asyncHandler(async (req, res) => res.status(200).json(new ApiResponse(200, await reverseGeocode(Number(req.query.lat), Number(req.query.lng)))))
