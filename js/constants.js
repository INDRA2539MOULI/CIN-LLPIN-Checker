/**
 * Official MCA CIN & LLPIN Reference Constants
 * Includes standard State/ROC codes, legacy codes (OR, TG, UR, PN, TZ),
 * Feb 2026 new ROC codes (DC, MR, ME, UW, WR), and all 12 Company Type codes.
 */

export const MIN_INCORPORATION_YEAR = 1850;

export const LISTING_STATUS_MAP = {
  L: 'Listed',
  U: 'Unlisted',
};

/**
 * 2-letter State / ROC codes recognized by MCA21.
 * Each entry includes human-readable jurisdiction name, ROC office, and optional tag.
 */
export const STATE_ROC_CODES = {
  // Standard State & UT Codes
  AN: { name: 'Andaman & Nicobar Islands', roc: 'ROC Port Blair', category: 'Standard' },
  AP: { name: 'Andhra Pradesh', roc: 'ROC Vijayawada', category: 'Standard' },
  AR: { name: 'Arunachal Pradesh', roc: 'ROC Guwahati', category: 'Standard' },
  AS: { name: 'Assam', roc: 'ROC Guwahati', category: 'Standard' },
  BR: { name: 'Bihar', roc: 'ROC Patna', category: 'Standard' },
  CH: { name: 'Chandigarh', roc: 'ROC Chandigarh', category: 'Standard' },
  CT: { name: 'Chhattisgarh', roc: 'ROC Bilaspur', category: 'Standard' },
  CG: { name: 'Chhattisgarh', roc: 'ROC Bilaspur', category: 'Legacy' },
  DD: { name: 'Daman & Diu', roc: 'ROC Goa / DNHDD', category: 'Legacy' },
  DL: { name: 'Delhi', roc: 'ROC Delhi', category: 'Standard' },
  DN: { name: 'Dadra & Nagar Haveli', roc: 'ROC Ahmedabad / DNHDD', category: 'Legacy' },
  GA: { name: 'Goa', roc: 'ROC Goa', category: 'Standard' },
  GJ: { name: 'Gujarat', roc: 'ROC Ahmedabad', category: 'Standard' },
  HP: { name: 'Himachal Pradesh', roc: 'ROC Shimla', category: 'Standard' },
  HR: { name: 'Haryana', roc: 'ROC Delhi & Haryana', category: 'Standard' },
  JH: { name: 'Jharkhand', roc: 'ROC Ranchi', category: 'Standard' },
  JK: { name: 'Jammu & Kashmir', roc: 'ROC Jammu', category: 'Standard' },
  KA: { name: 'Karnataka', roc: 'ROC Bengaluru', category: 'Standard' },
  KL: { name: 'Kerala', roc: 'ROC Ernakulam', category: 'Standard' },
  LA: { name: 'Ladakh', roc: 'ROC Jammu & Ladakh', category: 'Standard' },
  LD: { name: 'Lakshadweep', roc: 'ROC Ernakulam', category: 'Standard' },
  MH: { name: 'Maharashtra', roc: 'ROC Mumbai', category: 'Standard' },
  ML: { name: 'Meghalaya', roc: 'ROC Shillong', category: 'Standard' },
  MN: { name: 'Manipur', roc: 'ROC Guwahati', category: 'Standard' },
  MP: { name: 'Madhya Pradesh', roc: 'ROC Gwalior', category: 'Standard' },
  MZ: { name: 'Mizoram', roc: 'ROC Guwahati', category: 'Standard' },
  NL: { name: 'Nagaland', roc: 'ROC Guwahati', category: 'Standard' },
  OD: { name: 'Odisha', roc: 'ROC Cuttack', category: 'Standard' },
  PB: { name: 'Punjab', roc: 'ROC Chandigarh', category: 'Standard' },
  PY: { name: 'Puducherry', roc: 'ROC Puducherry', category: 'Standard' },
  RJ: { name: 'Rajasthan', roc: 'ROC Jaipur', category: 'Standard' },
  SK: { name: 'Sikkim', roc: 'ROC Gangtok', category: 'Standard' },
  TN: { name: 'Tamil Nadu', roc: 'ROC Chennai', category: 'Standard' },
  TR: { name: 'Tripura', roc: 'ROC Agartala', category: 'Standard' },
  TS: { name: 'Telangana', roc: 'ROC Hyderabad', category: 'Standard' },
  UK: { name: 'Uttarakhand', roc: 'ROC Dehradun', category: 'Standard' },
  UP: { name: 'Uttar Pradesh', roc: 'ROC Kanpur', category: 'Standard' },
  WB: { name: 'West Bengal', roc: 'ROC Kolkata', category: 'Standard' },

  // Legacy & Regional Sub-ROC Codes
  OR: { name: 'Odisha (Legacy)', roc: 'ROC Cuttack', category: 'Legacy' },
  TG: { name: 'Telangana (Legacy)', roc: 'ROC Hyderabad', category: 'Legacy' },
  UR: { name: 'Uttarakhand (Legacy)', roc: 'ROC Dehradun', category: 'Legacy' },
  PN: { name: 'Maharashtra — Pune', roc: 'ROC Pune', category: 'Regional' },
  TZ: { name: 'Tamil Nadu — Coimbatore', roc: 'ROC Coimbatore', category: 'Regional' },

  // Feb 2026 New ROC Jurisdiction Codes
  DC: { name: 'Delhi-II', roc: 'ROC Delhi-II', category: 'Feb 2026' },
  MR: { name: 'Mumbai-II', roc: 'ROC Mumbai-II', category: 'Feb 2026' },
  ME: { name: 'Maharashtra — Nagpur', roc: 'ROC Nagpur', category: 'Feb 2026' },
  UW: { name: 'Uttar Pradesh-II', roc: 'ROC UP-II', category: 'Feb 2026' },
  WR: { name: 'West Bengal — Kolkata-II', roc: 'ROC Kolkata-II', category: 'Feb 2026' },
};

