export const isValidPhone = (phone: string): boolean => {
  // Remove non-digit characters
  const cleanPhone = phone.replace(/\D/g, '');
  
  // Must be 10 digits
  if (cleanPhone.length !== 10) return false;
  
  // Must start with 6, 7, 8, or 9
  if (!/^[6-9]/.test(cleanPhone)) return false;
  
  // Check for repeated patterns (e.g., 9999999999)
  if (/^(\d)\1+$/.test(cleanPhone)) return false;
  
  // Check for sequential patterns (simple check)
  if (cleanPhone === '1234567890') return false;
  
  return true;
};

export const normalizePaymentMethod = (value: string): 'COD' | 'PREPAID' => {
  if (!value) return 'COD'; // Default to high risk if unknown
  const v = value.toUpperCase();
  if (v.includes('COD') || v.includes('CASH')) return 'COD';
  return 'PREPAID';
};