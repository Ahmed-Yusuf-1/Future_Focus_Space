// Basic email validation used for auth/profile forms.
export const emailregex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
// Password policy: 8–128 chars with upper, lower, number, and special character.
// The upper bound prevents ReDoS from pathologically long inputs.
export const passwordregex = /^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[!@#\$%\^&\*\(\)+_\-=\[\]{};':"\\|,.<>\/?]).{8,128}$/;
