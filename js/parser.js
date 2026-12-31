import {
  COMPANY_TYPE_CODES,
  LISTING_STATUS_MAP,
  MIN_INCORPORATION_YEAR,
  STATE_ROC_CODES,
} from './constants.js';

const LLPIN_REGEX = /^[A-Z]{3}-\d{4}$/;
const LLPIN_NO_HYPHEN_REGEX = /^[A-Z]{3}\d{4}$/;
const FIVE_DIGITS_REGEX = /^\d{5}$/;
const FOUR_DIGITS_REGEX = /^\d{4}$/;
const SIX_DIGITS_REGEX = /^\d{6}$/;
const TWO_LETTERS_REGEX = /^[A-Z]{2}$/;
const THREE_LETTERS_REGEX = /^[A-Z]{3}$/;

/**
 * Determine whether a malformed string was intended as an LLPIN rather than a CIN.
 * @param {string} code
 * @returns {boolean}
 */
function looksLikeLlpin(code) {
  if (LLPIN_REGEX.test(code) || LLPIN_NO_HYPHEN_REGEX.test(code)) {
    return true;
  }
  if (code.includes('-')) {
    return true;
  }
  return code.length <= 10 && /^[A-Z0-9-]+$/.test(code) && !/^[LU]\d/.test(code);
}

/**
 * Validate an LLPIN string (3 uppercase letters + hyphen + 4 digits).
 * @param {string} code
 * @returns {{ entityType: 'LLP', isValid: boolean, errors: string[], details: object | null }}
 */
export function validateLlpin(code) {
  if (LLPIN_REGEX.test(code)) {
    const [prefix, number] = code.split('-');
    return {
      entityType: 'LLP',
      isValid: true,
      errors: [],
      details: {
        llpPrefix: prefix,
        llpNumber: number,
      },
    };
  }

  const errors = [];

  if (LLPIN_NO_HYPHEN_REGEX.test(code)) {
    errors.push(
      `Missing hyphen in LLPIN. Expected 3 letters, a hyphen, and 4 digits (e.g., ${code.slice(0, 3)}-${code.slice(3)}).`
    );
    return { entityType: 'LLP', isValid: false, errors, details: null };
  }

  if (code.includes('-')) {
    const parts = code.split('-');
    if (parts.length !== 2) {
      errors.push('Invalid LLPIN format: must contain exactly one hyphen (e.g., AAA-1234).');
    } else {
      const [prefix, num] = parts;
      if (!THREE_LETTERS_REGEX.test(prefix)) {
        errors.push(`Prefix ("${prefix}"): must be exactly 3 uppercase letters (A–Z).`);
      }
      if (!FOUR_DIGITS_REGEX.test(num)) {
        errors.push(`Suffix ("${num}"): must be exactly 4 digits (0–9).`);
      }
    }
  } else {
    errors.push(
      `Invalid LLPIN format (got ${code.length} chars). Expected 3 uppercase letters + hyphen + 4 digits (e.g., AAA-1234).`
    );
  }

  return { entityType: 'LLP', isValid: false, errors, details: null };
}

/**
 * Validate a 21-character CIN string and decode all segments.
 * @param {string} code
 * @param {number} [currentYear]
 * @returns {{ entityType: 'Company', isValid: boolean, errors: string[], details: object | null }}
 */
