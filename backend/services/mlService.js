/**
 * ML Service Client - Calls FastAPI prediction endpoint
 */
const axios = require("axios");

const ML_URL = process.env.ML_SERVICE_URL || "http://localhost:8000";

/**
 * Send request data to the ML service for classification.
 * @param {Object} requestData - { url, method, headers, body, ip, userAgent }
 * @returns {Object} ML prediction result
 */
const predict = async (requestData) => {
  const startTime = Date.now();

  const payload = {
    url: requestData.url || "/",
    method: requestData.method || "GET",
    headers: requestData.headers || {},
    body: requestData.body || "",
    ip: requestData.ip || "0.0.0.0",
    user_agent: requestData.userAgent || "",
  };

  const response = await axios.post(`${ML_URL}/predict`, payload, {
    timeout: 5000,
    headers: { "Content-Type": "application/json" },
  });

  const result = response.data;
  result.processingTimeMs = Date.now() - startTime;
  return result;
};

/**
 * Check ML service health.
 */
const healthCheck = async () => {
  try {
    const res = await axios.get(`${ML_URL}/health`, { timeout: 3000 });
    return res.data;
  } catch (err) {
    return { status: "unreachable", error: err.message };
  }
};

module.exports = { predict, healthCheck };
