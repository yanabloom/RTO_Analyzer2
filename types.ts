export enum PaymentMethod {
  COD = 'COD',
  PREPAID = 'PREPAID'
}

export enum RiskLevel {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH'
}

export interface CsvRow {
  [key: string]: string | number | undefined;
}

export interface MappedColumns {
  phone: string;
  address: string;
  city: string;
  pincode: string;
  amount: string;
  payment_method: string;
}

export interface OrderDetails {
  address: string;
  pincode: string;
  phone_valid: boolean;
  order_value: number;
  payment_method: PaymentMethod;
}

export interface AnalyzedOrder {
  id: string; // generated UUID or row index
  originalData: CsvRow;
  riskScore: number;
  riskReason: string;
  isAddressValid: boolean;
  recommendedAction: 'SHIP' | 'VERIFY' | 'CANCEL';
  mapLink?: string;
  fullAddress: string; // Used for generating manual map links
}

export interface GeminiAnalysisResponse {
  risk_score: number;
  risk_reason: string;
  is_address_valid: boolean;
  recommended_action: string;
}

export interface RiskAnalysisResult {
  risk_score: number;
  risk_level: RiskLevel;
  reason: string;
  action_required: string;
  corrected_address_suggestion?: string;
}