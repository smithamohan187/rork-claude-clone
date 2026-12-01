const Joi = require('joi');

const uuid = Joi.string().guid({ version: 'uuidv4' });

const registerSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
  phone: Joi.string().min(10).max(15).optional(),
  password: Joi.string()
    .min(8)
    .pattern(/^(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9])/)
    .required()
    .messages({
      'string.pattern.base':
        'Password must contain at least one uppercase letter, one number, and one special character',
    }),
  full_name: Joi.string().min(2).max(100).required(),
  location: Joi.string().optional(),
  state: Joi.string().optional(),
  country: Joi.string().default('IN').optional(),
  latitude: Joi.number().min(-90).max(90).optional(),
  longitude: Joi.number().min(-180).max(180).optional(),
  location_label: Joi.string().max(255).optional(),
  interests: Joi.array().items(uuid).max(10).allow(null, '').optional(),
  referral_code: Joi.string().max(30).allow('').optional(),
  // Content-share referral (SharePostSheet) — distinct from the user-referral `referral_code` above.
  share_referral_code: Joi.string().max(30).allow('', null).optional(),
  // Customer-invite referral (Invite Customers) — distinct from share_referral_code; identifies a
  // customer_invites row rather than a share_recipients row.
  customer_invite_code: Joi.string().max(30).allow('', null).optional(),
});

const loginSchema = Joi.object({
  identifier: Joi.string().trim().required().custom((value, helpers) => {
    if (value.includes('@')) {
      const { error } = Joi.string().email().validate(value.toLowerCase());
      if (error) return helpers.error('any.invalid');
      return value.toLowerCase();
    }
    if (value.length < 10 || value.length > 15) return helpers.error('any.invalid');
    return value;
  }).messages({ 'any.invalid': 'Please provide a valid email or phone number (10–15 digits)' }),
  password: Joi.string().min(8).required(),
  device_info: Joi.string().max(255).optional(),
});

const logoutSchema = Joi.object({
  refreshToken: Joi.string().required(),
});

const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string()
    .min(8)
    .pattern(/^(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9])/)
    .required()
    .messages({
      'string.pattern.base':
        'Password must contain at least one uppercase letter, one number, and one special character',
    }),
});

const forgotPasswordSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
});

const resetPasswordSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
  code: Joi.string().trim().pattern(/^\d{6}$/).required().messages({
    'string.pattern.base': 'Enter the 6-digit code from your email',
  }),
  newPassword: Joi.string()
    .min(8)
    .pattern(/^(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9])/)
    .required()
    .messages({
      'string.pattern.base':
        'Password must contain at least one uppercase letter, one number, and one special character',
    }),
});

module.exports = {
  registerSchema,
  loginSchema,
  logoutSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
};
