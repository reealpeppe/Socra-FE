export const MIN_PASSWORD_LENGTH = 8;
export const PASSWORD_PATTERN = `(?=.*[A-Za-z])(?=.*[0-9]).{${MIN_PASSWORD_LENGTH},}`;
export const PASSWORD_HINT = `Almeno ${MIN_PASSWORD_LENGTH} caratteri, con almeno una lettera e un numero.`;