export function validateCin(code, currentYear = new Date().getFullYear()) {
  const errors = [];

  if (/[^A-Z0-9]/.test(code)) {
    errors.push('CIN must contain only uppercase letters (A–Z) and digits (0–9) with no spaces or symbols.');
  }

  if (code.length !== 21) {
    errors.push(`Invalid length: got ${code.length} character${code.length === 1 ? '' : 's'}, expected 21 for a CIN.`);
    return {
      entityType: 'Company',
      isValid: false,
      errors,
      details: null,
    };
  }

  const listingCode = code.slice(0, 1);
  const nicCode = code.slice(1, 6);
  const rocCode = code.slice(6, 8);
  const yearStr = code.slice(8, 12);
  const companyTypeCode = code.slice(12, 15);
  const regNumber = code.slice(15, 21);

  // 1. Listing status
  const listingStatus = LISTING_STATUS_MAP[listingCode];
  if (!listingStatus) {
    errors.push(`Char 1 ("${listingCode}"): Invalid listing status. Must be "L" (Listed) or "U" (Unlisted).`);
  }

  // 2. 5-digit NIC industry code
  if (!FIVE_DIGITS_REGEX.test(nicCode)) {
    errors.push(`Chars 2–6 ("${nicCode}"): NIC industry code must be exactly 5 digits (0–9).`);
  }

  // 3. 2-letter State / ROC code
  const rocInfo = STATE_ROC_CODES[rocCode];
  if (!TWO_LETTERS_REGEX.test(rocCode)) {
    errors.push(`Chars 7–8 ("${rocCode}"): State/ROC code must be 2 uppercase letters.`);
  } else if (!rocInfo) {
    errors.push(`Chars 7–8 ("${rocCode}"): Unrecognized Indian State/ROC jurisdiction code.`);
  }

  // 4. 4-digit Year of Incorporation
  const yearNum = Number(yearStr);
  if (!FOUR_DIGITS_REGEX.test(yearStr)) {
    errors.push(`Chars 9–12 ("${yearStr}"): Year of incorporation must be 4 digits.`);
  } else if (yearNum < MIN_INCORPORATION_YEAR || yearNum > currentYear) {
    errors.push(
      `Chars 9–12 ("${yearStr}"): Incorporation year must be between ${MIN_INCORPORATION_YEAR} and ${currentYear}.`
    );
  }

  // 5. 3-letter Company Type code
  const companyTypeName = COMPANY_TYPE_CODES[companyTypeCode];
  if (!THREE_LETTERS_REGEX.test(companyTypeCode)) {
    errors.push(`Chars 13–15 ("${companyTypeCode}"): Company type code must be 3 uppercase letters.`);
  } else if (!companyTypeName) {
    errors.push(
      `Chars 13–15 ("${companyTypeCode}"): Invalid company type code. Must be one of: ${Object.keys(
        COMPANY_TYPE_CODES
      ).join(', ')}.`
    );
  }

  // 6. 6-digit Registration Number
  if (!SIX_DIGITS_REGEX.test(regNumber)) {
    errors.push(`Chars 16–21 ("${regNumber}"): Registration number must be exactly 6 digits (0–9).`);
  }

  const isValid = errors.length === 0;

  return {
    entityType: 'Company',
    isValid,
    errors,
    details: isValid
      ? {
          listingCode,
          listingStatus,
          nicCode,
          rocCode,
          stateName: rocInfo.name,
          rocOffice: rocInfo.roc,
          rocCategory: rocInfo.category,
          year: yearNum,
          companyTypeCode,
          companyTypeName,
          regNumber,
        }
      : null,
  };
}

/**
 * Validate a single normalized CIN or LLPIN string.
 * @param {string} rawInput
 * @param {number} [currentYear]
 * @returns {{ code: string, entityType: 'Company' | 'LLP', isValid: boolean, errors: string[], details: object | null }}
 */
export function validateIdentifier(rawInput, currentYear = new Date().getFullYear()) {
  const code = String(rawInput ?? '').trim().toUpperCase();
  if (!code) {
    return {
      code: '',
      entityType: 'Company',
      isValid: false,
      errors: ['Empty identifier.'],
      details: null,
    };
  }

  if (looksLikeLlpin(code)) {
    return { code, ...validateLlpin(code) };
  }

  return { code, ...validateCin(code, currentYear) };
}

/**
 * Parse and validate bulk newline-separated CINs and LLPINs.
 * Auto-trims whitespace, uppercases, ignores blank lines, and flags duplicates.
 *
 * @param {string} text
 * @param {number} [currentYear]
 * @returns {{
 *   items: Array<object>,
 *   summary: { total: number, valid: number, invalid: number, companies: number, llps: number, duplicates: number }
 * }}
 */
export function parseBulkInput(text, currentYear = new Date().getFullYear()) {
  if (!text || !text.trim()) {
    return {
      items: [],
      summary: {
        total: 0,
        valid: 0,
        invalid: 0,
        companies: 0,
        llps: 0,
        duplicates: 0,
      },
    };
  }

  const lines = text.split(/\r?\n/);
  const seen = new Map();
  const items = [];

  let valid = 0;
  let invalid = 0;
  let companies = 0;
  let llps = 0;
  let duplicates = 0;

  let rowIndex = 0;

  for (let i = 0; i < lines.length; i += 1) {
    const trimmed = lines[i].trim().toUpperCase();
    if (!trimmed) {
      continue;
    }

    rowIndex += 1;
    const isDuplicate = seen.has(trimmed);
    const firstSeenRow = isDuplicate ? seen.get(trimmed) : null;
    if (!isDuplicate) {
      seen.set(trimmed, rowIndex);
    } else {
      duplicates += 1;
    }

    const result = validateIdentifier(trimmed, currentYear);

    if (result.isValid) {
      valid += 1;
    } else {
      invalid += 1;
    }

    if (result.entityType === 'Company') {
      companies += 1;
    } else if (result.entityType === 'LLP') {
      llps += 1;
    }

    items.push({
      row: rowIndex,
      lineNumber: i + 1,
      code: result.code,
      entityType: result.entityType,
      isValid: result.isValid,
      isDuplicate,
      firstSeenRow,
      errors: result.errors,
      details: result.details,
    });
  }

  return {
    items,
    summary: {
      total: items.length,
      valid,
      invalid,
      companies,
      llps,
      duplicates,
    },
  };
}
