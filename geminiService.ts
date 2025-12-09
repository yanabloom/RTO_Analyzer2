import { GeminiAnalysisResponse } from "../types";

// MOCK MODE: No external imports or API keys required
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const analyzeOrderWithGemini = async (
  address: string,
  city: string,
  pincode: string,
  phone: string,
  amount: number,
  isCod: boolean
): Promise<GeminiAnalysisResponse & { mapLink?: string }> => {
  
  // 1. Simulate AI Processing Delay (2 seconds)
  await wait(2000);

  // 2. Define the exact hardcoded scenarios requested
  const scenarios = [
    { 
       // Scenario 1: Low Risk (Safe)
       risk_score: 10, 
       risk_reason: "Address found: Plot 44, Jubilee Hills, Hyd. Phone valid.", 
       is_address_valid: true, 
       recommended_action: "SHIP",
       mapLink: "https://www.google.com/maps/search/?api=1&query=Jubilee+Hills+Hyderabad"
    },
    { 
       // Scenario 2: High Risk (Vague Address)
       risk_score: 90, 
       risk_reason: "Address vague: 'Near Water Tank'. Maps could not locate premise.", 
       is_address_valid: false, 
       recommended_action: "VERIFY", 
       mapLink: undefined
    },
    { 
       // Scenario 3: Medium Risk (High Value COD)
       risk_score: 45, 
       risk_reason: "High Value COD (>3000). Address valid.", 
       is_address_valid: true, 
       recommended_action: "VERIFY", // Mapped from 'CONFIRM' to 'VERIFY' to match system types
       mapLink: "https://www.google.com/maps/search/?api=1&query=Hyderabad"
    }
  ];

  // 3. Select a scenario based on input to make the demo look realistic, 
  // or fall back to random to ensure variety if inputs are similar.
  
  let selected;

  // Simple heuristic for the demo video:
  if (isCod && amount > 3000) {
    selected = scenarios[2]; // High Value COD
  } else if (address.length < 15 || address.toLowerCase().includes('near')) {
    selected = scenarios[1]; // Vague Address
  } else {
    // Random selection for other cases to ensure all 3 types appear in the table
    // during the bulk processing demo
    const randomIndex = Math.floor(Math.random() * scenarios.length);
    selected = scenarios[randomIndex];
  }

  // Return the mock response
  return {
    risk_score: selected.risk_score,
    risk_reason: selected.risk_reason,
    is_address_valid: selected.is_address_valid,
    recommended_action: selected.recommended_action,
    mapLink: selected.mapLink
  };
};