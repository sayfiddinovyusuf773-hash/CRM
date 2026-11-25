export function validateEmail(email) {
  if (!email || typeof email !== 'string') return false;
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email.trim());
}

export function validatePassword(password) {
  if (!password || typeof password !== 'string') return false;
  // At least 8 characters, at least one letter, and at least one number
  return password.length >= 8 && /[A-Za-z]/.test(password) && /[0-9]/.test(password);
}

export function validateRegisterInput({ first_name, last_name, email, password }) {
  const errors = [];

  if (!first_name || first_name.trim().length < 2) {
    errors.push('Ism kamida 2 ta belgidan iborat bo\'lishi shart');
  }

  if (!last_name || last_name.trim().length < 2) {
    errors.push('Familiya kamida 2 ta belgidan iborat bo\'lishi shart');
  }

  if (!validateEmail(email)) {
    errors.push('Yaroqli email manzilini kiriting (masalan: user@finora.io)');
  }

  if (!validatePassword(password)) {
    errors.push('Parol kamida 8 ta belgidan iborat bo\'lib, kamida bitta harf va bitta raqam o\'z ichiga olishi kerak');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

export function validateLoginInput({ email, password }) {
  const errors = [];

  if (!validateEmail(email)) {
    errors.push('To\'g\'ri email manzilini kiriting');
  }

  if (!password || password.length === 0) {
    errors.push('Parolni kiritish majburiy');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}