/**
 * All 12 official MCA Company Type codes (Characters 13–15 of CIN).
 */
export const COMPANY_TYPE_CODES = {
  PTC: 'Private Limited Company',
  PLC: 'Public Limited Company',
  OPC: 'One Person Company',
  NPL: 'Section 8 / Not-for-Profit Company',
  FTC: 'Foreign Company (Private / Subsidiary)',
  FLC: 'Foreign Company (Public / Branch)',
  GOI: 'Central Government Company',
  SGC: 'State Government Company',
  GAP: 'Guarantee & Association (Public)',
  GAT: 'Guarantee & Association (Private)',
  ULL: 'Unlimited Liability (Public)',
  ULT: 'Unlimited Liability (Private)',
};

/**
 * Sample dataset demonstrating valid CINs, LLPINs, legacy & Feb 2026 ROC codes,
 * duplicates, and common formatting/validation errors.
 */
export const SAMPLE_INPUT = [
  'L17110MH1973PLC019786',
  'U72900KA2015PTC081234',
  'U74999DL2020OPC365412',
  'U85300OR2012NPL015890',
  'U62013TG2018PTC124567',
  'U45200UR2011PLC033421',
  'U72200PN2016PTC165432',
  'U17111TZ2009PTC015321',
  'U62099DC2026PTC004812',
  'L67190MR2026PLC001920',
  'U24100ME2026PTC000745',
  'U74999UW2026OPC002310',
  'U51909WR2026PLC008114',
  'AAA-1234',
  'AAZ-9876',
  'L17110MH1973PLC019786',
  'AAA1234',
  'X72900MH2020PTC123456',
  'U72900XX2020PTC123456',
  'U72900MH1820XYZ123456',
  'U72900MH2020PTC12345',
].join('\n');
